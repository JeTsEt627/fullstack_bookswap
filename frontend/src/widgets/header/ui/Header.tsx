import { useState } from 'react'
import { Alert, Button } from '@mui/material'
import { logout } from '../../../shared/api/client'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../../entities/user'

function Header() {
  const { user, loading } = useAuth()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function signOut() {
    setPending(true); setError('')
    try { await logout() } catch { setError('Не удалось завершить сессию на сервере. Повторите выход.') }
    finally { setPending(false) }
  }
  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="brand">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M12 5v16M12 5C9 3 5 3 2 4v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 1Z" /></svg>
          BookSwap.
        </div>
        <nav className="main-nav" aria-label="Основная навигация">
          <NavLink to="/" end>Каталог</NavLink>
          <NavLink to="/reservations">Мои бронирования</NavLink>
          <NavLink to="/locations">Места выдачи</NavLink>
          <NavLink to="/statistics">Статистика</NavLink>
        </nav>
        <div className="user-label">{user ? <><span>{user.name}</span><Button disabled={pending} onClick={signOut}>Выйти</Button></> : !loading && <NavLink to="/login">Войти</NavLink>}</div>
      </div>
      {error && <Alert severity="error">{error}</Alert>}
    </header>
  )
}

export default Header
