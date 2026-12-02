import { useSyncExternalStore } from 'react'

// RealWorld のルーティング仕様どおり、JWT は localStorage に置く。
const KEY = 'jwtToken'
const listeners = new Set<() => void>()

export const getToken = () => localStorage.getItem(KEY)

export function setToken(token: string) {
  localStorage.setItem(KEY, token)
  listeners.forEach((listener) => listener())
}

export function clearToken() {
  localStorage.removeItem(KEY)
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // 別のタブでのログイン、ログアウトも反映する。
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export const useToken = () => useSyncExternalStore(subscribe, getToken)
