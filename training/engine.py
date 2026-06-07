import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import linear_kernel
import joblib

# ======================================================
#  CONTENT-BASED ENGINE ("The Librarian")
# ======================================================
# Logic: "If you read article A, you might like article B because they share similar words."
# Metric: Cosine Similarity on Text Features (Genres, Keywords, Cast)

# 1. CONFIGURATION
# 1. CONFIGURATION
MAX_MOVIES_TO_ANALYZE = 12000  # Limit to top 12k popular movies to save RAM (Reduced from 15k)

print(">>> [Content Engine] 1. Loading Data...")
# Load the cleaned movie catalog
movies_df = pd.read_csv('data/clean_catalog.csv')

# Optimization: Sort by popularity so we recommend famous movies, not obscure ones.
movies_df = movies_df.sort_values(by='popularity', ascending=False).reset_index(drop=True)
movies_engine_df = movies_df.head(MAX_MOVIES_TO_ANALYZE).copy()

print(f"    Total Catalog: {len(movies_df):,} movies")
print(f"    Analyzing Top: {len(movies_engine_df):,} movies")

# ======================================================
#  STEP 1: FEATURE ENGINEERING (Creating the "Soup")
# ======================================================
# combining all important text columns into one single string of "metadata".
print("\n>>> [Content Engine] 2. Creating Text Features...")

def create_metadata_soup(row):
    # We weight the 'genres' heavily (4x) because Genre is the most important feature.
    title = str(row['title']).lower()
    overview = str(row['overview']).lower()
    genres = str(row['genres']).lower().replace('-', ' ')
    keywords = str(row.get('keywords', '')).lower()
    cast = str(row.get('cast', '')).lower()
    
    # The Recipe: Title(2x) + Genres(8x) + Keywords + Cast + Overview
    return (title + " " + title + " " + 
            genres + " " + genres + " " + genres + " " + genres + " " + 
            genres + " " + genres + " " + genres + " " + genres + " " + 
            keywords + " " + cast + " " + overview)

# Apply the function to every movie
movies_engine_df['combined_features'] = movies_engine_df.apply(create_metadata_soup, axis=1)
print("    Metadata soup created successfully.")

# ======================================================
#  STEP 2: VECTORIZATION (TF-IDF)
# ======================================================
# Convert text "soup" into Numbers (Vectors).
# TF-IDF = Term Frequency - Inverse Document Frequency.
# It down-weights common words (like "the", "movie") and highlights unique keywords.
print("\n>>> [Content Engine] 3. Converting Text to Numbers (TF-IDF)...")

tfidf = TfidfVectorizer(stop_words='english', max_features=5000, dtype=np.float32) # Force float32 here

# The Matrix: Rows = Movies, Columns = Unique Words (Top 5000)
tfidf_matrix = tfidf.fit_transform(movies_engine_df['combined_features'])

print(f"    Vector Matrix Shape: {tfidf_matrix.shape} (Movies x Words)")

# ======================================================
#  STEP 3: CALCULATE SIMILARITY
# ======================================================
# Compute "Cosine Similarity". Ideally, this measures the angle between two vectors.
# If angle is small, the movies are similar.
print("\n>>> [Content Engine] 4. Computing Similarity Matrix...")

cosine_sim_matrix = linear_kernel(tfidf_matrix, tfidf_matrix)

# OPTIMIZATION: Convert 64-bit floats to 32-bit floats to halve file size.
# This does not affect accuracy noticeably but saves ~500MB of RAM.
cosine_sim_matrix = cosine_sim_matrix.astype(np.float32)

print(f"    Similarity Matrix Shape: {cosine_sim_matrix.shape}")

# ======================================================
#  STEP 4: SAVE THE BRAIN
# ======================================================
print("\n>>> [Content Engine] 5. Saving Models...")

# Save the Movie List (for lookups)
joblib.dump(movies_engine_df, 'data/movie_list.pkl')

# Save the Similarity Matrix (the math)
joblib.dump(cosine_sim_matrix, 'data/similarity.pkl', compress=3)

# NEW: Save the TF-IDF Model & Matrix for Real-Time Inference (Dynamic Recommendations)
joblib.dump(tfidf, 'data/tfidf_model.pkl', compress=3)
joblib.dump(tfidf_matrix, 'data/tfidf_matrix.pkl', compress=3)

print("SUCCESS! Content-Based Engine is built.")
print("Run 'app/services/ml_service.py' to use this model.")