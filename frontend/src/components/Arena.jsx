import { useState, useRef, useMemo, useEffect } from 'react';
import Editor from '@monaco-editor/react';

const MATCH_DURATION = 600; // 10 minutes in seconds

const LANGUAGES = [
  { id: 'python',     label: 'Python 3',   monacoId: 'python',     fileName: 'solution.py'   },
  { id: 'javascript', label: 'JavaScript', monacoId: 'javascript', fileName: 'solution.js'   },
  { id: 'java',       label: 'Java',       monacoId: 'java',       fileName: 'Solution.java' },
  { id: 'cpp',        label: 'C++',        monacoId: 'cpp',        fileName: 'solution.cpp'  },
  { id: 'c',          label: 'C',          monacoId: 'c',          fileName: 'solution.c'    },
];

const STARTER_CODE = {
  python: `import sys
input = sys.stdin.readline

def solve():
    # Write your solution here
    pass

solve()
`,
  javascript: `const lines = require('fs').readFileSync('/dev/stdin', 'utf8').trim().split('\\n');
let idx = 0;

// Write your solution here

`,
  java: `import java.util.*;
import java.io.*;

public class Solution {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        
        // Write your solution here
    }
}
`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    
    // Write your solution here
    
    return 0;
}
`,
  c: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main() {
    // Write your solution here
    
    return 0;
}
`,
};

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function Arena({
  question,
  onSubmit,
  isSubmitting,
  testResults = [],
  testProgress,
  opponentProgress,
  startedAt,
  timeLimit = 600,
}) {
  const [language, setLanguage]       = useState('python');
  const [code, setCode]               = useState(STARTER_CODE.python);
  const [showResults, setShowResults] = useState(false);
  const timerRef                      = useRef(null);
  const editorRef                     = useRef(null);

  // ── Server-synced countdown timer ────────────────────
  // Compute initial timeLeft from server's started_at so both
  // clients always show the exact same countdown.
  const calcTimeLeft = () => {
    if (!startedAt) return timeLimit;
    const elapsed = Math.floor(Date.now() / 1000 - startedAt);
    return Math.max(0, timeLimit - elapsed);
  };
  const [timeLeft, setTimeLeft] = useState(calcTimeLeft);

  useEffect(() => {
    // Re-sync immediately in case the component mounted late
    setTimeLeft(calcTimeLeft());
    timerRef.current = setInterval(() => {
      const remaining = calcTimeLeft();
      setTimeLeft(remaining);
      if (remaining <= 0) clearInterval(timerRef.current);
    }, 1000);
    return () => clearInterval(timerRef.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startedAt, timeLimit]);

  const timerColor =
    timeLeft > 300 ? 'var(--color-neon-green)'   // > 5 min
    : timeLeft > 120 ? 'var(--color-neon-yellow)' // > 2 min
    : 'var(--color-neon-red)';                     // danger zone

  const langConfig = useMemo(
    () => LANGUAGES.find((l) => l.id === language) ?? LANGUAGES[0],
    [language],
  );

  // visible test cases from backend (10 random samples)
  const visibleTestCases = question?.visible_test_cases ?? [];
  // total tests the judge actually runs (may be > 10)
  const judgeTotal = testProgress?.total ?? question?.total_test_cases ?? visibleTestCases.length;
  const passedCount = testResults.filter((r) => r?.passed).length;

  function handleLanguageChange(e) {
    const newLang = e.target.value;
    setLanguage(newLang);
    setCode(STARTER_CODE[newLang] ?? '');
  }

  function handleEditorDidMount(editor) {
    editorRef.current = editor;
    editor.focus();
  }

  function handleSubmit() {
    if (isSubmitting) return;
    setShowResults(true);
    onSubmit(code, language);
  }

  function handleKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  }

  const difficultyColor = {
    easy:   'text-neon-green  border-neon-green/30  bg-neon-green/10',
    medium: 'text-neon-yellow border-neon-yellow/30 bg-neon-yellow/10',
    hard:   'text-neon-red    border-neon-red/30    bg-neon-red/10',
  };
  const diff = question?.difficulty?.toLowerCase() ?? 'medium';

  return (
    <div className="flex h-screen w-full flex-col lg:flex-row" onKeyDown={handleKeyDown}>

      {/* ══════════════════════════════════════════════
          LEFT PANEL — Question + Test Cases + Results
         ══════════════════════════════════════════════ */}
      <section
        id="question-panel"
        className="glass-strong flex w-full flex-col border-r border-border lg:w-[44%]"
        style={{ height: '100vh', overflow: 'hidden' }}
      >
        {/* ── Top header bar ── */}
        <header
          className="flex shrink-0 items-center justify-between border-b border-border px-6"
          style={{ minHeight: '56px', background: 'rgba(17,24,39,0.9)' }}
        >
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full bg-neon-green shadow-[0_0_10px_var(--color-neon-green)]" />
            <span className="font-display text-sm font-bold tracking-widest text-text-secondary uppercase">
              Challenge
            </span>
          </div>

          <div className="flex items-center gap-4" style={{ marginRight: '14px' }}>
            {/* Countdown timer */}
            <div className="flex items-center gap-2 rounded-lg border border-border bg-bg-card px-3 py-1.5">
              <span className="text-sm" style={{ color: timerColor }}>⏱</span>
              <span
                className="font-mono text-base font-bold tracking-widest tabular-nums"
                style={{ color: timerColor }}
              >
                {formatTime(timeLeft)}
              </span>
            </div>

            {/* Difficulty badge */}
            <span
              className={`rounded-full border font-display text-xs font-bold tracking-widest uppercase ${difficultyColor[diff] ?? difficultyColor.medium}`}
              style={{ padding: '6px 22px', letterSpacing: '0.12em' }}
            >
              {diff}
            </span>
          </div>
        </header>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

          {/* Question title */}
          <h2 className="font-display text-xl font-extrabold tracking-wide text-text-primary sm:text-2xl leading-snug">
            {question?.title ?? 'Untitled Problem'}
          </h2>

          {/* Question description — split by \n\n for paragraphs */}
          <div className="space-y-3 font-body text-sm leading-relaxed text-text-secondary">
            {(question?.description ?? '')
              .split('\n\n')
              .map((block, i) => (
                <p key={i} className="whitespace-pre-line">
                  {block.trim()}
                </p>
              ))}
          </div>

          {/* Sample Test Cases */}
          {visibleTestCases.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-xs font-bold tracking-widest text-text-muted uppercase">
                  Sample Test Cases
                </h3>
                <span className="font-mono text-[10px] text-text-muted bg-bg-card border border-border rounded px-2 py-0.5">
                  {visibleTestCases.length} shown · judge runs all
                </span>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {visibleTestCases.map((tc, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-border bg-bg-primary/70 p-3 font-mono text-xs leading-relaxed"
                  >
                    <p>
                      <span className="text-neon-blue font-bold">Input: </span>
                      <span className="text-text-primary whitespace-pre-wrap">{tc.input}</span>
                    </p>
                    <p className="mt-1">
                      <span className="text-neon-green font-bold">Expected: </span>
                      <span className="text-text-primary">{tc.expected_output}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Opponent progress bar */}
          {opponentProgress && (
            <div className="rounded-lg border border-border bg-bg-primary/40 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-display text-xs font-bold tracking-widest text-neon-red uppercase">
                  ⚔ Opponent
                </span>
                <span className="font-mono text-xs text-text-muted">
                  {opponentProgress.passed_count ?? 0}/{opponentProgress.total} passed
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-bg-card overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${((opponentProgress.passed_count ?? 0) / Math.max(opponentProgress.total, 1)) * 100}%`,
                    background: 'linear-gradient(90deg, var(--color-neon-red), var(--color-neon-purple))',
                    boxShadow: '0 0 10px rgba(255,51,102,0.4)',
                  }}
                />
              </div>
            </div>
          )}

          {/* Test Results Panel */}
          {showResults && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-xs font-bold tracking-widest text-text-muted uppercase">
                  Test Results
                </h3>
                <span className="font-mono text-xs">
                  <span className="text-neon-green font-bold">{passedCount}</span>
                  <span className="text-text-muted">/{judgeTotal}</span>
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-bg-card overflow-hidden mb-4">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${(passedCount / Math.max(judgeTotal, 1)) * 100}%`,
                    background:
                      passedCount === judgeTotal && judgeTotal > 0
                        ? 'linear-gradient(90deg, var(--color-neon-green), var(--color-neon-blue))'
                        : 'linear-gradient(90deg, var(--color-neon-yellow), var(--color-neon-green))',
                    boxShadow: '0 0 10px rgba(0,255,136,0.3)',
                  }}
                />
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {Array.from({ length: Math.min(10, Math.max(judgeTotal, testResults.length)) }).map((_, i) => {
                  const r = testResults[i];
                  return r ? (
                    <div
                      key={i}
                      className={`rounded-lg border p-3 font-mono text-xs transition-all duration-300 ${
                        r.passed ? 'border-neon-green/25 bg-neon-green/5' : 'border-neon-red/25 bg-neon-red/5'
                      }`}
                      style={{ animation: 'fadeSlideIn 0.3s ease-out forwards', animationDelay: `${i * 25}ms` }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-text-secondary">Test #{i + 1}</span>
                        <span className={r.passed ? 'text-neon-green font-bold' : 'text-neon-red font-bold'}>
                          {r.passed ? '✓ Passed' : '✗ Failed'}
                        </span>
                      </div>
                      {!r.passed && (
                        <div className="mt-2 space-y-1 text-text-muted">
                          <p><span className="text-neon-blue">Input:</span> {r.input}</p>
                          <p><span className="text-neon-green">Expected:</span> {r.expected_output}</p>
                          <p><span className="text-neon-red">Got:</span> {r.actual_output || '(empty)'}</p>
                          {r.stderr && <p className="text-neon-red/70 mt-1">Error: {r.stderr}</p>}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div key={i} className="rounded-lg border border-border bg-bg-card/50 p-3 animate-shimmer">
                      <span className="font-mono text-xs text-text-muted">Test #{i + 1} — Running…</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Spinner before first result */}
          {isSubmitting && testResults.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-6">
              <div className="relative h-10 w-10">
                <div className="animate-spin-slow absolute inset-0 rounded-full border-2 border-transparent border-t-neon-green border-r-neon-blue" />
              </div>
              <p className="font-display text-xs tracking-widest text-neon-green uppercase">
                Running test cases…
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ══════════════════════════════════════════════
          RIGHT PANEL — Code Editor
         ══════════════════════════════════════════════ */}
      <section id="editor-panel" className="flex w-full flex-col lg:w-[56%]" style={{ height: '100vh' }}>

        {/* ── Editor header ── */}
        <header
          className="flex shrink-0 items-center border-b border-border px-6"
          style={{
            minHeight: '56px',
            background: 'var(--color-bg-secondary)',
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'center',
          }}
        >
          {/* Left — traffic lights + filename */}
          <div className="flex items-center gap-3">
            <span className="flex gap-1.5">
              <span className="h-3 w-3 rounded-full bg-neon-red/70" />
              <span className="h-3 w-3 rounded-full bg-neon-yellow/70" />
              <span className="h-3 w-3 rounded-full bg-neon-green/70" />
            </span>
            <span className="font-mono text-sm text-text-muted">{langConfig.fileName}</span>
          </div>

          {/* Centre — language selector */}
          <div className="flex items-center justify-center">
            <label htmlFor="lang-select" className="sr-only">Language</label>
            <select
              id="lang-select"
              value={language}
              onChange={handleLanguageChange}
              disabled={isSubmitting}
              className="appearance-none rounded-full border border-border bg-bg-card font-display font-bold tracking-widest text-text-primary uppercase cursor-pointer transition-all disabled:opacity-50"
              style={{
                padding: '6px 36px 6px 18px',
                fontSize: '11px',
                letterSpacing: '0.12em',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2300ff88' stroke-width='2.5'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right 12px center',
                borderColor: 'rgba(0,255,136,0.35)',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(0,255,136,0.8)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(0,255,136,0.35)'}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.id} value={lang.id}>{lang.label}</option>
              ))}
            </select>
          </div>

          {/* Right — empty spacer for balance */}
          <div />
        </header>

        {/* Monaco editor */}
        <div className="monaco-wrapper flex-1 bg-[#0d1117]" style={{ overflow: 'hidden' }}>
          <Editor
            height="100%"
            language={langConfig.monacoId}
            theme="vs-dark"
            value={code}
            onChange={(val) => setCode(val ?? '')}
            onMount={handleEditorDidMount}
            options={{
              fontSize: 14,
              fontFamily: "'JetBrains Mono', monospace",
              fontLigatures: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              padding: { top: 16, bottom: 16 },
              lineNumbers: 'on',
              renderLineHighlight: 'line',
              cursorBlinking: 'smooth',
              cursorSmoothCaretAnimation: 'on',
              smoothScrolling: true,
              bracketPairColorization: { enabled: true },
              autoClosingBrackets: 'always',
              tabSize: 4,
              wordWrap: 'on',
            }}
          />
        </div>

        {/* ── Submit bar ── */}
        <footer
          className="flex shrink-0 items-center justify-between border-t border-border px-6"
          style={{ minHeight: '56px', background: 'var(--color-bg-secondary)' }}
        >
          <p className="font-mono text-xs text-text-muted">
            <kbd className="rounded border border-border bg-bg-card px-2 py-0.5 text-text-secondary">Ctrl</kbd>
            {' '}+{' '}
            <kbd className="rounded border border-border bg-bg-card px-2 py-0.5 text-text-secondary">Enter</kbd>
            {' '}to submit
          </p>

          <button
            id="submit-code-btn"
            className="btn-neon text-xs"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Judging…
              </>
            ) : (
              <>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 3l14 9-14 9V3z" />
                </svg>
                Submit Code
              </>
            )}
          </button>
        </footer>
      </section>
    </div>
  );
}
