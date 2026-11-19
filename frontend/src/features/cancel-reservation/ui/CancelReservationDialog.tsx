import { useState } from 'react'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'

interface CancelReservationDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
}

function CancelReservationDialog({ open, onClose, onConfirm }: CancelReservationDialogProps) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function confirm() {
    setPending(true); setError('')
    try { await onConfirm() } catch (err) { setError(err instanceof Error ? err.message : 'Не удалось отменить бронь.') }
    finally { setPending(false) }
  }
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="cancel-title" aria-describedby="cancel-description">
      <DialogTitle id="cancel-title">Отменить бронирование?</DialogTitle>
      <DialogContent>{error && <Alert severity="error">{error}</Alert>}<DialogContentText id="cancel-description">Книга снова станет доступна другим читателям.</DialogContentText></DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Оставить бронь</Button>
        <Button color="error" disabled={pending} onClick={confirm}>Отменить бронь</Button>
      </DialogActions>
    </Dialog>
  )
}

export default CancelReservationDialog
