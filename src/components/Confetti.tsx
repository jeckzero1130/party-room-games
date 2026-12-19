import { useMemo } from 'react'

const PIECES = ['🎉', '🎊', '✨', '⭐', '🏆', '💖', '🥳']

export function Confetti({ count = 50 }: { count?: number }) {
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 1.5,
        dur: 2.5 + Math.random() * 2.5,
        size: 20 + Math.random() * 26,
        drift: (Math.random() - 0.5) * 200,
        ch: PIECES[i % PIECES.length],
      })),
    [count],
  )
  return (
    <div aria-hidden>
      {items.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}vw`,
            fontSize: p.size,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            ['--drift' as string]: `${p.drift}px`,
          }}
        >
          {p.ch}
        </span>
      ))}
    </div>
  )
}
