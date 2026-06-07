# Atlas Project: Technical Guide

This document is a simple, easy-to-understand breakdown of how the Atlas project works. You can use this to understand your own code and to confidently answer any questions your teacher might ask!

## 1. The Database: Where does our data live?

**What we are using:** We are using **SQLite** (specifically `aiosqlite` for asynchronous Python).
**Is it online?** No. SQLite is a *local* database. Instead of connecting to a remote server on the internet (like AWS or Firebase), SQLite stores all the user data inside a single file in your backend folder called `atlas.db`.
**Will it work everywhere?** Yes! The beauty of SQLite is that it requires zero setup. Whenever your teacher runs the project on their computer, it will automatically create `atlas.db` and work instantly without needing them to install MySQL or connect to the cloud.

### What does the database store?
Our `users` table stores:
*   User ID, Username, and Email.
*   Password Hash (we use `bcrypt` to securely encrypt passwords so we never store raw text).
*   Liked movies and personal preferences.

---

## 2. The Frontend: What the user sees

The Frontend is the visual face of Atlas. It's built as a **Single Page Application (SPA)**.

*   **React.js (v18):** The core framework. React allows us to build the website using reusable "Components" (like buttons, navigation bars, and movie cards) instead of writing repetitive HTML.
*   **Vite:** This is our build tool. It acts as the engine that runs our local server (`npm run dev`) and bundles our code incredibly fast.
*   **Tailwind CSS:** A utility-first CSS framework. Instead of writing separate `.css` files, we style our website by adding class names directly into our HTML (e.g., `text-white bg-black rounded-lg`). This makes building complex designs much faster.
*   **Framer Motion:** This is the secret sauce behind the "Sexy UI". We use this library for all the fluid animations, 3D card tilts, and the glowing lamp/neon scroll effects on the landing pages.
*   **React Router Dom:** This handles navigation. It allows the user to click between `/login`, `/discover`, and `/landing-a` without the web browser ever needing to refresh the page.

### Key UI Components to know:
*   **Glassmorphism:** You'll see a lot of `backdrop-blur` and `bg-white/5` in the Tailwind code. This creates the "Frosted Glass" effect that gives the platform its premium, modern cinematic look.
*   **LampContainer / Background Shaders:** We use complex gradients and WebGL (math-based drawing) to create the dynamic, fluid backgrounds that move on their own.

---

## 3. The Backend: The brain of the operation

The Backend handles the logic, talks to the database, and provides data to the frontend.

*   **FastAPI & Uvicorn (Python):** We used FastAPI because it is incredibly fast and modern. It automatically creates routes (like `/login` or `/api/movies`) and handles incoming requests from the React frontend. **Uvicorn** is the lightning-fast web server that actually runs the FastAPI application and listens for those requests.
*   **Scikit-Learn & Pandas:** These are Python Data Science libraries. We use them for the "Smart Recommendations" and "Picked For You" algorithms. They analyze user preferences and calculate the mathematical similarity between movies.
*   **TMDB API (HTTPX):** Atlas doesn't store all the movie posters and descriptions itself. Instead, the backend uses `httpx` (an HTTP client) to securely talk to the **The Movie Database (TMDB)** online API to fetch live, real-world movie data and pass it to our frontend.
*   **PyJWT & Bcrypt:** Security libraries. `Bcrypt` scrambles user passwords before saving them to SQLite. `PyJWT` creates "JSON Web Tokens"—which act like digital VIP passes. When a user logs in, the backend gives them a JWT token, which the frontend saves to keep them logged in across pages.

---

## 4. How They Talk To Each Other

1.  A user opens the React frontend and clicks a movie.
2.  The frontend sends an **API Request** (using `axios` or `fetch`) to the Python FastAPI backend.
3.  The Python backend checks the SQLite database or reaches out to the TMDB API to get the movie data.
4.  The backend sends a **JSON Response** back to the frontend.
5.  React receives the JSON and instantly updates the UI to show the movie!
