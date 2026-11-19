import { useState } from 'react'
import type { ReactNode, FormEvent } from 'react'
import { Alert, Button, CircularProgress, Stack, TextField } from '@mui/material'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../entities/user'
import { authenticate } from '../../shared/api/client'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <CircularProgress aria-label="Проверка входа" />
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  return children
}
export default function AuthPage({ register = false }: { register?: boolean }) {
  const { user, loading, error: sessionError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const from = location.state?.from
  const destination = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && !['/login', '/register'].includes(from) ? from : '/reservations'
  if (loading) return <CircularProgress aria-label="Проверка входа" />
  if (user) return <Navigate to={destination} replace />
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setPending(true); setError('')
    try {
      await authenticate(register ? 'register' : 'login', {
        email: String(fields.get('email')).trim(), password: String(fields.get('password')),
        ...(register ? { name: String(fields.get('name')).trim() } : {}),
      })
      navigate(destination, { replace: true })
    } catch (err) { setError(err instanceof Error ? err.message : 'Не удалось войти.') }
    finally { setPending(false) }
  }
  return <section className="panel" style={{ maxWidth: 480, margin: '24px auto', padding: 24 }}>
    <h1>{register ? 'Регистрация' : 'Вход'}</h1>
    <Stack component="form" spacing={2} onSubmit={submit}>
      {(error || sessionError) && <Alert severity="error">{error || sessionError}</Alert>}
      {register && <TextField name="name" label="Имя" required autoComplete="name" slotProps={{ htmlInput: { maxLength: 100 } }} />}
      <TextField name="email" label="Электронная почта" type="email" required autoComplete="email" />
      <TextField name="password" label="Пароль" type="password" required autoComplete={register ? 'new-password' : 'current-password'} helperText={register ? 'От 8 до 128 символов' : undefined} slotProps={{ htmlInput: { minLength: register ? 8 : 1, maxLength: 128 } }} />
      <Button type="submit" variant="contained" disabled={pending}>{pending ? 'Подождите…' : register ? 'Создать аккаунт' : 'Войти'}</Button>
      <Button component={Link} to={register ? '/login' : '/register'} state={{ from: destination }}>{register ? 'Уже есть аккаунт' : 'Зарегистрироваться'}</Button>
    </Stack>
  </section>
}
