import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.ml_service import RecommenderService

ml = RecommenderService()
ml.load_models()
df = ml.movie_list
for idx, row in df[df['title'].str.contains('Crown', case=False, na=False)].iterrows():
    print(row['id'], row['title'])
