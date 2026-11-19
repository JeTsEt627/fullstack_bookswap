import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { refreshSession, subscribeAuth } from '../../../shared/api/client'
import type { User } from '../../../shared/api/client'
import { AuthContext } from './context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    const unsubscribe = subscribeAuth((value) => { setUser(value); setError('') })
    let active = true
    refreshSession().catch(() => { if (active) setError('Не удалось восстановить сессию. Проверьте подключение и войдите снова.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false; unsubscribe() }
  }, [])
  return <AuthContext.Provider value={{ user, loading, error }}>{children}</AuthContext.Provider>
}
