<p align="center">
  <img src="Comega.png" alt="C Omega Logo" width="200"/>
</p>

<h1 align="center">⚔️ C Omega </h1>

<p align="center">
  <b>1v1 Real-Time Competitive Coding Platform</b><br/>
  Challenge your friends to live coding battles — solve problems faster than your opponent to win!
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10+-blue?logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-18+-green?logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/FastAPI-0.104+-009688?logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Docker-Required-2496ED?logo=docker&logoColor=white" />
  <img src="https://img.shields.io/badge/Piston-Code%20Engine-orange" />
</p>

---

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
  - [macOS Setup](#macos-setup-from-scratch)
  - [Windows Setup](#windows-setup-from-scratch)
- [Installation](#installation)
- [Piston Code Execution Engine Setup](#piston-code-execution-engine-setup)
- [Environment Variables](#environment-variables)
- [Running the Project](#running-the-project)
  - [Development Mode](#development-mode-hot-reload)
  - [Production Mode](#production-mode)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Supported Languages](#supported-languages)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Overview

**C Omega** is a full-stack, real-time 1v1 competitive coding platform where two players are matched together, given a coding problem, and race to solve it first. The platform features:

- 🎮 **Real-time matchmaking** via WebSocket
- 📝 **In-browser code editor** (Monaco Editor — the same editor that powers VS Code)
- ⚡ **Live test case streaming** — see results as they come in
- 👀 **Opponent progress tracking** — watch your opponent's test case progress in real-time
- ⏱️ **10-minute match timer** — if no one solves it, the player with more tests passed wins
- 🏆 **Instant win detection** — pass all test cases to win immediately
- 🔌 **Disconnect handling** — if your opponent disconnects, you win automatically
- 🐍 **Multi-language support** — Python, JavaScript, Java, C, C++

---

## Architecture

```
┌────────────────────┐         WebSocket          ┌──────────────────────┐
│                    │◄──────────────────────────►│                      │
│   React Frontend   │         /ws/{id}           │   FastAPI Backend    │
│   (Vite + TW4)     │                            │   (Python 3.10+)    │
│                    │                            │                      │
│  • Monaco Editor   │                            │  • Matchmaking Queue │
│  • Lobby/Arena/    │                            │  • Room Management   │
│    GameOver views  │                            │  • Code Submission   │
│  • Live progress   │                            │  • Test Evaluation   │
│                    │                            │                      │
└────────────────────┘                            └──────────┬───────────┘
                                                             │
                                                             │ HTTP POST
                                                             │ /api/v2/execute
                                                             ▼
                                                  ┌──────────────────────┐
                                                  │                      │
                                                  │   Piston Engine      │
                                                  │   (Docker Container) │
                                                  │                      │
                                                  │  • Sandboxed exec    │
                                                  │  • Multi-language    │
                                                  │  • Port 2000         │
                                                  │                      │
                                                  └──────────────────────┘
```

---

## Tech Stack

| Layer       | Technology                         |
|-------------|-------------------------------------|
| Frontend    | React 19, Vite 8, Tailwind CSS 4   |
| Code Editor | Monaco Editor (`@monaco-editor/react`) |
| Backend     | Python 3.10+, FastAPI, Uvicorn     |
| WebSocket   | FastAPI WebSocket + custom manager  |
| Code Engine | Piston (Docker-based sandbox)       |
| HTTP Client | httpx (async)                       |
| Realtime    | Native WebSocket API                |

---

## Prerequisites

You need **three things** installed on your system:

1. **Python 3.10+** — for the backend server
2. **Node.js 18+** (with npm) — for the frontend
3. **Docker** — for the Piston code execution engine

Below are **from-scratch** instructions for both macOS and Windows.

---

### macOS Setup (From Scratch)

#### 1. Install Homebrew (Package Manager)

Open **Terminal** (`Cmd + Space` → type "Terminal") and run:

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

After installation, follow the on-screen instructions to add Homebrew to your PATH. Typically:

```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
eval "$(/opt/homebrew/bin/brew shellenv)"
```

Verify:

```bash
brew --version
```

#### 2. Install Python 3.10+

```bash
brew install python@3.12
```

Verify:

```bash
python3 --version
# Should show Python 3.12.x or similar
```

#### 3. Install Node.js 18+

```bash
brew install node
```

Verify:

```bash
node --version   # Should show v18+ or v20+
npm --version    # Should show 9+ or 10+
```

#### 4. Install Docker Desktop

```bash
brew install --cask docker
```

Then **open Docker Desktop** from Applications and wait for it to start (you'll see the Docker whale icon in the menu bar).

Verify:

```bash
docker --version
docker compose version
```

#### 5. Install Git

```bash
brew install git
```

Verify:

```bash
git --version
```

---

### Windows Setup (From Scratch)

#### 1. Install Python 3.10+

1. Go to [https://www.python.org/downloads/](https://www.python.org/downloads/)
2. Download the latest Python 3.12+ installer
3. **IMPORTANT:** Check ✅ **"Add Python to PATH"** during installation
4. Click "Install Now"

Verify (open **Command Prompt** or **PowerShell**):

```powershell
python --version
# Should show Python 3.12.x or similar
```

> **Note:** On Windows, use `python` instead of `python3`, and `pip` instead of `pip3`.

#### 2. Install Node.js 18+

1. Go to [https://nodejs.org/](https://nodejs.org/)
2. Download the **LTS** version (18+ or 20+)
3. Run the installer with default settings

Verify:

```powershell
node --version   # Should show v18+ or v20+
npm --version    # Should show 9+ or 10+
```

#### 3. Install Docker Desktop

1. Go to [https://www.docker.com/products/docker-desktop/](https://www.docker.com/products/docker-desktop/)
2. Download and install Docker Desktop for Windows
3. During setup, ensure **WSL 2** backend is selected (recommended)
4. **Restart your computer** if prompted
5. Open Docker Desktop and wait for it to initialize

Verify:

```powershell
docker --version
docker compose version
```

> **Note:** If Docker commands fail, make sure Docker Desktop is running (check the system tray).

#### 4. Install Git

1. Go to [https://git-scm.com/download/win](https://git-scm.com/download/win)
2. Download and install with default settings
3. During installation, select **"Git from the command line and also from 3rd-party software"**

Verify:

```powershell
git --version
```

---

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/DevDuel.git
cd DevDuel
```

> Replace `YOUR_USERNAME` with your actual GitHub username.

### 2. Set Up the Backend (Python)

**macOS / Linux:**

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cd ..
```

**Windows (Command Prompt):**

```cmd
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
cd ..
```

**Windows (PowerShell):**

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..
```

> **PowerShell Execution Policy Error?** Run this first:
> ```powershell
> Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
> ```

### 3. Set Up the Frontend (Node.js)

```bash
cd frontend
npm install
cd ..
```

This installs all React, Vite, Tailwind CSS, and Monaco Editor dependencies.

---

## Piston Code Execution Engine Setup

DevDuel uses [Piston](https://github.com/engineer-man/piston) — a lightweight, Docker-based code execution engine — to safely run user-submitted code in a sandbox.

### 1. Start the Piston Container

```bash
cd judge0
docker compose up -d
cd ..
```

This pulls the Piston image and starts it on **port 2000**.

Verify it's running:

```bash
docker ps
# You should see a container named "piston_api"
```

```bash
curl http://localhost:2000/api/v2/runtimes
# Should return a JSON array (might be empty if no runtimes are installed yet)
```

On Windows (if `curl` is not available), open a browser and go to: `http://localhost:2000/api/v2/runtimes`

### 2. Install Language Runtimes

Piston starts with **no languages installed**. You must install them:

**macOS / Linux / Git Bash:**

```bash
# Python 3.10
curl -X POST http://localhost:2000/api/v2/packages \
  -H 'Content-Type: application/json' \
  -d '{"language":"python","version":"3.10.0"}'

# JavaScript (Node.js 18)
curl -X POST http://localhost:2000/api/v2/packages \
  -H 'Content-Type: application/json' \
  -d '{"language":"node","version":"18.15.0"}'

# Java 15
curl -X POST http://localhost:2000/api/v2/packages \
  -H 'Content-Type: application/json' \
  -d '{"language":"java","version":"15.0.2"}'
```

**Windows (PowerShell):**

```powershell
# Python 3.10
Invoke-RestMethod -Method POST -Uri "http://localhost:2000/api/v2/packages" `
  -ContentType "application/json" `
  -Body '{"language":"python","version":"3.10.0"}'

# JavaScript (Node.js 18)
Invoke-RestMethod -Method POST -Uri "http://localhost:2000/api/v2/packages" `
  -ContentType "application/json" `
  -Body '{"language":"node","version":"18.15.0"}'

# Java 15
Invoke-RestMethod -Method POST -Uri "http://localhost:2000/api/v2/packages" `
  -ContentType "application/json" `
  -Body '{"language":"java","version":"15.0.2"}'
```

**Verify installed runtimes:**

```bash
curl http://localhost:2000/api/v2/runtimes
```

You should see `python`, `javascript`, and `java` in the output.

> **💡 Optional:** Install C/C++ support:
> ```bash
> curl -X POST http://localhost:2000/api/v2/packages \
>   -H 'Content-Type: application/json' \
>   -d '{"language":"gcc","version":"10.2.0"}'
> ```

---

## Environment Variables

### Root `.env`

Copy the example file:

```bash
cp .env.example .env
```

Then edit `.env` and add your Gemini API key (if applicable):

```env
GEMINI_API_KEY="your-actual-api-key"
```

### Frontend `.env` (Optional)

The frontend `.env` file at `frontend/.env` is pre-configured for local development. You only need to change it if your backend runs on a different machine:

```env
# Default: uses relative WebSocket path (works out of the box)
VITE_WS_URL=

# For remote backend:
# VITE_WS_URL=ws://192.168.1.50:8000/ws
```

### Piston URL (Optional)

The backend defaults to `http://localhost:2000` for Piston. Override with:

```bash
export PISTON_URL=http://your-piston-host:2000  # macOS/Linux
set PISTON_URL=http://your-piston-host:2000      # Windows CMD
$env:PISTON_URL="http://your-piston-host:2000"   # PowerShell
```

---

## Running the Project

> **⚠️ Make sure Docker Desktop is running and Piston is up before starting!**

### Development Mode (Hot Reload)

This starts both frontend (port 5173) and backend (port 8000) with live reloading.

**macOS / Linux:**

```bash
# Terminal 1 — Start Backend
cd backend
source venv/bin/activate
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

```bash
# Terminal 2 — Start Frontend
cd frontend
npm run dev
```

**Windows (Command Prompt):**

```cmd
:: Terminal 1 — Start Backend
cd backend
venv\Scripts\activate
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

```cmd
:: Terminal 2 — Start Frontend
cd frontend
npm run dev
```

**Windows (PowerShell):**

```powershell
# Terminal 1 — Start Backend
cd backend
.\venv\Scripts\Activate.ps1
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

```powershell
# Terminal 2 — Start Frontend
cd frontend
npm run dev
```

Now open **http://localhost:5173** in your browser.

> **💡 Tip:** Open two browser tabs (or use incognito) to test the 1v1 matchmaking — each tab is a separate player!

---

### Production Mode

Build the frontend and serve everything from the FastAPI backend on a single port.

**macOS / Linux:**

```bash
# Step 1: Build frontend
cd frontend
npm run build
cd ..

# Step 2: Start server
cd backend
source venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000
```

**Windows:**

```cmd
:: Step 1: Build frontend
cd frontend
npm run build
cd ..

:: Step 2: Start server
cd backend
venv\Scripts\activate
uvicorn main:app --host 0.0.0.0 --port 8000
```

Now open **http://localhost:8000** in your browser. The FastAPI server serves both the API and the built React frontend.

---

### Using the Run Script (macOS / Linux Only)

A convenience script is provided:

```bash
chmod +x run.sh

# Production mode (build + serve)
./run.sh

# Development mode (hot reload)
./run.sh dev

# Build frontend only
./run.sh build
```

---

## Project Structure

```
DevDuel/
├── backend/                    # FastAPI backend server
│   ├── main.py                 # App entrypoint — routes, WebSocket, matchmaking
│   ├── socket_manager.py       # WebSocket connection manager & room logic
│   ├── judge_api.py            # Piston API integration — code execution
│   └── requirements.txt        # Python dependencies
│
├── frontend/                   # React frontend (Vite + Tailwind CSS 4)
│   ├── src/
│   │   ├── App.jsx             # Main app — phase management & WebSocket handling
│   │   ├── main.jsx            # React entry point
│   │   ├── index.css           # Global styles & Tailwind config
│   │   ├── components/
│   │   │   ├── Lobby.jsx       # Landing screen & matchmaking UI
│   │   │   ├── Arena.jsx       # Coding arena with Monaco editor
│   │   │   ├── GameOver.jsx    # Victory/defeat screen
│   │   │   └── MatchFoundSplash.jsx  # Animated match found transition
│   │   └── hooks/
│   │       └── useWebSocket.js # Custom WebSocket hook with reconnection
│   ├── package.json            # Node.js dependencies
│   └── vite.config.js          # Vite config with backend proxy
│
├── judge0/                     # Piston Docker configuration
│   └── docker-compose.yml      # Piston container definition
│
├── piston/                     # Piston runtime packages (git-ignored, auto-generated)
│   └── packages/               # Downloaded language runtimes (managed by Docker)
│
├── test_cases/                 # Test case JSON files for each problem
│   ├── Two Sum.json
│   ├── Palindrome Number.json
│   └── ... (9 problems)
│
├── test_cases_alpha/           # Extended test case library (700+ problems)
│
├── questions.csv               # Question bank (titles, difficulty, descriptions)
│
├── Animated_Landing_Page/      # Standalone animated landing page (Three.js)
│
├── run.sh                      # One-command launch script (macOS/Linux)
├── .env.example                # Environment variable template
├── .gitignore                  # Git ignore rules
└── README.md                   # This file
```

---

## How It Works

1. **Player joins the lobby** → clicks "Find Match" → connects via WebSocket
2. **Matchmaking** → server queues the player; when a second player joins, they're paired into a **Room**
3. **Match starts** → both players receive the same coding problem with visible test cases and a 10-minute timer
4. **Coding** → players write solutions in the Monaco editor, select their language, and submit
5. **Execution** → code is sent to the Piston sandbox via HTTP; each test case runs concurrently
6. **Live progress** → test results stream back in real-time to both players
7. **Win condition** → first to pass ALL test cases wins instantly; if timer runs out, the player with more passing tests wins

---

## Supported Languages

| Language   | Piston Runtime | Version  |
|------------|---------------|----------|
| Python     | python        | 3.10.0   |
| JavaScript | node          | 18.15.0  |
| Java       | java          | 15.0.2   |
| C++        | gcc (c++)     | 10.2.0   |
| C          | gcc (c)       | 10.2.0   |

---

## Troubleshooting

### Common Issues

| Problem | Solution |
|---------|----------|
| `docker compose up` fails | Make sure Docker Desktop is running. On Windows, check WSL 2 is installed. |
| `curl: command not found` (Windows) | Use PowerShell `Invoke-RestMethod` commands instead, or install Git Bash. |
| `uvicorn: command not found` | Make sure the Python virtual environment is activated (`source venv/bin/activate` or `venv\Scripts\activate`). |
| `npm: command not found` | Node.js is not installed or not in PATH. Reinstall Node.js. |
| `EACCES: permission denied` (npm) | On macOS, don't use `sudo`. Fix permissions: `sudo chown -R $(whoami) ~/.npm` |
| Frontend shows but no matchmaking | Check that the backend is running on port 8000 and Piston on port 2000. |
| Code submission returns errors | Verify Piston runtimes are installed: `curl http://localhost:2000/api/v2/runtimes` |
| `⚠ CSV not found` on backend start | Make sure you're running `uvicorn` from the `backend/` directory. |
| WebSocket connection fails | In dev mode, Vite proxies `/ws` to port 8000 — make sure backend is running. |
| PowerShell blocks `Activate.ps1` | Run: `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser` |
| Piston container exits immediately | Check Docker logs: `docker logs piston_api`. Ensure `privileged: true` is set. |
| Port 8000/5173/2000 already in use | Kill the process: `lsof -ti:8000 \| xargs kill` (macOS) or `netstat -ano \| findstr :8000` (Windows). |

### Verifying Everything is Running

Run these checks:

```bash
# 1. Piston is running
curl http://localhost:2000/api/v2/runtimes

# 2. Backend is running
curl http://localhost:8000/health

# 3. Frontend is running (dev mode)
curl http://localhost:5173
```

---

## Quick Start (TL;DR)

```bash
# 1. Clone
git clone https://github.com/YOUR_USERNAME/DevDuel.git && cd DevDuel

# 2. Backend setup
cd backend && python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt && cd ..

# 3. Frontend setup
cd frontend && npm install && cd ..

# 4. Start Piston
cd judge0 && docker compose up -d && cd ..

# 5. Install Python runtime in Piston
curl -X POST http://localhost:2000/api/v2/packages -H 'Content-Type: application/json' -d '{"language":"python","version":"3.10.0"}'

# 6. Run in dev mode (two terminals)
# Terminal 1: cd backend && source venv/bin/activate && uvicorn main:app --reload --host 0.0.0.0 --port 8000
# Terminal 2: cd frontend && npm run dev

# 7. Open http://localhost:5173 in two browser tabs and battle!
```

---

## License

This project is for educational and personal use.

---

<p align="center">
  Made with ☕ and competitive spirit
</p>
