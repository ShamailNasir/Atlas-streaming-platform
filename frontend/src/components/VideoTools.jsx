import React, { useEffect, useRef, useState } from 'react';
import { parseCaptions } from '../services/captions';

export default function VideoTools({ video }) {
    const [resolution, setResolution] = useState('');
    const [message, setMessage] = useState('');
    const [loaded, setLoaded] = useState(false);
    const track = useRef(null);
    const version = useRef(0);
    useEffect(() => {
        const player = video.current;
        const measure = () => setResolution(player.videoWidth ? player.videoWidth + ' × ' + player.videoHeight : '');
        player.addEventListener('resize', measure);
        player.addEventListener('loadedmetadata', measure);
        measure();
        return () => {
            version.current++;
            player.removeEventListener('resize', measure);
            player.removeEventListener('loadedmetadata', measure);
        };
    }, [video]);
    function clear() {
        version.current++;
        const t = track.current;
        if (t) {
            t.mode = 'hidden';
            for (const cue of Array.from(t.cues || [])) t.removeCue(cue);
            t.mode = 'disabled';
        }
        setMessage('');
        setLoaded(false);
    }
    async function load(event) {
        const file = event.target.files[0];
        event.target.value = '';
        if (!file) return;
        const id = ++version.current;
        try {
            if (file.size > 2097152) throw new Error('Choose a subtitle file under 2 MiB.');
            const data = await file.text();
            if (id !== version.current || !video.current) return;
            const cues = parseCaptions(data);
            clear();
            track.current ||= video.current.addTextTrack('subtitles', 'Local subtitles');
            for (const cue of cues) track.current.addCue(new VTTCue(cue.start, cue.end, cue.text));
            track.current.mode = 'showing';
            setLoaded(true);
            setMessage(file.name);
        } catch (error) { setMessage(error.message); }
    }
    return <div className="mb-3 text-xs text-white/80">
        <div className="flex flex-wrap items-center gap-3">
            {resolution && <span aria-label="Decoded resolution" className="font-semibold text-sky-200">{resolution}</span>}
            <label>Speed <select aria-label="Speed" className="rounded bg-zinc-800 px-2 py-2 text-white" defaultValue="1"
                onChange={e => { video.current.playbackRate = Number(e.target.value); }}>
                {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(n => <option key={n} value={n}>{n}×</option>)}
            </select></label>
            <label className="cursor-pointer rounded-lg border border-white/25 px-3 py-2 focus-within:ring-2">
                Local subtitles (.srt or .vtt)
                <input type="file" className="sr-only" accept=".srt,.vtt" onChange={load} />
            </label>
            {loaded && <button type="button" className="underline" onClick={clear}>Remove subtitles</button>}
        </div>
        <div role="status" className="mt-1 break-all">{message}</div>
    </div>;
}
