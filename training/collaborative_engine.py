import pandas as pd
from scipy.sparse import csr_matrix
from sklearn.neighbors import NearestNeighbors
import joblib

# ======================================================
#  COLLABORATIVE ENGINE ("The Crowd")
# ======================================================
# Logic: "Users who liked Movie A also liked Movie B."
# Method: Item-Based Collaborative Filtering using K-Nearest Neighbors (KNN).

# 1. CONFIGURATION
MODEL_METRIC = 'cosine'  # Measure similarity by angle, ignoring rating severity
MODEL_ALGO   = 'brute'   # Brute-force search (most accurate for this dataset size)

print(">>> [Collaborative Engine] 1. Loading Ratings Data...")
ratings_df = pd.read_csv('data/ratings_dataset_2024.csv')

# Load title map to ensure we only train on valid movies
movie_list = joblib.load('data/movie_list.pkl')
valid_movie_ids = movie_list['id'].unique()

# Filter: Only keep ratings for movies that exist in our cleaned catalog
ratings_df = ratings_df[ratings_df['tmdbId'].isin(valid_movie_ids)]

print(f"    Total Ratings: {len(ratings_df):,}")
print(f"    Unique Users:  {ratings_df['userId'].nunique():,}")

# ======================================================
#  STEP 1: CREATE INTERACTION MATRIX (Pivot Table)
# ======================================================
# We transform the list of ratings into a Grid (Matrix).
# Rows    = Users
# Columns = Movies (Items)
# Value   = The Rating (0 if not seen)

print("\n>>> [Collaborative Engine] 2. Building User-Item Matrix...")

interaction_matrix = ratings_df.pivot_table(
    index='userId',
    columns='tmdbId',
    values='rating'
).fillna(0)

print(f"    Matrix Shape: {interaction_matrix.shape} (Users x Movies)")

# ======================================================
#  STEP 2: COMPRESSION (Sparse Matrix)
# ======================================================
# The matrix is mostly empty (zeros). We compress it to save RAM.
print(">>> [Collaborative Engine] 3. Compressing Matrix...")
interaction_sparse = csr_matrix(interaction_matrix.values)

# ======================================================
#  STEP 3: TRAIN THE MODEL (KNN)
# ======================================================
# We use Unsupervised Learning (KNN) to learn the patterns.
# Note: We want to find Similar Items (Movies), so we transpose our matrix
# if we want to query by Movie Vector.
# HOWEVER, for this specific implementation, we are saving the User-Movie matrix 
# to look up user patterns directly.

print(">>> [Collaborative Engine] 4. Training KNN Model...")

model_knn = NearestNeighbors(metric=MODEL_METRIC, algorithm=MODEL_ALGO)

# We fit the Transpose (Movies x Users) because standard KNN finds neighbors for rows.
# If we want "Neighbors of Movie A", Movie A should be a Row.
model_knn.fit(interaction_sparse.T)

print("    Model Trained.")

# ======================================================
#  STEP 4: SAVE
# ======================================================
print("\n>>> [Collaborative Engine] 5. Saving Artifacts...")

# Save the matrix (to look up vectors later)
joblib.dump(interaction_matrix, 'data/user_movie_matrix.pkl', compress=3)

# Save the trained brain
joblib.dump(model_knn, 'data/collaborative_model.pkl', compress=3)

print("SUCCESS! Collaborative Engine built.")