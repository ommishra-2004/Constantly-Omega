import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * Connection states for the WebSocket.
 * IDLE        → No connection attempted yet.
 * CONNECTING  → WebSocket is opening.
 * CONNECTED   → Open and ready to send/receive.
 * DISCONNECTED → Closed (intentionally or by server).
 * ERROR       → An error occurred.
 */
export const WS_STATUS = {
  IDLE: 'idle',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  ERROR: 'error',
};

export default function useWebSocket() {
  const [status, setStatus] = useState(WS_STATUS.IDLE);
  const [lastMessage, setLastMessage] = useState(null);
  const wsRef = useRef(null);


  // ── Disconnect ──────────────────────────────────────────
  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      if (
        wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING
      ) {
        wsRef.current.close(1000, 'Client disconnecting');
      }
      wsRef.current = null;
    }
    setStatus(WS_STATUS.DISCONNECTED);
    setLastMessage(null);
  }, []);

  // ── Clear message queue (no-op kept for API compat) ────────────────
  const clearQueue = useCallback(() => {}, []);

  // ── Connect ─────────────────────────────────────────────
  const connect = useCallback(
    (url) => {
      // Tear down any existing connection first
      if (wsRef.current) disconnect();

      setStatus(WS_STATUS.CONNECTING);
      setLastMessage(null);

      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setStatus(WS_STATUS.CONNECTED);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setLastMessage(data);
          // messageQueue removed — was accumulating unboundedly and never consumed
        } catch {
          setLastMessage(event.data);
        }
      };

      ws.onerror = () => {
        setStatus(WS_STATUS.ERROR);
      };

      ws.onclose = (event) => {
        // Only update if this is still the active socket
        if (wsRef.current === ws) {
          setStatus(WS_STATUS.DISCONNECTED);
          wsRef.current = null;
        }
      };
    },
    [disconnect],
  );

  // ── Send ────────────────────────────────────────────────
  const sendMessage = useCallback((data) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const payload = typeof data === 'string' ? data : JSON.stringify(data);
      wsRef.current.send(payload);
      return true;
    }
    return false;
  }, []);

  // ── Cleanup on unmount ──────────────────────────────────
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onerror = null;
        wsRef.current.onclose = null;
        if (
          wsRef.current.readyState === WebSocket.OPEN ||
          wsRef.current.readyState === WebSocket.CONNECTING
        ) {
          wsRef.current.close(1000, 'Component unmounting');
        }
        wsRef.current = null;
      }
    };
  }, []);

  return { status, lastMessage, connect, disconnect, sendMessage, clearQueue };
}
