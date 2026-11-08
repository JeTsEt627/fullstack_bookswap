import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'

interface CancelReservationDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
}

function CancelReservationDialog({ open, onClose, onConfirm }: CancelReservationDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="cancel-title" aria-describedby="cancel-description">
      <DialogTitle id="cancel-title">Отменить бронирование?</DialogTitle>
      <DialogContent><DialogContentText id="cancel-description">Книга снова станет доступна другим читателям.</DialogContentText></DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Оставить бронь</Button>
        <Button color="error" onClick={onConfirm}>Отменить бронь</Button>
      </DialogActions>
    </Dialog>
  )
}

export default CancelReservationDialog
