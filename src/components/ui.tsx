import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { TEAM_INK, teamColor } from '../lib/teamStyle'
import type { Team } from '../types'

type Variant = 'primary' | 'secondary' | 'ghost' | 'good' | 'bad' | 'warn'
type Size = 'md' | 'lg' | 'xl'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-neon-pink text-[#1a0010] hover:brightness-110 shadow-[0_0_24px_rgba(255,77,157,0.45)]',
  secondary: 'bg-surface-2 text-ink border-2 border-line hover:border-neon-violet',
  ghost: 'bg-transparent text-ink hover:bg-surface-2',
  good: 'bg-good text-[#032218] hover:brightness-110 shadow-[0_0_24px_rgba(52,211,153,0.4)]',
  bad: 'bg-bad text-[#2a0505] hover:brightness-110',
  warn: 'bg-neon-amber text-[#271a00] hover:brightness-110',
}
const SIZE: Record<Size, string> = {
  md: 'min-h-12 px-5 text-lg rounded-2xl',
  lg: 'min-h-16 px-4 sm:px-7 text-xl sm:text-2xl rounded-3xl',
  xl: 'min-h-20 sm:min-h-24 px-4 sm:px-8 text-2xl sm:text-4xl rounded-[2rem]',
}

export function Btn({
  variant = 'primary',
  size = 'md',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex items-center justify-center gap-2 font-extrabold transition active:scale-95 disabled:opacity-40 disabled:active:scale-100 ${VARIANT[variant]} ${SIZE[size]} ${className}`}
    />
  )
}

/** 팀 색 + 기호 + 번호 배지 (색에만 의존하지 않도록) */
export function TeamBadge({ team, index, size = 36 }: { team: Pick<Team, 'color'>; index?: number; size?: number }) {
  const c = teamColor(team.color)
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-black leading-none"
      style={{ width: size, height: size, background: c.bg, color: TEAM_INK, fontSize: size * 0.42 }}
    >
      {c.symbol}
      {index !== undefined && <sub style={{ fontSize: size * 0.3, marginLeft: 1 }}>{index + 1}</sub>}
    </span>
  )
}

export function Page({ title, subtitle, children, actions }: { title?: ReactNode; subtitle?: ReactNode; children: ReactNode; actions?: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-10 pt-4 sm:px-6">
      {(title || actions) && (
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            {title && <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>}
            {subtitle && <p className="mt-1 text-lg text-muted">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </main>
  )
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-3xl border-2 border-line bg-surface p-5 ${className}`}>{children}</div>
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'error'; children: ReactNode }) {
  const cls =
    tone === 'error'
      ? 'border-bad/70 bg-bad/10 text-[#fecaca]'
      : tone === 'warn'
        ? 'border-neon-amber/70 bg-neon-amber/10 text-[#fde68a]'
        : 'border-neon-cyan/60 bg-neon-cyan/10 text-[#cffafe]'
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`rounded-2xl border-2 px-4 py-3 text-lg font-semibold ${cls}`}>
      {tone === 'error' ? '⚠️ ' : tone === 'warn' ? '💡 ' : 'ℹ️ '}
      {children}
    </p>
  )
}
