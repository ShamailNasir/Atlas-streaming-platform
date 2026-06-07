---
title: Atlas-Backend
emoji: 🎥
colorFrom: indigo
colorTo: purple
sdk: docker
app_port: 7860
pinned: false
---

# ATLAS — Intelligent Content Recommendation System

A hybrid machine learning-powered movie recommendation platform that combines **Content-Based Filtering** (TF-IDF + Cosine Similarity) and **Collaborative Filtering** (Item-Item KNN) to deliver personalized movie suggestions through a modern React interface.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, TailwindCSS, Framer Motion |
| **Backend** | FastAPI, Uvicorn, Python 3.10+ |
| **ML Engine** | scikit-learn (TF-IDF, KNN), pandas, NumPy |
| **Live Data** | TMDB API (trending, search, details) |
| **Streaming** | YTS API (torrent sources) |

## Quick Start

### One-Click Launch (Windows)
```
Double-click start.bat
```
This automatically:
1. Creates a Python virtual environment (first run only)
2. Installs all dependencies (first run only)
3. Starts the backend API server
4. Starts the frontend dev server
5. Opens the app in your browser

### Manual Setup

#### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate       # Windows
pip install -r requirements.txt
python -m uvicorn main:app --reload
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Project Structure

```
Atlas/
├── backend/
│   ├── app/                    # FastAPI application
│   │   ├── routers/            # API endpoints
│   │   │   ├── catalog.py      # Home, search, details
│   │   │   ├── recommendations.py  # ML recommendation endpoints
│   │   │   └── streams.py      # Streaming sources
│   │   └── services/           # Business logic
│   │       ├── ml_service.py   # Core ML engine (hybrid filtering)
│   │       ├── tmdb.py         # TMDB API integration
│   │       └── streaming_service.py
│   ├── models/                 # Pre-trained ML models (.pkl)
│   ├── main.py                 # Application entry point
│   ├── requirements.txt        # Python dependencies
│   └── .env                    # API keys
├── frontend/                   # React + Vite application
│   └── src/
│       ├── pages/              # Home, Details, Search, Library, Settings
│       ├── components/         # MovieCard, Sidebar, etc.
│       └── services/           # API client
├── training/                   # Model training scripts (reference only)
│   ├── prep_data.py            # Data cleaning & merging
│   ├── engine.py               # Content-Based model trainer
│   └── collaborative_engine.py # Collaborative model trainer
└── start.bat                   # One-click launcher
```

## How the ML Engine Works

### Content-Based Filtering ("The Librarian")
- Converts movie metadata (title, genres, overview, cast) into TF-IDF vectors
- Computes cosine similarity between all movies
- Pre-computed similarity matrix stored in `models/similarity.pkl`

### Collaborative Filtering ("The Crowd")
- Analyzes user rating patterns using Item-Item KNN
- Finds movies that similar users also enjoyed
- Pre-trained KNN model stored in `models/collaborative_model.pkl`

### Hybrid System
- Combines both engines with configurable weights (α for content, β for collaborative)
- Includes popularity re-ranking, quality filtering, and adult content filtering
- Dynamic inference for movies not in the local database (via TF-IDF model)

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/catalog/home` | Homepage content (trending, personalized, new) |
| GET | `/catalog/search?q=` | Unified search (local + TMDB) |
| GET | `/catalog/details/{id}` | Movie details with recommendations |
| POST | `/recommend/hybrid` | Get hybrid recommendations |
| GET | `/streams/{imdb_id}` | Get streaming sources |

## Environment Variables

Create a `.env` file in the `backend/` directory:
```
TMDB_API_KEY=your_api_key_here
```

## Re-training Models (Optional)

The models are pre-trained and ship with the application. If you need to retrain:

1. Place raw datasets in a `Datasets/` folder
2. Run `python training/prep_data.py` to clean data
3. Run `python training/engine.py` to build content-based model
4. Run `python training/collaborative_engine.py` to build collaborative model
5. Copy the generated `.pkl` files to `backend/models/`
