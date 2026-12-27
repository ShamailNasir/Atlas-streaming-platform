import unittest
from aiohttp import web
from aiohttp.test_utils import AioHTTPTestCase
from server import byte_range, make_app


class ByteRanges(unittest.TestCase):
    def test_seek_and_suffix(self):
        self.assertEqual(byte_range(None, 1000), (0, 999))
        self.assertEqual(byte_range("bytes=409-99999", 1000), (409, 999))
        self.assertEqual(byte_range("bytes=409-", 1000), (409, 999))
        self.assertEqual(byte_range("bytes=-16", 1000), (984, 999))

    def test_invalid_ranges(self):
        for raw in ("bytes=9-4", "bytes=1000-", "bytes=-", "bytes=-0", "bytes=0-1,4-5"):
            with self.assertRaises(web.HTTPRequestRangeNotSatisfiable):
                byte_range(raw, 1000)


class Access(AioHTTPTestCase):
    async def get_application(self):
        return make_app("https://atlas.example", {"a" * 40 + "/0"})

    async def test_unapproved_requests_cannot_join_swarms(self):
        path = "/video/" + "a" * 40 + "/"
        response = await self.client.get(path + "0")
        self.assertEqual(response.status, 403)
        response = await self.client.get(path + "1", headers={"Origin": "https://atlas.example"})
        self.assertEqual(response.status, 403)

class Delivery(unittest.IsolatedAsyncioTestCase):
    async def test_concurrent_streams_share_capacity_and_keep_exact_bytes(self):
        import asyncio
        from unittest.mock import patch
        from server import DeliveryBudget
        budget = DeliveryBudget(65536)
        clock = [100.]
        class Sink:
            def __init__(self):
                self.body = bytearray()
            async def write(self, part):
                self.body.extend(part)

        async def wait(seconds):
            clock[0] += seconds

        left, right = Sink(), Sink()
        with patch('server.time') as timer, patch('server.asyncio.sleep', wait):
            timer.monotonic.side_effect = lambda: clock[0]
            await asyncio.gather(budget.send(left, b'a' * 131072), budget.send(right, b'b' * 65536))
        self.assertEqual(budget.next_slot, 103.)
        self.assertEqual(left.body, b'a' * 131072)
        self.assertEqual(right.body, b'b' * 65536)
