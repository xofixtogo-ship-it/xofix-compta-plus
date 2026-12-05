import { useMemo } from 'react'

export default function Particles({ count = 40 }: { count?: number }) {
  const particles = useMemo(() => {
    return Array.from({ length: count }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      size: 2 + Math.random() * 3,
      duration: 12 + Math.random() * 20,
      delay: Math.random() * 15,
      opacity: 0.2 + Math.random() * 0.5,
    }))
  }, [count])

  return (
    <div className="particles-container">
      {particles.map((p) => (
        <span
          key={p.id}
          className="particle"
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            opacity: p.opacity,
            background: Math.random() > 0.7 
              ? 'rgba(245, 158, 11, 0.5)' 
              : 'rgba(34, 211, 238, 0.5)',
          }}
        />
      ))}
    </div>
  )
}
