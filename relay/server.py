"""Atlas range server. Only operator-approved torrent/file pairs are accessible."""
import asyncio
import os
import re
import tempfile
import time
from ipaddress import ip_network
from pathlib import Path

import libtorrent as lt
from aiohttp import web

FORMATS = {".mp4": "video/mp4", ".m4v": "video/mp4", ".webm": "video/webm", ".mkv": "video/x-matroska"}
LIMIT = 12 * 1024**3


def byte_range(header, size):
    if not header:
        return 0, size - 1
    match = re.fullmatch(r"bytes=(\d{0,15})-(\d{0,15})", header)
    if not match or not any(match.groups()):
        raise web.HTTPRequestRangeNotSatisfiable(headers={"Content-Range": f"bytes */{size}"})
    a, b = match.groups()
    start = int(a) if a else max(0, size - int(b))
    end = min(size - 1, int(b)) if a and b else size - 1
    if start > end:
        raise web.HTTPRequestRangeNotSatisfiable(headers={"Content-Range": f"bytes */{size}"})
    return start, end


class DeliveryBudget:
    """One shared outgoing video budget per single-process relay."""
    def __init__(self, rate):
        self.rate = rate
        self.next_slot = 0
        self.lock = asyncio.Lock()

    async def reserve(self, count):
        async with self.lock:
            wait = self.next_slot - time.monotonic()
            if wait > 0:
                await asyncio.sleep(wait)
            self.next_slot = time.monotonic() + count / self.rate

    async def send(self, response, data):
        # Queue one small slice at a time so concurrent clients get a turn.
        for offset in range(0, len(data), 65536):
            part = data[offset:offset + 65536]
            await self.reserve(len(part))
            await response.write(part)


class Swarm:
    def __init__(self, digest, folder, *, test_peer=None):
        self.active = 0
        self.last = time.monotonic()
        self.lock = asyncio.Lock()
        self.session = lt.session({
            "listen_interfaces": "127.0.0.1:0" if test_peer else "0.0.0.0:0",
            "enable_outgoing_utp": not test_peer, "enable_dht": not test_peer, "enable_lsd": False, "enable_upnp": False,
            "enable_natpmp": False, "max_web_seed_connections": 0, "ssrf_mitigation": True,
            "close_redundant_connections": False, "min_reconnect_time": 5,
            "connections_limit": 40, "max_metadata_size": 2**22,
            "download_rate_limit": 8 * 1024**2, "upload_rate_limit": 128 * 1024,
        })
        if not test_peer:
            rules = lt.ip_filter()
            for cidr in ("0.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10", "127.0.0.0/8",
                         "169.254.0.0/16", "172.16.0.0/12", "192.168.0.0/16",
                         "192.0.0.0/24", "198.18.0.0/15", "224.0.0.0/3", "::/0"):
                net = ip_network(cidr)
                rules.add_rule(str(net.network_address), str(net.broadcast_address), 1)
            self.session.set_ip_filter(rules)
        params = lt.parse_magnet_uri("magnet:?xt=urn:btih:" + digest)
        if not test_peer:
            params.trackers = ["udp://tracker.opentrackr.org:1337/announce",
                               "udp://open.stealth.si:80/announce",
                               "udp://tracker.torrent.eu.org:451/announce"]
        params.save_path = folder
        flags = lt.torrent_flags
        params.flags |= flags.default_dont_download | flags.override_web_seeds | flags.override_trackers
        params.flags &= ~(flags.paused | flags.auto_managed)
        self.handle = self.session.add_torrent(params)
        if test_peer:
            self.handle.connect_peer(test_peer)

    async def metadata(self):
        async with asyncio.timeout(30):
            while not self.handle.status().has_metadata:
                await asyncio.sleep(.2)
        info = self.handle.torrent_file()
        if info.piece_length() > 16 * 1024**2:
            raise web.HTTPRequestEntityTooLarge(max_size=LIMIT, actual_size=info.total_size())
        return info

    async def piece(self, index, last):
        h = self.handle
        for i in range(index, min(index + 4, last + 1)):
            if not h.have_piece(i):
                h.piece_priority(i, 7)
                h.set_piece_deadline(i, 250 * (i - index))
        async with asyncio.timeout(25):
            while not h.have_piece(index):
                await asyncio.sleep(.08)
            async with self.lock:
                h.read_piece(index)
                while True:
                    for alert in self.session.pop_alerts():
                        if isinstance(alert, lt.read_piece_alert) and alert.piece == index:
                            if not alert.size:
                                raise web.HTTPBadGateway()
                            return bytes(alert.buffer)
                    await asyncio.sleep(.01)


def make_app(origin, allowed, *, test_peer=None):
    app = web.Application()
    streams = {}
    delivery = DeliveryBudget(2_400_000)
    viewers = set()

    def expire(digest):
        swarm, tmp = streams.pop(digest)
        swarm.session.remove_torrent(swarm.handle)
        swarm.handle = swarm.session = None
        tmp.cleanup()

    async def sweep():
        while True:
            await asyncio.sleep(15)
            for digest, (swarm, _) in list(streams.items()):
                if not swarm.active and time.monotonic() - swarm.last > 60:
                    expire(digest)

    async def lifetime(app):
        task = asyncio.create_task(sweep())
        try:
            yield
        finally:
            task.cancel()
            await asyncio.gather(task, return_exceptions=True)
            for digest in list(streams):
                expire(digest)
    app.cleanup_ctx.append(lifetime)

    async def video(req):
        digest = req.match_info["digest"]
        index = int(req.match_info["index"])
        if req.headers.get("Origin") != origin or f"{digest}/{index}" not in allowed:
            raise web.HTTPForbidden()
        if len(viewers) >= 6:
            raise web.HTTPTooManyRequests(headers={"Retry-After": "10"})
        if digest not in streams:
            if len(streams) >= 3:
                raise web.HTTPServiceUnavailable()
            tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
            streams[digest] = Swarm(digest, tmp.name, test_peer=test_peer), tmp
        swarm, _ = streams[digest]
        viewers.add(id(req))
        swarm.active += 1
        try:
            try:
                info = await swarm.metadata()
            except TimeoutError:
                raise web.HTTPGatewayTimeout(headers={"Access-Control-Allow-Origin": origin})
            files = info.files()
            if index >= files.num_files():
                raise web.HTTPNotFound()
            # Packs can be much larger than the approved episodes. Only those
            # pieces are requested. Reserve room for both boundary pieces.
            approved_bytes = sum(files.file_size(i) + 2 * info.piece_length()
                                 for i in range(files.num_files()) if f"{digest}/{i}" in allowed)
            if approved_bytes > LIMIT:
                raise web.HTTPRequestEntityTooLarge(max_size=LIMIT, actual_size=approved_bytes)
            mime = FORMATS.get(Path(files.file_name(index)).suffix.lower())
            if not mime or not files.file_size(index):
                raise web.HTTPUnsupportedMediaType()
            size = files.file_size(index)
            header = req.headers.get("Range")
            start, end = byte_range(header, size)
            headers = {"Content-Type": mime, "Content-Length": str(end-start+1),
                       "Access-Control-Allow-Origin": origin, "Accept-Ranges": "bytes",
                       "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"}
            if header:
                headers["Content-Range"] = f"bytes {start}-{end}/{size}"
            res = web.StreamResponse(status=206 if header else 200, headers=headers)
            if req.method == "HEAD":
                return res
            pos, stop = files.file_offset(index) + start, files.file_offset(index) + end
            length = info.piece_length()
            while pos <= stop:
                try:
                    block = await swarm.piece(pos // length, stop // length)
                except TimeoutError:
                    if res.prepared:
                        res.force_close()
                        return res
                    raise web.HTTPGatewayTimeout(headers={"Access-Control-Allow-Origin": origin})
                chunk = block[pos % length:pos % length + stop - pos + 1]
                if not chunk:
                    raise web.HTTPBadGateway()
                if not res.prepared:
                    await res.prepare(req)
                await delivery.send(res, chunk)
                pos += len(chunk)
            return res
        finally:
            viewers.discard(id(req))
            swarm.active -= 1
            swarm.last = time.monotonic()

    app.router.add_get(r"/video/{digest:[a-f0-9]{40}}/{index:\d{1,5}}", video)
    return app


if __name__ == "__main__":
    web.run_app(make_app(os.environ["ATLAS_ORIGIN"], set(os.environ["ATLAS_FILES"].split(","))),
                port=int(os.getenv("PORT", "8080")), handler_cancellation=True, access_log=None)
