import { useSyncExternalStore } from 'react'
import { commands } from './commands'
import { seed } from './data'
import type { Module, State } from './types'

/**
 * The only door between the screens and the data. Screens read with `useErp()` and change with `run()`.
 * When the backend is ready, `read` becomes a GET and `run` a POST through `src/api.ts`; the screens stay as they are.
 */
const KEY = 'alzzoni-erp-1'

function read(): State {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return JSON.parse(saved) as State
  } catch {
    // Unreadable or blocked storage: start from the sample data.
  }
  return seed()
}

let state = read()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())

// A tablet screen open in another tab sees the change at once.
window.addEventListener('storage', (event) => {
  if (event.key !== KEY) return
  state = read()
  emit()
})

export const useErp = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
  )

type Commands = typeof commands
export type CommandName = keyof Commands
export type Input<K extends CommandName> = Parameters<Commands[K]>[1]

export async function run<K extends CommandName>(name: K, input: Input<K>, by: string): Promise<ReturnType<Commands[K]>> {
  // Another tab may have saved since this one last read.
  const draft = structuredClone(localStorage.getItem(KEY) ? read() : state)
  const command = commands[name] as (s: State, i: Input<K>, by: string) => ReturnType<Commands[K]>
  const result = command(draft, input, by)
  localStorage.setItem(KEY, JSON.stringify(draft))
  state = draft
  emit()
  return result
}

export const allowed = (s: State, role: string, module: Module) => s.roles.find((r) => r.name === role)?.modules.includes(module) ?? false
