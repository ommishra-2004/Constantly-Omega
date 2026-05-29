export default function GameOver({ isVictory, onPlayAgain, finalStats }) {
  const color = isVictory ? 'var(--color-neon-green)' : 'var(--color-neon-red)';
  const rgbaMain = isVictory ? 'rgba(0,255,136,' : 'rgba(255,51,102,';
  const bgOrb2 = isVictory ? 'var(--color-neon-blue)' : 'var(--color-neon-purple)';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at center, ${rgbaMain}0.12) 0%, rgba(10,14,23,0.97) 70%)`,
        }}
      />
      <div className="bg-grid animate-grid-scroll pointer-events-none absolute inset-0 opacity-20" />

      {/* Orbs */}
      <div
        className="pointer-events-none absolute h-64 w-64 rounded-full opacity-20 blur-3xl animate-float"
        style={{ background: color, top: '15%', left: '20%' }}
      />
      <div
        className="pointer-events-none absolute h-48 w-48 rounded-full opacity-15 blur-3xl"
        style={{ background: bgOrb2, bottom: '20%', right: '15%', animation: 'float 5s ease-in-out infinite reverse' }}
      />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-6 px-6 text-center">
        <div className={`text-7xl ${isVictory ? 'animate-victory' : 'animate-defeat'}`}>
          {isVictory ? '🏆' : '💀'}
        </div>

        <h1
          className={`font-display text-6xl font-black tracking-wider sm:text-7xl md:text-8xl ${isVictory ? 'animate-victory' : 'animate-defeat'}`}
          style={{ color, textShadow: `0 0 40px ${rgbaMain}0.5), 0 0 80px ${rgbaMain}0.2)` }}
        >
          {isVictory ? 'VICTORY' : 'DEFEAT'}
        </h1>

        <p className="max-w-sm font-mono text-sm text-text-secondary">
          {isVictory
            ? 'You are the champion.'
            : 'Your opponent solved it first. Train harder.'}
        </p>

        {/* Final stats */}
        {finalStats && (
          <div className="flex items-center gap-6 rounded-lg border border-border bg-bg-card/60 px-6 py-3">
            <div className="text-center">
              <p className="font-display text-2xl font-bold" style={{ color }}>
                {finalStats.passed_count}
              </p>
              <p className="font-mono text-[10px] text-text-muted uppercase tracking-wider">
                Passed
              </p>
            </div>
            <div className="h-8 w-px bg-border" />
            <div className="text-center">
              <p className="font-display text-2xl font-bold text-text-secondary">
                {finalStats.total}
              </p>
              <p className="font-mono text-[10px] text-text-muted uppercase tracking-wider">
                Total
              </p>
            </div>
          </div>
        )}

        {/* Divider */}
        <div className="flex items-center gap-3">
          <span className="h-px w-12" style={{ background: color, opacity: 0.4 }} />
          <span className="h-2 w-2 rotate-45" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
          <span className="h-px w-12" style={{ background: color, opacity: 0.4 }} />
        </div>

        <button
          id="play-again-btn"
          className={`mt-2 ${isVictory ? 'btn-neon' : 'btn-neon-outline'}`}
          onClick={onPlayAgain}
        >
          Play Again
        </button>
      </div>
    </div>
  );
}
