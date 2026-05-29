#!/bin/bash
# ─────────────────────────────────────────────────────────────
# DevDuel — One-command launch script
#
# Usage:
#   ./run.sh          # Build frontend + start backend
#   ./run.sh dev      # Start both in dev mode (hot reload)
#   ./run.sh build    # Only build the frontend
# ─────────────────────────────────────────────────────────────

set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
FRONTEND_DIR="$ROOT_DIR/frontend"
BACKEND_DIR="$ROOT_DIR/backend"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

case "${1:-prod}" in
  dev)
    echo -e "${BLUE}⚡ Starting DevDuel in DEV mode...${NC}"
    echo -e "${YELLOW}  Frontend: http://localhost:5173 (Vite with hot reload)${NC}"
    echo -e "${YELLOW}  Backend:  http://localhost:8000 (uvicorn with auto-reload)${NC}"
    echo ""

    # Start backend in background
    echo -e "${GREEN}▶ Starting backend...${NC}"
    cd "$BACKEND_DIR"
    uvicorn main:app --reload --host 0.0.0.0 --port 8000 &
    BACKEND_PID=$!

    # Start frontend
    echo -e "${GREEN}▶ Starting frontend dev server...${NC}"
    cd "$FRONTEND_DIR"
    npm run dev &
    FRONTEND_PID=$!

    # Trap Ctrl+C to kill both
    trap "echo -e '\n${YELLOW}Shutting down...${NC}'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM

    wait
    ;;

  build)
    echo -e "${BLUE}📦 Building frontend...${NC}"
    cd "$FRONTEND_DIR"
    npm run build
    echo -e "${GREEN}✅ Frontend built to frontend/dist/${NC}"
    ;;

  prod|*)
    echo -e "${BLUE}🚀 Building and starting DevDuel...${NC}"

    # Step 1: Build frontend
    echo -e "${GREEN}▶ Building frontend...${NC}"
    cd "$FRONTEND_DIR"
    npm run build
    echo -e "${GREEN}✅ Frontend built.${NC}"

    # Step 2: Start backend (serves frontend from dist/)
    echo -e "${GREEN}▶ Starting server at http://localhost:8000${NC}"
    cd "$BACKEND_DIR"
    uvicorn main:app --host 0.0.0.0 --port 8000
    ;;
esac
