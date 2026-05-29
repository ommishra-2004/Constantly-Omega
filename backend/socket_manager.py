"""
socket_manager.py — WebSocket connection manager & matchmaking engine for DevDuel.

Handles the waiting queue, room creation, and broadcasting messages to paired players.
"""
from __future__ import annotations

import uuid
import asyncio
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple

from fastapi import WebSocket


@dataclass
class Room:
    """Represents a 1v1 match room between two players."""
    room_id: str
    player1_id: str
    player2_id: str
    player1_ws: WebSocket
    player2_ws: WebSocket
    question: dict = field(default_factory=dict)
    is_active: bool = True
    # Best passed-test score per player (for timeout tiebreaker)
    player1_passed: int = 0
    player2_passed: int = 0
    # 10-minute countdown task — cancelled if someone wins early
    timer_task: object = field(default=None)


class ConnectionManager:
    """
    Manages WebSocket connections, matchmaking queue, and active rooms.
    """

    def __init__(self):
        # Waiting queue: list of (client_id, websocket) tuples
        self._queue: List[Tuple[str, WebSocket]] = []
        self._queue_lock = asyncio.Lock()

        # Active rooms keyed by room_id
        self._rooms: Dict[str, Room] = {}

        # Reverse lookup: client_id -> room_id
        self._client_to_room: Dict[str, str] = {}

    # ── Queue Management ──────────────────────────────────────────────

    async def enqueue(self, client_id: str, websocket: WebSocket) -> Optional[Room]:
        """
        Add a player to the waiting queue.
        If a partner is already waiting, pop both and create a Room.
        Returns the Room if a match was made, otherwise None.
        """
        async with self._queue_lock:
            # Check if there's already someone waiting
            if self._queue:
                partner_id, partner_ws = self._queue.pop(0)
                room = self._create_room(partner_id, partner_ws, client_id, websocket)
                return room
            else:
                self._queue.append((client_id, websocket))
                return None

    def _create_room(
        self,
        p1_id: str, p1_ws: WebSocket,
        p2_id: str, p2_ws: WebSocket,
    ) -> Room:
        """Create a new Room and register both players."""
        room_id = uuid.uuid4().hex[:12]
        room = Room(
            room_id=room_id,
            player1_id=p1_id,
            player2_id=p2_id,
            player1_ws=p1_ws,
            player2_ws=p2_ws,
        )
        self._rooms[room_id] = room
        self._client_to_room[p1_id] = room_id
        self._client_to_room[p2_id] = room_id
        return room

    # ── Room Lookup ───────────────────────────────────────────────────

    def get_room_for_client(self, client_id: str) -> Optional[Room]:
        """Return the Room a client belongs to, or None."""
        room_id = self._client_to_room.get(client_id)
        if room_id is None:
            return None
        return self._rooms.get(room_id)

    def get_opponent_id(self, client_id: str) -> Optional[str]:
        """Return the opponent's client_id, or None."""
        room = self.get_room_for_client(client_id)
        if room is None:
            return None
        return room.player2_id if client_id == room.player1_id else room.player1_id

    # ── Broadcasting ──────────────────────────────────────────────────

    async def broadcast_to_room(self, room: Room, message: dict):
        """Send a JSON message to both players in a room."""
        for ws in (room.player1_ws, room.player2_ws):
            try:
                await ws.send_json(message)
            except Exception:
                pass  # Connection may already be closed

    async def send_to_client(self, client_id: str, message: dict):
        """Send a JSON message to a specific client."""
        room = self.get_room_for_client(client_id)
        if room is None:
            return
        ws = room.player1_ws if client_id == room.player1_id else room.player2_ws
        try:
            await ws.send_json(message)
        except Exception:
            pass

    # ── Cleanup ───────────────────────────────────────────────────────

    async def close_room(self, room: Room, reason: str = "game_over"):
        """Deactivate a room and remove player mappings."""
        room.is_active = False

        # Cancel the 10-minute countdown if it's still running
        if room.timer_task is not None and not room.timer_task.done():
            room.timer_task.cancel()

        self._client_to_room.pop(room.player1_id, None)
        self._client_to_room.pop(room.player2_id, None)
        self._rooms.pop(room.room_id, None)

        # Do NOT force-close sockets here. The frontend navigates
        # away on its own when it receives 'game_over'. Force-closing
        # causes a WebSocketDisconnect that races with the game_over
        # message, making the winner see "YOU LOST" instead.

    async def remove_from_queue(self, client_id: str):
        """Remove a client from the waiting queue (e.g. on disconnect)."""
        async with self._queue_lock:
            self._queue = [
                (cid, ws) for cid, ws in self._queue if cid != client_id
            ]

    async def handle_disconnect(self, client_id: str):
        """Handle a player disconnecting mid-game or from the queue."""
        await self.remove_from_queue(client_id)

        room = self.get_room_for_client(client_id)
        if not room or not room.is_active:
            return

        # Determine survivor directly from room fields — no lookup chain
        if client_id == room.player1_id:
            opponent_id = room.player2_id
            opponent_ws = room.player2_ws
        else:
            opponent_id = room.player1_id
            opponent_ws = room.player1_ws

        # Mark room inactive and cancel timer
        room.is_active = False
        if room.timer_task is not None and not room.timer_task.done():
            room.timer_task.cancel()

        # Clean up mappings
        self._client_to_room.pop(room.player1_id, None)
        self._client_to_room.pop(room.player2_id, None)
        self._rooms.pop(room.room_id, None)

        # Notify survivor using their WebSocket directly
        try:
            await opponent_ws.send_json({
                "type": "opponent_disconnected",
                "message": "Your opponent disconnected. You win!",
                "winner_id": opponent_id,
            })
            print("✅ Notified survivor {} of opponent disconnect".format(opponent_id))
        except Exception as e:
            print("⚠ Failed to notify survivor {}: {}".format(opponent_id, e))


