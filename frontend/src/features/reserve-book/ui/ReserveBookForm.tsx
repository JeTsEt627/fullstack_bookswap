import { useState } from 'react'
import { Alert, Button, Checkbox, FormControl, FormControlLabel, FormHelperText, MenuItem, TextField } from '@mui/material'
import { useForm } from '../../../shared'
import { commentLimit, initialReserve, loanPeriods, validateReserve } from '../model/validation'

interface ReserveBookFormProps {
  onSubmit: (options: { days: number; comment: string }) => Promise<void>
}

function ReserveBookForm({ onSubmit }: ReserveBookFormProps) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const form = useForm(initialReserve, validateReserve)
  const agreeError = form.errorOf('agree')

  const submit = form.handleSubmit(async (values) => {
    setPending(true); setError('')
    try { await onSubmit({ days: Number(values.days), comment: String(values.comment) }) }
    catch (err) { setError(err instanceof Error ? err.message : 'Не удалось забронировать книгу.') }
    finally { setPending(false) }
  })

  return (
    <form className="reserve-form" onSubmit={submit} noValidate aria-label="Бронирование книги">
      <TextField select label="Срок чтения" {...form.textField('days')}>
        {loanPeriods.map((days) => <MenuItem key={days} value={String(days)}>{days} дней</MenuItem>)}
      </TextField>
      <TextField
        label="Комментарий для пункта выдачи" multiline minRows={2}
        {...form.textField('comment', `Необязательно, ${String(form.values.comment).length} из ${commentLimit} символов`)}
      />
      <FormControl error={Boolean(agreeError)}>
        <FormControlLabel
          control={<Checkbox checked={Boolean(form.values.agree)} onChange={(_, checked) => form.setValue('agree', checked)} />}
          label="Верну книгу в пункт выдачи до указанного срока"
        />
        {agreeError && <FormHelperText role="alert">{agreeError}</FormHelperText>}
      </FormControl>
      {error && <Alert severity="error">{error}</Alert>}
      <Button disabled={pending} type="submit" variant="contained" size="large">Забронировать книгу</Button>
    </form>
  )
}

export default ReserveBookForm
