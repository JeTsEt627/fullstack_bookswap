import { Button, Checkbox, FormControl, FormControlLabel, FormHelperText, MenuItem, TextField } from '@mui/material'
import { useForm } from '../../../shared'
import { commentLimit, initialReserve, loanPeriods, validateReserve } from '../model/validation'

interface ReserveBookFormProps {
  onSubmit: (options: { days: number; comment: string }) => void
}

function ReserveBookForm({ onSubmit }: ReserveBookFormProps) {
  const form = useForm(initialReserve, validateReserve)
  const agreeError = form.errorOf('agree')

  const submit = form.handleSubmit((values) => onSubmit({ days: Number(values.days), comment: String(values.comment) }))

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
      <Button type="submit" variant="contained" size="large">Забронировать книгу</Button>
    </form>
  )
}

export default ReserveBookForm
