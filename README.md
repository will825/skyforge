# 🚀 SkyForge — Space Intelligence Dashboard

A full-stack space data dashboard that brings NASA feeds, live ISS tracking, solar system visualizations, and more into one sleek mission-control UI.

---

## Screenshots

| | |
|---|---|
| **APOD** — Astronomy Picture of the Day | **Sky Above Me** — Tonight's planets & constellations |
| ![APOD](docs/screenshots/apod.png) | ![Sky Above Me](docs/screenshots/sky-above-me.png) |
| **Space Weather** — Live Kp index & aurora forecast | **ISS Live** — Real-time orbit map & telemetry |
| ![Space Weather](docs/screenshots/space-weather.png) | ![ISS Live](docs/screenshots/iss-live.png) |
| **ISS Passes** — Upcoming flyover predictions | **Satellites** — Hubble, Tiangong & more |
| ![ISS Passes](docs/screenshots/iss-passes.png) | ![Satellites](docs/screenshots/satellites.png) |
| **Meteor Showers** — Annual shower calendar | **Moon** — Phase, illumination & events |
| ![Meteor Showers](docs/screenshots/meteor-showers.png) | ![Moon](docs/screenshots/moon.png) |
| **Asteroids** — Near-Earth Objects radar | **Light Pollution** — Bortle scale for your location |
| ![Asteroids](docs/screenshots/asteroids.png) | ![Light Pollution](docs/screenshots/light-pollution.png) |
| **Launch Tracker** — Live SpaceX countdowns | **3D Solar System** — Interactive orrery |
| ![Launches](docs/screenshots/launches.png) | ![Solar System](docs/screenshots/solar-system.png) |
| **Control Station** — 🔴 Launch sequence | |
| ![Control Station](docs/screenshots/control-station.png) | |

---

## Features

| Page | What it does |
|------|-------------|
| **APOD** | NASA Astronomy Picture of the Day with history browser |
| **ISS Live** | Real-time ISS position on a world map with telemetry |
| **ISS Passes** | Upcoming ISS passes for your location (local time) |
| **Moon Phase** | Current lunar phase with illumination % |
| **Asteroids** | Near-Earth Objects for any date ±7 days (NASA NeoWs) |
| **Launches** | Upcoming rocket launches with live countdown timers |
| **Solar System** | Interactive 3-D orrery built with Three.js |
| **Space Weather** | Real-time Kp index + 3-hour NOAA forecast chart |
| **Satellites** | Live sky positions + upcoming passes for 10 satellites |
| **Meteors** | Next meteor shower with peak date and intensity |
| **Star Chart** | Current night-sky star chart for your location |
| **Space News** | Latest space news via Spaceflight News API |
| **Control Station** | 🔴 Big red launch button with rocket animation |

---

## Tech Stack

**Backend**
- [FastAPI](https://fastapi.tiangolo.com/) + [Pydantic v2](https://docs.pydantic.dev/)
- [Skyfield](https://rhodesmill.org/skyfield/) — satellite & planetary positions
- [SQLite](https://www.sqlite.org/) — APOD history + ISS tracking log
- `httpx` async HTTP client with in-memory caching

**Frontend**
- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/) build tool
- [Tailwind CSS](https://tailwindcss.com/) — dark-mode mission-control styling
- [Three.js](https://threejs.org/) + [@react-three/fiber](https://docs.pmnd.rs/react-three-fiber/) — 3-D solar system
- [Chart.js](https://www.chartjs.org/) — Kp index charts
- [Leaflet](https://leafletjs.com/) — ISS world map

**Infrastructure**
- [Docker](https://www.docker.com/) + Docker Compose — one-command deployment
- nginx — serves the React build + proxies `/api/*` to the FastAPI backend

---

## Quickstart (Docker — recommended)

```bash
git clone https://github.com/will825/skyforge.git
cd skyforge

# Copy the env template and add your NASA key
cp backend/.env.example backend/.env
# Edit backend/.env and set NASA_API_KEY (see below)

docker compose up --build
```

Open **http://localhost** in your browser.

> The backend API docs are available at **http://localhost/api/docs** while the containers are running.

---

## Local Development (without Docker)

### 1 — Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env               # then add your NASA_API_KEY
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API docs: http://127.0.0.1:8000/docs

### 2 — Frontend

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:5173

The Vite dev server automatically proxies `/api/*` to `http://127.0.0.1:8000`.

### 3 — Tests

```bash
cd backend
source .venv/bin/activate
pytest -q
```

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in:

| Variable | Default | Description |
|---|---|---|
| `NASA_API_KEY` | *(required)* | Your NASA API key — get one free at [api.nasa.gov](https://api.nasa.gov/) |
| `NASA_API_BASE` | `https://api.nasa.gov` | NASA base URL |
| `WHERE_ISS_BASE` | `https://api.wheretheiss.at/v1` | ISS telemetry source |
| `USNO_AA_BASE` | `https://aa.usno.navy.mil/api` | Moon phase source |
| `CACHE_TTL_APOD` | `3600` | APOD cache lifetime (seconds) |
| `CACHE_TTL_NEO` | `1800` | Asteroid cache lifetime (seconds) |
| `CACHE_TTL_ISS` | `5` | ISS position cache (seconds) |
| `SQLITE_PATH` | `./skyforge.db` | SQLite database path |
| `CORS_ORIGINS` | `http://localhost:5173` | Allowed dev origins |

> **Free NASA key:** https://api.nasa.gov/ — takes 30 seconds to register. The default `DEMO_KEY` works but is rate-limited.

---

## Project Structure

```
skyforge/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app entry point
│   │   ├── core/              # Config + settings
│   │   ├── db/                # SQLite models + init
│   │   ├── routers/           # One router per feature
│   │   ├── schemas/           # Pydantic request/response models
│   │   ├── services/          # External API clients (NASA, NOAA, etc.)
│   │   └── utils/             # Shared HTTP + cache helpers
│   ├── tests/
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/               # Typed API client
│   │   ├── components/        # Layout, Sidebar, shared UI
│   │   └── pages/             # One component per dashboard page
│   ├── public/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vite.config.ts
├── docker-compose.yml
└── .env.example
```

---

## License

MIT
