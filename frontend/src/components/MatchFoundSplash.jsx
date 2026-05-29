/**
 * MatchFoundSplash.jsx
 * Full-screen cinematic overlay shown for ~2s when a match is found.
 * Auto-dismissed by App.jsx after 2000ms.
 */
export default function MatchFoundSplash({ players = [], playerId }) {
  const opponent = players.find((id) => id !== playerId) ?? 'Opponent';
  const shortOpponent = opponent.slice(0, 8).toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
      {/* Dark backdrop */}
      <div className="absolute inset-0 bg-bg-primary/95" />
      <div className="bg-grid animate-grid-scroll pointer-events-none absolute inset-0 opacity-30" />

      {/* Glowing orbs */}
      <div
        className="pointer-events-none absolute h-80 w-80 rounded-full opacity-25 blur-3xl animate-float"
        style={{ background: 'var(--color-neon-green)', top: '10%', left: '5%' }}
      />
      <div
        className="pointer-events-none absolute h-64 w-64 rounded-full opacity-20 blur-3xl"
        style={{
          background: 'var(--color-neon-red)',
          bottom: '10%',
          right: '5%',
          animation: 'float 4s ease-in-out infinite reverse',
        }}
      />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-6 px-6 text-center">
        {/* Icon */}
        <div className="text-6xl animate-victory">⚔️</div>

        {/* Headline */}
        <h1
          className="font-display text-5xl font-black tracking-[0.2em] sm:text-6xl animate-victory"
          style={{
            color: 'var(--color-neon-green)',
            textShadow: '0 0 40px rgba(0,255,136,0.6), 0 0 80px rgba(0,255,136,0.2)',
          }}
        >
          MATCH FOUND
        </h1>

        {/* VS card */}
        <div
          className="mt-2 flex items-center rounded-xl border border-border bg-bg-card/70 backdrop-blur-sm"
          style={{ gap: '2rem', padding: '20px 48px' }}
        >
          {/* You */}
          <div className="flex flex-col items-center" style={{ gap: '8px', minWidth: '100px' }}>
            <span
              className="font-display font-bold tracking-widest uppercase"
              style={{ color: 'var(--color-neon-green)', fontSize: '11px', letterSpacing: '0.18em' }}
            >
              You
            </span>
            <span
              className="font-mono font-bold text-text-primary"
              style={{ fontSize: '18px', letterSpacing: '0.08em' }}
            >
              {playerId.slice(0, 8).toUpperCase()}
            </span>
          </div>

          {/* VS */}
          <div className="flex flex-col items-center">
            <span
              className="font-display font-black animate-text-glitch"
              style={{ color: 'var(--color-neon-yellow)', fontSize: '32px' }}
            >
              VS
            </span>
          </div>

          {/* Opponent */}
          <div className="flex flex-col items-center" style={{ gap: '8px', minWidth: '100px' }}>
            <span
              className="font-display font-bold tracking-widest uppercase"
              style={{ color: 'var(--color-neon-red)', fontSize: '11px', letterSpacing: '0.18em' }}
            >
              Rival
            </span>
            <span
              className="font-mono font-bold text-text-primary"
              style={{ fontSize: '18px', letterSpacing: '0.08em' }}
            >
              {shortOpponent}
            </span>
          </div>
        </div>

        {/* Countdown hint */}
        <p className="font-mono text-xs tracking-widest text-text-muted uppercase">
          Entering arena…
        </p>

        {/* Animated bar */}
        <div className="h-1 w-48 overflow-hidden rounded-full bg-bg-card">
          <div
            className="h-full rounded-full"
            style={{
              background: 'linear-gradient(90deg, var(--color-neon-green), var(--color-neon-blue))',
              animation: 'match-fill 2s linear forwards',
            }}
          />
        </div>
      </div>

      {/* Inline keyframe for the progress bar */}
      <style>{`
        @keyframes match-fill {
          from { width: 0%; }
          to   { width: 100%; }
        }
      `}</style>
    </div>
  );
}
