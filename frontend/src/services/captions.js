function seconds(value) {
    const parts = value.match(/^(?:(\d{1,3}):)?([0-5]\d):([0-5]\d)[,.](\d{3})$/);
    if (!parts) return NaN;
    return Number(parts[1] || 0) * 3600 + Number(parts[2]) * 60 + Number(parts[3]) + Number(parts[4]) / 1000;
}

// Build cues from timestamps and text only. Ignore WebVTT styling and external references.
export function parseCaptions(input) {
    const cues = [];
    for (const block of input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/)) {
        const lines = block.trim().split('\n');
        if (/^(?:WEBVTT|NOTE|STYLE|REGION)(?:\s|$)/.test(lines[0])) continue;
        const index = lines[0].includes('-->') ? 0 : 1;
        const times = lines[index]?.match(/^(\S+)\s+-->\s+(\S+)/);
        if (!times) continue;
        const start = seconds(times[1]);
        const end = seconds(times[2]);
        const text = lines.slice(index + 1).join('\n').trim();
        if (end > start && text) cues.push({ start, end, text });
        if (cues.length > 20000) throw new Error('The subtitle file has too many cues.');
    }
    if (!cues.length) throw new Error('No valid subtitle cues found. Choose a UTF-8 SRT or VTT file.');
    return cues;
}
