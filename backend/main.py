"""
main.py — FastAPI entrypoint for DevDuel.

Startup: loads the question bank from CSV into memory.
WebSocket: /ws/{client_id} — matchmaking, game events, code submission.
REST: /health — simple health check.
Static: Serves the frontend build from frontend/dist.
"""
from __future__ import annotations

import asyncio
import csv
import json
import os
import random
import time
import html
import re
from contextlib import asynccontextmanager
from typing import Dict, List, Optional

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from socket_manager import ConnectionManager
from judge_api import run_all_test_cases, close_client

# ── Paths ─────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CSV_PATH = os.path.join(BASE_DIR, "..", "questions.csv")
TEST_CASES_DIR = os.path.join(BASE_DIR, "..", "test_cases")
FRONTEND_DIST = os.path.join(BASE_DIR, "..", "frontend", "dist")

# ── In-memory question bank ──────────────────────────────────────────
question_bank: List[dict] = []


def _strip_html(raw_html: str) -> str:
    """Convert HTML description to structured plain text preserving paragraphs & lists."""
    text = html.unescape(raw_html)
    # Block elements → newlines
    text = re.sub(r"<br\s*/?>", "\n", text, flags=re.IGNORECASE)
    text = re.sub(r"</?(?:p|div|section|article)[^>]*>", "\n", text, flags=re.IGNORECASE)
    # List items → bullet points
    text = re.sub(r"<li[^>]*>", "\n\u2022 ", text, flags=re.IGNORECASE)
    text = re.sub(r"</?(?:ul|ol)[^>]*>", "\n", text, flags=re.IGNORECASE)
    # Headings → preserve with newlines
    text = re.sub(r"<h[1-6][^>]*>(.*?)</h[1-6]>", r"\n\1\n", text, flags=re.IGNORECASE | re.DOTALL)
    # Inline code → backticks
    text = re.sub(r"<code[^>]*>(.*?)</code>", r"`\1`", text, flags=re.IGNORECASE | re.DOTALL)
    text = re.sub(r"<pre[^>]*>(.*?)</pre>", lambda m: "\n" + m.group(1).strip() + "\n", text, flags=re.IGNORECASE | re.DOTALL)
    # Strip all remaining HTML tags
    text = re.sub(r"<[^>]+>", "", text)
    # Normalize horizontal whitespace but preserve newlines
    text = re.sub(r"[ \t]+", " ", text)
    # Collapse excessive blank lines (max 2)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def load_question_bank():
    """
    Load questions from CSV into memory.
    Only keep questions that have a corresponding test_cases JSON file.
    """
    global question_bank
    question_bank = []

    csv_path = os.path.abspath(CSV_PATH)
    if not os.path.exists(csv_path):
        print("⚠ CSV not found at {}".format(csv_path))
        return

    with open(csv_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            title = row.get("title", "").strip()
            if not title:
                continue

            # Check if a test case file exists for this question
            test_file = os.path.join(
                os.path.abspath(TEST_CASES_DIR), "{}.json".format(title)
            )
            if not os.path.exists(test_file):
                continue

            question_bank.append({
                "id": row.get("frontendQuestionId", ""),
                "title": title,
                "difficulty": row.get("difficulty", ""),
                "description": _strip_html(row.get("description", "")),
            })

    print("✅ Loaded {} questions with test cases.".format(len(question_bank)))


def load_test_cases(title: str) -> List[dict]:
    """Read the JSON test case file for a given question title."""
    test_file = os.path.join(os.path.abspath(TEST_CASES_DIR), "{}.json".format(title))
    if not os.path.exists(test_file):
        return []
    with open(test_file, "r", encoding="utf-8") as f:
        data = json.load(f)
    return data.get("test_cases", [])


def pick_random_question() -> Optional[dict]:
    """Select a random question from the bank and attach its test cases."""
    if not question_bank:
        return None
    question = random.choice(question_bank)
    test_cases = load_test_cases(question["title"])
    return {**question, "test_cases": test_cases}


# ── Lifespan ──────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: load CSV. Shutdown: cleanup."""
    load_question_bank()
    yield
    await close_client()
    print("🛑 DevDuel server shutting down.")


# ── App ───────────────────────────────────────────────────────────────

app = FastAPI(
    title="DevDuel Backend",
    version="1.0.0",
    description="1v1 competitive coding platform — real-time matchmaking & code execution.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,   # Cannot use True with wildcard origin (CORS spec)
    allow_methods=["*"],
    allow_headers=["*"],
)

manager = ConnectionManager()


# ── 10-Minute Room Timer ────────────────────────────────────────

async def _room_timeout(room):
    """
    Fires after 10 minutes. Decides winner by most test cases passed.
    If still tied, winner is chosen randomly.
    """
    await asyncio.sleep(600)   # 10 minutes
    if not room.is_active:
        return

    p1 = room.player1_passed
    p2 = room.player2_passed

    if p1 > p2:
        winner_id = room.player1_id
    elif p2 > p1:
        winner_id = room.player2_id
    else:
        # Tiebreaker — random
        winner_id = random.choice([room.player1_id, room.player2_id])

    if room.is_active:
        await manager.broadcast_to_room(room, {
            "type": "game_over",
            "winner_id": winner_id,
            "reason": "timeout",
            "message": "⏱ Time's up! Winner decided by test cases passed.",
        })
        print("⏱ Timeout in room {}. Winner: {}".format(room.room_id, winner_id))
        await manager.close_room(room, reason="timeout")



# ── REST Endpoints ────────────────────────────────────────────────────

@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "questions_loaded": len(question_bank),
    }


@app.get("/questions/count")
async def question_count():
    return {"count": len(question_bank)}


# ── WebSocket Endpoint ────────────────────────────────────────────────

@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    await websocket.accept()
    print("🔌 {} connected.".format(client_id))

    # Notify user they're in the queue
    await websocket.send_json({
        "type": "waiting",
        "message": "You are in the matchmaking queue. Waiting for an opponent…",
    })

    # Attempt matchmaking
    room = await manager.enqueue(client_id, websocket)

    if room is not None:
        # Match found! Pick a question and broadcast
        question_data = pick_random_question()

        if question_data is None:
            await manager.broadcast_to_room(room, {
                "type": "error",
                "message": "No questions available. Server misconfigured.",
            })
            await manager.close_room(room, reason="no_questions")
            return

        room.question = question_data  # full data (all test cases) stored server-side

        # Send only 10 random test cases to clients so they can't hardcode all inputs
        all_tc = question_data["test_cases"]
        visible_tc = random.sample(all_tc, min(10, len(all_tc)))

        started_at = time.time()  # Unix timestamp both clients use to sync the timer

        await manager.broadcast_to_room(room, {
            "type": "match_found",
            "room_id": room.room_id,
            "players": [room.player1_id, room.player2_id],
            "started_at": started_at,
            "time_limit": 600,
            "question": {
                "id": question_data["id"],
                "title": question_data["title"],
                "difficulty": question_data["difficulty"],
                "description": question_data["description"],
                "visible_test_cases": visible_tc,
                "total_test_cases": len(all_tc),
            },
        })

        print(
            "⚔️  Match: {} vs {} | Q: {} | Room: {}".format(
                room.player1_id, room.player2_id,
                question_data["title"], room.room_id,
            )
        )

        # Start 10-minute match timer
        room.timer_task = asyncio.create_task(_room_timeout(room))


    # ── Listen for messages ───────────────────────────────────────────
    try:
        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type", "")

            if msg_type == "submit_code":
                await handle_code_submission(client_id, data)

            elif msg_type == "ping":
                await websocket.send_json({"type": "pong"})

            else:
                await websocket.send_json({
                    "type": "error",
                    "message": "Unknown event type: '{}'".format(msg_type),
                })

    except WebSocketDisconnect:
        print("❌ {} disconnected (clean close).".format(client_id))
    except Exception as e:
        print("⚠ {} connection dropped: {} {}".format(client_id, type(e).__name__, e))
    finally:
        # Always clean up — runs whether the tab was closed, connection
        # reset, or any other error occurred
        await manager.handle_disconnect(client_id)



# ── Code Submission Handler ───────────────────────────────────────────

async def handle_code_submission(client_id: str, data: dict):
    """
    Handle a 'submit_code' WebSocket message.
    Expected payload:
      {
        "type": "submit_code",
        "language": "python",
        "code": "def twoSum(nums, target): ..."
      }
    """
    room = manager.get_room_for_client(client_id)
    if room is None or not room.is_active:
        await manager.send_to_client(client_id, {
            "type": "error",
            "message": "You are not in an active room.",
        })
        return

    source_code = data.get("code", "")
    language = data.get("language", "python")
    test_cases = room.question.get("test_cases", [])

    if not source_code.strip():
        await manager.send_to_client(client_id, {
            "type": "error",
            "message": "Empty code submission.",
        })
        return

    if not test_cases:
        await manager.send_to_client(client_id, {
            "type": "error",
            "message": "No test cases loaded for this question.",
        })
        return

    # Notify both players that evaluation started
    await manager.broadcast_to_room(room, {
        "type": "submission_received",
        "client_id": client_id,
        "message": "Player {} submitted code. Running tests…".format(client_id),
    })

    # ── Progress callback: stream individual test results ─────────
    completed_count = 0
    actual_passed_count = 0   # track real passes for opponent bar

    async def on_test_progress(result: dict, index: int):
        nonlocal completed_count, actual_passed_count
        completed_count += 1
        if result.get("passed"):
            actual_passed_count += 1

        # Send live progress to the submitter
        await manager.send_to_client(client_id, {
            "type": "test_progress",
            "test_case_index": index,
            "input": result["input"],
            "expected_output": result["expected_output"],
            "actual_output": result.get("stdout", ""),
            "passed": result["passed"],
            "status": result["status"].get("description", ""),
            "stderr": result.get("stderr"),
            "completed": completed_count,
            "total": len(test_cases),
        })

        # Notify opponent with CORRECT pass count
        opponent_id = manager.get_opponent_id(client_id)
        if opponent_id:
            await manager.send_to_client(opponent_id, {
                "type": "opponent_progress",
                "client_id": client_id,
                "completed": completed_count,
                "total": len(test_cases),
                "passed_count": actual_passed_count,  # Fixed: was always == completed
            })

    # Execute against Judge0 with streaming progress
    result = await run_all_test_cases(
        source_code, language, test_cases, on_progress=on_test_progress
    )

    # Send final consolidated results back to the submitter
    await manager.send_to_client(client_id, {
        "type": "test_results",
        "passed_count": result["passed_count"],
        "total": result["total"],
        "all_passed": result["all_passed"],
        "results": [
            {
                "test_case_index": r["test_case_index"],
                "input": r["input"],
                "expected_output": r["expected_output"],
                "actual_output": r.get("stdout", ""),
                "passed": r["passed"],
                "status": r["status"].get("description", ""),
                "stderr": r.get("stderr"),
            }
            for r in result["results"]
        ],
    })

    # Notify opponent of final progress
    opponent_id = manager.get_opponent_id(client_id)
    if opponent_id:
        await manager.send_to_client(opponent_id, {
            "type": "opponent_progress",
            "client_id": client_id,
            "passed_count": result["passed_count"],
            "total": result["total"],
        })

    # ── Update best score for this player (used by timeout tiebreaker) ──
    if client_id == room.player1_id:
        room.player1_passed = max(room.player1_passed, result["passed_count"])
    else:
        room.player2_passed = max(room.player2_passed, result["passed_count"])

    # ── Win Condition ─────────────────────────────────────────────────
    if result["all_passed"]:
        await manager.broadcast_to_room(room, {
            "type": "game_over",
            "winner_id": client_id,
            "message": "🏆 Player {} solved it! All {} tests passed.".format(
                client_id, result["total"]
            ),
        })
        print("🏆 {} wins in room {}!".format(client_id, room.room_id))
        await manager.close_room(room, reason="game_over")



# ── Serve Frontend Static Files ───────────────────────────────────────
# This MUST come AFTER all API/WebSocket routes so they take priority.

if os.path.isdir(FRONTEND_DIST):
    # Serve static assets (JS, CSS, images, etc.)
    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")), name="static-assets")

    # SPA catch-all: any non-API route serves index.html
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        """Serve the React SPA for all non-API routes."""
        # Check if the requested file exists in dist
        file_path = os.path.join(FRONTEND_DIST, full_path)
        if full_path and os.path.isfile(file_path):
            return FileResponse(file_path)
        # Default: serve index.html (SPA routing)
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))
else:
    print("⚠ Frontend dist not found at {}. Run 'npm run build' in frontend/.".format(FRONTEND_DIST))
    print("  The API will still work, but no UI will be served.")
