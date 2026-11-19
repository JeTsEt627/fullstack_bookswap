import { useState } from 'react'
import { Alert, Button, MenuItem, TextField } from '@mui/material'
import { bookGenres } from '../../../entities/book'
import type { NewBook } from '../../../entities/book'
import type { PickupLocation } from '../../../entities/location'
import { useForm } from '../../../shared'
import { descriptionLimit, emptyAddBook, validateAddBook } from '../model/validation'

interface AddBookFormProps {
  locations: PickupLocation[]
  onSubmit: (book: NewBook) => Promise<void>
  onCancel: () => void
}

function AddBookForm({ locations, onSubmit, onCancel }: AddBookFormProps) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const form = useForm(emptyAddBook, validateAddBook)

  const submit = form.handleSubmit(async (values) => {
    setPending(true); setError('')
    try {
    await onSubmit({
      title: values.title.trim(),
      author: values.author.trim(),
      genre: values.genre,
      year: Number(values.year),
      pages: Number(values.pages),
      locationId: Number(values.locationId),
      description: values.description.trim(),
    })
    form.reset()
    } catch (err) { setError(err instanceof Error ? err.message : 'Не удалось добавить книгу.') }
    finally { setPending(false) }
  })

  return (
    <form className="book-form panel" onSubmit={submit} noValidate aria-labelledby="add-book-title">
      <h2 id="add-book-title">Предложить книгу для обмена</h2>
      <div className="form-grid">
        <TextField label="Название" required autoComplete="off" {...form.textField('title')} />
        <TextField label="Автор" required autoComplete="off" {...form.textField('author')} />
        <TextField select label="Жанр" required {...form.textField('genre')}>
          {bookGenres.map((genre) => <MenuItem key={genre} value={genre}>{genre}</MenuItem>)}
        </TextField>
        <TextField select label="Пункт выдачи" required {...form.textField('locationId')}>
          {locations.map((location) => <MenuItem key={location.id} value={String(location.id)}>{location.name}</MenuItem>)}
        </TextField>
        <TextField label="Год издания" required slotProps={{ htmlInput: { inputMode: 'numeric' } }} {...form.textField('year')} />
        <TextField label="Количество страниц" required slotProps={{ htmlInput: { inputMode: 'numeric' } }} {...form.textField('pages')} />
        <TextField
          className="form-wide" label="Описание" required multiline minRows={3}
          {...form.textField('description', `${form.values.description.trim().length} из ${descriptionLimit} символов, минимум 20`)}
        />
      </div>
      <div className="form-actions">
        {error && <Alert severity="error">{error}</Alert>}
      <Button disabled={pending} type="submit" variant="contained">Добавить в каталог</Button>
        <Button type="button" onClick={onCancel}>Отмена</Button>
      </div>
    </form>
  )
}

export default AddBookForm
