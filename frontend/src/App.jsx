import { useState, useEffect, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import useWebSocket, { WS_STATUS } from './hooks/useWebSocket';
import Lobby from './components/Lobby';
import Arena from './components/Arena';
import GameOver from './components/GameOver';
import MatchFoundSplash from './components/MatchFoundSplash';

function getWsBase() {
  const envUrl = import.meta.env.VITE_WS_URL;
  if (envUrl) return envUrl;
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

const WS_BASE = getWsBase();

function App() {
  const [playerId]        = useState(() => uuidv4());
  const [phase, setPhase] = useState('lobby');
  const [question, setQuestion]           = useState(null);
  const [isVictory, setIsVictory]         = useState(false);
  const [isSubmitting, setIsSubmitting]   = useState(false);
  const [matchPlayers, setMatchPlayers]   = useState(null);
  const [matchMeta, setMatchMeta]         = useState(null); // { startedAt, timeLimit }
  const [testResults, setTestResults]     = useState([]);
  const [testProgress, setTestProgress]   = useState(null);
  const [opponentProgress, setOpponentProgress] = useState(null);
  const [finalStats, setFinalStats]       = useState(null);

  // ── Refs ──────────────────────────────────────────────
  const testResultsRef   = useRef([]);
  const questionRef      = useRef(null);
  // Guard: only fire the disconnect-defeat if we were genuinely
  // connected while the arena was active (blocks splash→arena race)
  const connectedInArena = useRef(false);

  useEffect(() => { testResultsRef.current = testResults; }, [testResults]);
  useEffect(() => { questionRef.current    = question;    }, [question]);

  // Hook must come BEFORE any useEffect that reads `status`
  const { status, lastMessage, connect, disconnect, sendMessage, clearQueue } =
    useWebSocket();

  // Track genuine connected-in-arena state
  useEffect(() => {
    if (status === WS_STATUS.CONNECTED && phase === 'arena') {
      connectedInArena.current = true;
    }
    if (phase !== 'arena' && phase !== 'splash') {
      connectedInArena.current = false;
    }
  }, [status, phase]);

  // ── Handle incoming WebSocket messages ────────────────
  useEffect(() => {
    if (!lastMessage || typeof lastMessage !== 'object') return;

    switch (lastMessage.type) {
      case 'match_found':
        setQuestion(lastMessage.question ?? null);
        setMatchPlayers(lastMessage.players ?? []);
        setMatchMeta({
          startedAt: lastMessage.started_at ?? (Date.now() / 1000),
          timeLimit: lastMessage.time_limit ?? 600,
        });
        setPhase('splash');
        setTimeout(() => setPhase('arena'), 2000);
        break;

      case 'test_progress':
        setTestResults((prev) => {
          const updated = [...prev];
          updated[lastMessage.test_case_index] = {
            index:           lastMessage.test_case_index,
            input:           lastMessage.input,
            expected_output: lastMessage.expected_output,
            actual_output:   lastMessage.actual_output,
            passed:          lastMessage.passed,
            status:          lastMessage.status,
            stderr:          lastMessage.stderr,
          };
          return updated;
        });
        setTestProgress({ completed: lastMessage.completed, total: lastMessage.total });
        break;

      case 'test_results':
        setTestResults(
          lastMessage.results.map((r) => ({
            index:           r.test_case_index,
            input:           r.input,
            expected_output: r.expected_output,
            actual_output:   r.actual_output,
            passed:          r.passed,
            status:          r.status,
            stderr:          r.stderr,
          }))
        );
        setTestProgress({ completed: lastMessage.total, total: lastMessage.total });
        setIsSubmitting(false);
        break;

      case 'opponent_progress':
        setOpponentProgress({
          passed_count: lastMessage.passed_count,
          total:        lastMessage.total,
          completed:    lastMessage.completed,
        });
        break;

      case 'submission_received':
        break;

      case 'game_over': {
        setIsVictory(lastMessage.winner_id === playerId);
        const latestResults  = testResultsRef.current;
        const latestQuestion = questionRef.current;
        setFinalStats({
          passed_count: latestResults.filter((r) => r?.passed).length,
          total: latestResults.length || latestQuestion?.total_test_cases || 0,
        });
        setPhase('gameover');
        setIsSubmitting(false);
        break;
      }

      case 'opponent_disconnected':
        setIsVictory(lastMessage.winner_id === playerId);
        setPhase('gameover');
        setIsSubmitting(false);
        break;

      case 'error':
        console.error('[C Omega] Server error:', lastMessage.message);
        setIsSubmitting(false);
        break;

      default:
        break;
    }
  }, [lastMessage, playerId]);

  // ── Handle connection drops during an active match ────
  // Only treat a disconnect as a loss if we are still in the 'arena'
  // phase AND haven't already received a 'game_over' / 'opponent_disconnected'.
  // Without this guard, close_room()'s ws.close() can race with the
  // game_over message and falsely show the winner as the loser.
  useEffect(() => {
    if (
      status === WS_STATUS.DISCONNECTED &&
      phase  === 'arena' &&
      connectedInArena.current
    ) {
      connectedInArena.current = false;
      // Small delay to let any pending game_over message process first
      const timeout = setTimeout(() => {
        // Double-check we're still in arena (game_over may have moved us)
        setPhase((current) => {
          if (current === 'arena') {
            setIsVictory(false);
            setIsSubmitting(false);
            return 'gameover';
          }
          return current;  // already moved by game_over — don't override
        });
      }, 500);
      return () => clearTimeout(timeout);
    }
  }, [status, phase]);

  // ── Actions ───────────────────────────────────────────
  const handleFindMatch = useCallback(() => {
    if (phase === 'searching') {
      disconnect();
      setPhase('lobby');
      return;
    }
    connect(`${WS_BASE}/${playerId}`);
    setPhase('searching');
  }, [phase, playerId, connect, disconnect]);

  const handleSubmit = useCallback(
    (code, language = 'python') => {
      setIsSubmitting(true);
      setTestResults([]);
      setTestProgress(null);
      const sent = sendMessage({ type: 'submit_code', code, language });
      if (!sent) setIsSubmitting(false);
    },
    [sendMessage],
  );

  const handleRetry = useCallback(() => {
    connect(`${WS_BASE}/${playerId}`);
    setPhase('searching');
  }, [playerId, connect]);

  const handlePlayAgain = useCallback(() => {
    disconnect();
    clearQueue();
    setPhase('lobby');
    setQuestion(null);
    setIsVictory(false);
    setIsSubmitting(false);
    setTestResults([]);
    setTestProgress(null);
    setOpponentProgress(null);
    setFinalStats(null);
    setMatchPlayers(null);
  }, [disconnect, clearQueue]);

  // ── Render ────────────────────────────────────────────
  return (
    <>
      {/* Connection indicator — only show in lobby/searching so arena isn't cluttered */}
      {(phase === 'lobby' || phase === 'searching') && (
        <div className="fixed top-3 right-3 z-[60] flex items-center gap-2 rounded-full glass px-3 py-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              background:
                status === WS_STATUS.CONNECTED
                  ? 'var(--color-neon-green)'
                  : status === WS_STATUS.CONNECTING
                    ? 'var(--color-neon-yellow)'
                    : 'var(--color-text-muted)',
              boxShadow:
                status === WS_STATUS.CONNECTED
                  ? '0 0 6px var(--color-neon-green)'
                  : 'none',
            }}
          />
          <span className="font-mono text-[10px] text-text-muted uppercase tracking-wider">
            {status}
          </span>
        </div>
      )}

      {(phase === 'lobby' || phase === 'searching') && (
        <Lobby
          onFindMatch={handleFindMatch}
          onRetry={handleRetry}
          wsStatus={status}
          isSearching={phase === 'searching'}
        />
      )}

      {phase === 'splash' && (
        <MatchFoundSplash players={matchPlayers} playerId={playerId} />
      )}

      {phase === 'arena' && (
        <Arena
          question={question}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          testResults={testResults}
          testProgress={testProgress}
          opponentProgress={opponentProgress}
          startedAt={matchMeta?.startedAt}
          timeLimit={matchMeta?.timeLimit ?? 600}
        />
      )}

      {phase === 'gameover' && (
        <GameOver
          isVictory={isVictory}
          onPlayAgain={handlePlayAgain}
          finalStats={finalStats}
        />
      )}
    </>
  );
}

export default App;
