import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../store/session'
import { useHistory } from '../store/history'
import { Btn, Notice, Page } from '../components/ui'
import { MAX_MEMBERS, MIN_MEMBERS, normalizeName } from '../lib/teams'

export default function Members() {
  const nav = useNavigate()
  const members = useSession((s) => s.members)
  const setMembers = useSession((s) => s.setMembers)
  const lastMembers = useHistory((s) => s.lastMembers)
  const [name, setName] = useState('')
  const [warn, setWarn] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const add = () => {
    const n = normalizeName(name)
    if (!n) return
    if (members.length >= MAX_MEMBERS) {
      setWarn(`최대 ${MAX_MEMBERS}명까지 추가할 수 있어요.`)
      return
    }
    if (members.includes(n)) {
      setWarn(`'${n}'은(는) 이미 있어요. 구분할 수 있게 다른 이름을 써 주세요. (예: ${n}2)`)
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
    <Page title="1. 멤버 입력" subtitle={`이름을 입력하고 추가하세요 (${MIN_MEMBERS}~${MAX_MEMBERS}명)`}>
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
          placeholder="이름 입력"
          aria-label="멤버 이름"
          enterKeyHint="done"
          autoComplete="off"
          className="min-h-16 min-w-0 flex-1 rounded-3xl border-2 border-line bg-surface px-5 text-2xl font-bold text-ink placeholder:text-muted/60 focus:border-neon-pink focus:outline-none"
        />
        <Btn type="submit" size="lg" disabled={!name.trim() || members.length >= MAX_MEMBERS}>
          추가
        </Btn>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="text-2xl font-black" aria-live="polite">
          👥 {members.length}명
        </span>
        {lastMembers.length > 0 && (
          <Btn variant="secondary" onClick={loadLast}>
            지난 멤버 불러오기 ({lastMembers.length})
          </Btn>
        )}
        {members.length > 0 && (
          <Btn variant="ghost" onClick={() => setMembers([])}>
            모두 지우기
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
              aria-label={`${m} 삭제`}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl text-muted hover:bg-surface-2 hover:text-bad active:scale-90"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      <div className="sticky bottom-0 mt-8 bg-gradient-to-t from-bg via-bg/95 to-transparent pb-[calc(env(safe-area-inset-bottom)+8px)] pt-4">
        <Btn size="xl" className="w-full" disabled={!canNext} onClick={() => nav('/teams')}>
          {canNext ? '다음: 팀 만들기 →' : `${MIN_MEMBERS - members.length}명 더 필요해요`}
        </Btn>
      </div>
    </Page>
  )
}
