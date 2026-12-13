import { useId, useState } from 'react'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'

interface ConfirmDialogProps {
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  onClose: () => void
  onConfirm: () => Promise<void>
}

function ConfirmDialog({ title, description, confirmLabel, cancelLabel = 'Отмена', onClose, onConfirm }: ConfirmDialogProps) {
  const titleId = useId()
  const descriptionId = useId()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function confirm() {
    setPending(true)
    setError('')
    try {
      await onConfirm()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить операцию.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open onClose={pending ? undefined : onClose} aria-labelledby={titleId} aria-describedby={descriptionId}>
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText id={descriptionId}>{description}</DialogContentText>
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button autoFocus disabled={pending} onClick={onClose}>{cancelLabel}</Button>
        <Button color="error" disabled={pending} onClick={confirm}>{pending ? 'Подождите…' : confirmLabel}</Button>
      </DialogActions>
    </Dialog>
  )
}

export default ConfirmDialog
