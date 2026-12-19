import { create } from 'zustand'
import { useEffect } from 'react'
import { Btn } from './ui'
import { tNow } from '../i18n'

interface ConfirmOpts {
  title: string
  message?: string
  okText?: string
  cancelText?: string
  danger?: boolean
}

interface DialogState {
  current: (ConfirmOpts & { resolve: (v: boolean) => void }) | null
  toastMsg: { text: string; id: number } | null
}

const useDialog = create<DialogState>(() => ({ current: null, toastMsg: null }))

/** 확인창. await confirmDialog({...}) → true/false */
export function confirmDialog(opts: ConfirmOpts): Promise<boolean> {
  return new Promise((resolve) => {
    const prev = useDialog.getState().current
    prev?.resolve(false)
    useDialog.setState({ current: { ...opts, resolve } })
  })
}

let toastTimer = 0
export function toast(text: string) {
  useDialog.setState({ toastMsg: { text, id: Date.now() } })
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => useDialog.setState({ toastMsg: null }), 2600)
}

export function DialogHost() {
  const current = useDialog((s) => s.current)
  const toastMsg = useDialog((s) => s.toastMsg)
  const close = (v: boolean) => {
    current?.resolve(v)
    useDialog.setState({ current: null })
  }
  useEffect(() => {
    if (!current) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  return (
    <>
      {current && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onClick={() => close(false)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="dlg-title"
            className="w-full max-w-lg animate-pop rounded-3xl border-2 border-line bg-surface p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="dlg-title" className="text-2xl font-black">
              {current.title}
            </h2>
            {current.message && <p className="mt-3 whitespace-pre-line text-lg text-muted">{current.message}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <Btn variant="secondary" onClick={() => close(false)}>
                {current.cancelText ?? tNow('cancel')}
              </Btn>
              <Btn variant={current.danger ? 'bad' : 'primary'} onClick={() => close(true)} autoFocus>
                {current.okText ?? tNow('ok')}
              </Btn>
            </div>
          </div>
        </div>
      )}
      {toastMsg && (
        <div
          key={toastMsg.id}
          role="status"
          className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+24px)] z-[110] flex justify-center px-4"
        >
          <div className="animate-fade-up rounded-2xl border-2 border-neon-cyan/60 bg-surface-2 px-5 py-3 text-lg font-bold shadow-xl">
            {toastMsg.text}
          </div>
        </div>
      )}
    </>
  )
}
