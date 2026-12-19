import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../store/session'
import { useHistory } from '../store/history'
import { Btn, Notice, Page } from '../components/ui'
import { MAX_MEMBERS, MIN_MEMBERS, normalizeName } from '../lib/teams'
import { useT } from '../i18n'

export default function Members() {
  const nav = useNavigate()
  const members = useSession((s) => s.members)
  const setMembers = useSession((s) => s.setMembers)
  const lastMembers = useHistory((s) => s.lastMembers)
  const { t } = useT()
  const [name, setName] = useState('')
  const [warn, setWarn] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const add = () => {
    const n = normalizeName(name)
    if (!n) return
    if (members.length >= MAX_MEMBERS) {
      setWarn(t('maxMembers', { max: MAX_MEMBERS }))
      return
    }
    if (members.includes(n)) {
      setWarn(t('dupMember', { name: n }))
      return
    }
    setMembers([...members, n])
    setName('')
    setWarn(null)
    inputRef.current?.focus()
  }

  const remove = (n: string) => {
    setMembers(members.filter((m) => m !== n))
    setWarn(null)
  }

  const loadLast = () => {
    const merged = [...members]
    for (const m of lastMembers) if (!merged.includes(m) && merged.length < MAX_MEMBERS) merged.push(m)
    setMembers(merged)
  }

  const canNext = members.length >= MIN_MEMBERS

  return (
    <Page title={t('membersTitle')} subtitle={t('membersSub', { min: MIN_MEMBERS, max: MAX_MEMBERS })}>
      <form
        className="flex gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input
          ref={inputRef}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setWarn(null)
          }}
          maxLength={12}
          placeholder={t('namePlaceholder')}
          aria-label={t('memberNameAria')}
          enterKeyHint="done"
          autoComplete="off"
          className="min-h-16 min-w-0 flex-1 rounded-3xl border-2 border-line bg-surface px-5 text-2xl font-bold text-ink placeholder:text-muted/60 focus:border-neon-pink focus:outline-none"
        />
        <Btn type="submit" size="lg" disabled={!name.trim() || members.length >= MAX_MEMBERS}>
          {t('add')}
        </Btn>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="text-2xl font-black" aria-live="polite">
          {t('memberCount', { n: members.length })}
        </span>
        {lastMembers.length > 0 && (
          <Btn variant="secondary" onClick={loadLast}>
            {t('loadLastMembers', { n: lastMembers.length })}
          </Btn>
        )}
        {members.length > 0 && (
          <Btn variant="ghost" onClick={() => setMembers([])}>
            {t('clearAll')}
          </Btn>
        )}
      </div>

      {warn && (
        <div className="mt-4">
          <Notice tone="warn">{warn}</Notice>
        </div>
      )}

      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {members.map((m, i) => (
          <li key={m} className="flex animate-pop items-center gap-2 rounded-2xl border-2 border-line bg-surface py-1 pl-4 pr-1">
            <span className="text-sm text-muted tabular-nums">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate text-xl font-bold">{m}</span>
            <button
              type="button"
              onClick={() => remove(m)}
              aria-label={t('removeMember', { name: m })}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl text-muted hover:bg-surface-2 hover:text-bad active:scale-90"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      <div className="sticky bottom-0 mt-8 bg-gradient-to-t from-bg via-bg/95 to-transparent pb-[calc(env(safe-area-inset-bottom)+8px)] pt-4">
        <Btn size="xl" className="w-full" disabled={!canNext} onClick={() => nav('/teams')}>
          {canNext ? t('nextTeams') : t('needMore', { n: MIN_MEMBERS - members.length })}
        </Btn>
      </div>
    </Page>
  )
}
