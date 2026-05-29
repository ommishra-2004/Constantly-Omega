import { WS_STATUS } from '../hooks/useWebSocket';

export default function Lobby({ onFindMatch, onRetry, wsStatus, isSearching }) {
  // Connection went wrong while we were trying to search
  const hasConnectionIssue =
    isSearching &&
    (wsStatus === WS_STATUS.ERROR || wsStatus === WS_STATUS.DISCONNECTED);

  // Actively connecting / connected (socket is alive)
  const isActivelyConnecting =
    isSearching &&
    (wsStatus === WS_STATUS.CONNECTING || wsStatus === WS_STATUS.CONNECTED);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden">
      {/* ── Animated grid background ─────────────────────── */}
      <div className="bg-grid animate-grid-scroll pointer-events-none absolute inset-0 opacity-40" />
      <div className="bg-radial-glow pointer-events-none absolute inset-0" />

      {/* ── Scan line overlay ────────────────────────────── */}
      <div className="scan-line pointer-events-none absolute inset-0" />

      {/* ── Main content ─────────────────────────────────── */}
      <div className="relative z-10 flex flex-col items-center gap-8 px-6 text-center">
        {/* Logo / Title */}
        <div className="animate-float">
          {/* Logo mark */}
          <div className="mb-4 flex justify-center">
            <img
              src="/Comega.png"
              alt="C Omega Logo"
              style={{
                width: '110px',
                height: '110px',
                objectFit: 'contain',
                filter: 'drop-shadow(0 0 18px rgba(0,255,136,0.55)) drop-shadow(0 0 36px rgba(0,255,136,0.2))',
              }}
            />
          </div>

          <div className="mb-2 flex items-center justify-center gap-3">
            <span className="inline-block h-3 w-3 rounded-full bg-neon-green shadow-[0_0_12px_var(--color-neon-green)]" />
            <span className="font-mono text-xs tracking-[0.3em] text-text-secondary uppercase">
              COMPETITIVE CODING
            </span>
            <span className="inline-block h-3 w-3 rounded-full bg-neon-blue shadow-[0_0_12px_var(--color-neon-blue)]" />
          </div>

          <h1 className="font-display text-6xl font-black tracking-wider text-text-primary sm:text-7xl md:text-8xl">
            C
            <span className="text-neon-green drop-shadow-[0_0_25px_rgba(0,255,136,0.5)]">
              {' '}OMEGA
            </span>
          </h1>

          <p
            className="mt-4 font-mono text-sm leading-relaxed text-text-secondary"
            style={{ maxWidth: '28rem', margin: '1rem auto 0', textAlign: 'center' }}
          >
            Enter the arena. Solve the challenge.
            <br />
            <span className="text-neon-blue">Prove your code is faster.</span>
          </p>
        </div>

        {/* ── CTA Area ───────────────────────────────────── */}

        {/* STATE: Idle — show Find Match */}
        {!isSearching && (
          <button
            id="find-match-btn"
            className="btn-neon animate-pulse-glow mt-4"
            onClick={onFindMatch}
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z"
              />
            </svg>
            Find Match
          </button>
        )}

        {/* STATE: Actively connecting / waiting for opponent */}
        {isActivelyConnecting && (
          <div className="mt-4 flex flex-col items-center gap-5">
            {/* Spinner */}
            <div className="relative h-16 w-16">
              <div className="animate-spin-slow absolute inset-0 rounded-full border-2 border-transparent border-t-neon-green border-r-neon-blue" />
              <div
                className="absolute inset-2 rounded-full border-2 border-transparent border-b-neon-purple border-l-neon-green"
                style={{ animation: 'spin-slow 2s linear infinite reverse' }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="h-2 w-2 rounded-full bg-neon-green shadow-[0_0_8px_var(--color-neon-green)]" />
              </div>
            </div>

            <div>
              <p className="font-display text-sm tracking-widest text-neon-green uppercase">
                Searching for opponent…
              </p>
              <p className="mt-1 font-mono text-xs text-text-muted">
                Matching you with a worthy rival
              </p>
            </div>

            <button
              id="cancel-search-btn"
              className="btn-neon-outline text-xs"
              onClick={onFindMatch}
            >
              Cancel
            </button>
          </div>
        )}

        {/* STATE: Connection failed while searching */}
        {hasConnectionIssue && (
          <div className="mt-4 flex flex-col items-center gap-5">
            {/* Error icon */}
            <div className="relative flex h-16 w-16 items-center justify-center">
              <div className="absolute inset-0 rounded-full border-2 border-neon-red/40" />
              <svg
                className="h-7 w-7 text-neon-red"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                />
              </svg>
            </div>

            <div>
              <p className="font-display text-sm tracking-widest text-neon-red uppercase">
                Connection Failed
              </p>
              <p className="mt-1 max-w-xs font-mono text-xs text-text-muted">
                Could not reach the server. Make sure the backend is running and the URL is correct.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                id="retry-btn"
                className="btn-neon text-xs"
                onClick={onRetry}
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 4v5h5M20 20v-5h-5M5.64 19.36A9 9 0 0021 12M3 12a9 9 0 005.64-8.36"
                  />
                </svg>
                Retry
              </button>
              <button
                id="cancel-search-btn-error"
                className="btn-neon-outline text-xs"
                onClick={onFindMatch}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Footer badge ─────────────────────────────────── */}
      <div className="absolute bottom-6 flex items-center gap-2 font-mono text-[10px] tracking-widest text-text-muted uppercase">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-neon-green shadow-[0_0_6px_var(--color-neon-green)]" />
        v1.0 — Powered by C Omega
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-neon-blue shadow-[0_0_6px_var(--color-neon-blue)]" />
      </div>
    </div>
  );
}
