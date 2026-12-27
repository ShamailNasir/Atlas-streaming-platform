export async function tmdb(path, params = {}, timeout = 6500) {
    const token = process.env.TMDB_API_KEY?.trim();
    if (!token) throw new Error('No catalog credential');
    const url = new URL('https://api.themoviedb.org/3/' + path);
    const headers = {};
    if (token.includes('.')) headers.Authorization = 'Bearer ' + token;
    else url.searchParams.set('api_key', token);
    for (const [name, value] of Object.entries(params)) {
        if (value) url.searchParams.set(name, value);
    }
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(timeout) });
    if (!response.ok) throw new Error('Catalog request failed');
    return response.json();
}
