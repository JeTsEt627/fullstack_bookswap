import type { ReactNode } from 'react'
import { Alert, Button, CircularProgress } from '@mui/material'

export type LoadStatus = 'loading' | 'error' | 'ready'

interface AsyncBoundaryProps {
  status: LoadStatus
  errorMessage?: string
  onRetry: () => void
  children: ReactNode
}

// Общие состояния экранов с данными: загрузка, ошибка, затем содержимое.
function AsyncBoundary({ status, errorMessage, onRetry, children }: AsyncBoundaryProps) {
  if (status === 'loading') {
    return (
      <div className="state-block panel" role="status" aria-live="polite">
        <CircularProgress size={36} aria-hidden="true" />
        <p className="muted">Загружаем данные…</p>
      </div>
    )
  }
  if (status === 'error') {
    return (
      <div className="state-block panel fade-in">
        <Alert severity="error" role="alert">{errorMessage ?? 'Не удалось загрузить данные.'}</Alert>
        <Button variant="contained" onClick={onRetry}>Повторить попытку</Button>
      </div>
    )
  }
  return <>{children}</>
}

export default AsyncBoundary
