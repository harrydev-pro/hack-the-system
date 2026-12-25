import { create } from 'zustand'

export interface Toast {
  id: number
  text: string
  tone: 'info' | 'success' | 'warn' | 'achievement'
}

interface UiState {
  toasts: Toast[]
  pushToast: (text: string, tone?: Toast['tone']) => void
  dismissToast: (id: number) => void
}

let nextId = 1

export const useUi = create<UiState>((set, get) => ({
  toasts: [],
  pushToast: (text, tone = 'info') => {
    const id = nextId++
    set({ toasts: [...get().toasts.slice(-3), { id, text, tone }] })
    window.setTimeout(() => get().dismissToast(id), tone === 'achievement' ? 5000 : 3500)
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}))
