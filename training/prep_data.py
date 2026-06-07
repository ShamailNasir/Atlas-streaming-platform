import pandas as pd
import os

# ======================================================
#  1. SETUP: Load the Raw Data
# ======================================================
print("\n>>> 1. Loading files...")

# Load the raw CSVs you downloaded
movies = pd.read_csv('Datasets/TMDB_movie_dataset_v11.csv')
tv_shows = pd.read_csv('Datasets/TMDB_tv_dataset_v3.csv')

print(f"   Raw Movies: {len(movies):,}")
print(f"   Raw TV Shows: {len(tv_shows):,}")

# ======================================================
#  2. RENAME COLUMNS (Standardizing)
# ======================================================
print("\n>>> 2. Renaming columns to match...")

# TV Shows use different names than Movies. Let's make them the same.
tv_shows = tv_shows.rename(columns={
    'name': 'title',
    'first_air_date': 'release_date',
    'episode_run_time': 'runtime'
})

# ======================================================
#  3. FIX MISSING COLUMNS (The "Equalizer")
# ======================================================
print("\n>>> 3. Creating missing columns...")

# Tag them so the App knows what is what
movies['media_type'] = 'movie'
tv_shows['media_type'] = 'tv'

# Movies don't have seasons, but our Database needs this column.
movies['number_of_seasons'] = 0
movies['number_of_episodes'] = 0

# TV Shows might be missing homepage/imdb_id in this specific dataset
if 'imdb_id' not in tv_shows.columns:
    tv_shows['imdb_id'] = ""
if 'homepage' not in tv_shows.columns:
    tv_shows['homepage'] = ""

# ======================================================
#  4. FILTERING (Removing the Trash)
# ======================================================
print("\n>>> 4. Filtering garbage...")

# Define a simple filter function
def clean_trash(df):
    # 0. Remove Adult content (if present)
    if 'adult' in df.columns:
        df = df[df['adult'] == False]

    # 1. Must have a Poster (Visuals are key)
    # [FIX] Added .copy() here to prevent SettingWithCopyWarning
    df = df.dropna(subset=['poster_path']).copy()
    
    # 2. Must have at least 10 votes (Removes bad test data)
    df['vote_count'] = pd.to_numeric(df['vote_count'], errors='coerce').fillna(0)
    df = df[df['vote_count'] >= 10]
    
    return df

movies = clean_trash(movies)
tv_shows = clean_trash(tv_shows)

print(f"   Cleaned Movies: {len(movies):,}")
print(f"   Cleaned TV Shows: {len(tv_shows):,}")

# ======================================================
#  5. SELECT & MERGE (The Master List)
# ======================================================
print("\n>>> 5. Merging into one Master Catalog...")

# This is the EXACT list of columns we want in our App
target_columns = [
    'id', 'title', 'overview', 'genres', 
    'poster_path', 'backdrop_path', 
    'vote_average', 'vote_count', 'popularity',
    'release_date', 'runtime', 'original_language',
    'status', 'tagline', 'media_type',
    'number_of_seasons', 'number_of_episodes', 
    'imdb_id', 'homepage'
]

# Force both datasets to have exactly these columns
# (fill_value="" means "if missing, leave blank")
movies = movies.reindex(columns=target_columns, fill_value="")
tv_shows = tv_shows.reindex(columns=target_columns, fill_value="")

# Combine them!
full_catalog = pd.concat([movies, tv_shows], ignore_index=True)

# ======================================================
#  6. FINAL POLISH (Release Year)
# ======================================================
print("\n>>> 6. Extracting Release Year...")

# Extract the first 4 characters of the date (e.g., "2024" from "2024-05-12")
full_catalog['release_year'] = full_catalog['release_date'].astype(str).str[:4]

# Clean up text columns to avoid API errors
text_cols = ['title', 'overview', 'genres', 'backdrop_path', 'tagline']
for col in text_cols:
    full_catalog[col] = full_catalog[col].fillna('')

# ======================================================
#  7. SAVE TO DISK
# ======================================================
output_file = 'data/clean_catalog.csv'
print(f"\n>>> 7. Saving to {output_file}...")

full_catalog.to_csv(output_file, index=False)

print(f"\nSUCCESS! You have {len(full_catalog):,} items.")
print("   Includes: Year, Runtime, Language, Seasons, and Ratings.")