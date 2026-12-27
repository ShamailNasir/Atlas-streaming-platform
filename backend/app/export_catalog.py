"""Build the server-only catalog snapshot and ranked neighbours from trusted Atlas artifacts."""
import gzip
import json
from pathlib import Path

import joblib
import numpy as np
from sklearn.preprocessing import normalize

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / 'backend/models'


def load(name):
    return joblib.load(MODELS / (name + '.pkl'))


def build():
    movies = load('movie_list')
    features = load('similarity')
    ids = load('user_movie_matrix').columns
    matrix = normalize(load('collaborative_model')._fit_X)
    assert features.shape == (len(movies), len(movies)) and len(ids) == matrix.shape[0]
    by_id = {int(row.id): i for i, row in movies.iterrows() if row.media_type == 'movie'}
    fields = ['id', 'title', 'media_type', 'poster_path', 'backdrop_path', 'vote_average',
              'release_date', 'genres', 'original_language', 'popularity', 'vote_count', 'overview']
    titles = json.loads(movies[fields].to_json(orient='records'))
    for i, row in enumerate(titles):
        scores = features[i]
        top = np.argpartition(-scores, 55)[:55]
        row['content'] = [int(j) for j in top[np.argsort(-scores[top])]
                          if j != i and scores[j] > 0 and titles[j]['media_type'] == row['media_type']][:24]
    # Keep only rankings. No ratings, user identifiers or model weights are deployed.
    for start in range(0, len(ids), 128):
        block = (matrix[start:start+128] @ matrix.T).toarray()
        for pos, scores in enumerate(block, start):
            idx = by_id.get(int(ids[pos]))
            if idx is None:
                continue
            top = np.argpartition(-scores, 25)[:25]
            titles[idx]['collab'] = [by_id[int(ids[j])] for j in top[np.argsort(-scores[top])]
                                     if pos != j and scores[j] > 0 and int(ids[j]) in by_id][:24]
    raw = json.dumps(titles, ensure_ascii=False, separators=(',', ':')).encode()
    (ROOT / 'frontend/server/catalog.json.gz').write_bytes(gzip.compress(raw, mtime=0))
    print('Titles', len(titles), 'collaborative lists', sum(bool(t.get('collab')) for t in titles))


if __name__ == '__main__':
    build()
