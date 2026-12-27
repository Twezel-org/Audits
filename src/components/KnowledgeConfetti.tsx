import React, { useEffect, useState } from 'react';

interface KnowledgeConfettiProps {
  /** Incremented ONLY on knowledge milestones (quizzes, monthly challenge, lesson completion) — NEVER for cash. */
  trigger: number;
}

const COLORS = ['#22d3ee', '#34d399', '#818cf8', '#facc15', '#f472b6', '#38bdf8'];

export const KnowledgeConfetti: React.FC<KnowledgeConfettiProps> = ({ trigger }) => {
  const [burstKey, setBurstKey] = useState<number>(0);
  const [visible, setVisible] = useState<boolean>(false);

  useEffect(() => {
    if (trigger <= 0) return;
    setBurstKey(trigger);
    setVisible(true);
    const t = window.setTimeout(() => setVisible(false), 1500);
    return () => window.clearTimeout(t);
  }, [trigger]);

  if (!visible || burstKey <= 0) return null;

  const pieces = Array.from({ length: 24 }, (_, i) => {
    const leftPct = 18 + ((i * 3.1 + (burstKey % 5) * 1.4) % 64);
    const tx = ((i % 2 === 0 ? 1 : -1) * (20 + (i * 7) % 65));
    const delayMs = (i % 6) * 45;
    const bg = COLORS[i % COLORS.length];
    return { i, leftPct, tx, delayMs, bg };
  });

  return (
    <div
      key={burstKey}
      className="fixed inset-0 pointer-events-none z-[90] overflow-hidden"
      aria-hidden="true"
    >
      {pieces.map((p) => (
        <span
          key={p.i}
          className="knowledge-confetti-piece"
          style={
            {
              left: `${p.leftPct}%`,
              backgroundColor: p.bg,
              animationDelay: `${p.delayMs}ms`,
              '--tx': `${p.tx}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
