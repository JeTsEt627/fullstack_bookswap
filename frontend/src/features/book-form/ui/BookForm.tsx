import { useId, useState } from 'react'
import { Alert, Button, MenuItem, TextField } from '@mui/material'
import { bookGenres } from '../../../entities/book'
import type { NewBook } from '../../../entities/book'
import type { PickupLocation } from '../../../entities/location'
import { useForm } from '../../../shared'
import { ApiError } from '../../../shared/api/client'
import { emptyBook, validateBook } from '../model/validation'
import type { BookValues } from '../model/validation'

interface BookFormProps {
  book?: NewBook
  locations: PickupLocation[]
  onSubmit: (book: NewBook) => Promise<void>
  onCancel: () => void
}

function BookForm({ book, locations, onSubmit, onCancel }: BookFormProps) {
  const titleId = useId()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Partial<BookValues>>({})
  const form = useForm(book ? {
    ...book, year: String(book.year), pages: String(book.pages), locationId: String(book.locationId),
  } : emptyBook, validateBook)
  const genres = book ? [...new Set([...bookGenres, book.genre])] : bookGenres

  const submit = form.handleSubmit(async (values) => {
    if (pending || locations.length === 0) return
    setPending(true)
    setError('')
    setFieldErrors({})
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
    } catch (err) {
      if (err instanceof ApiError && err.errors.length > 0) {
        const fields: Partial<BookValues> = {}
        const messages = []
        for (const { field, message } of err.errors) {
          const name = field === 'body.location_id' ? 'locationId' : field.replace(/^body\./, '')
          if (Object.hasOwn(emptyBook, name)) fields[name as keyof BookValues] = message
          else messages.push(message)
        }
        setFieldErrors(fields)
        setError(messages.join(' '))
      } else {
        setError(err instanceof Error ? err.message : 'Не удалось сохранить книгу.')
      }
    } finally {
      setPending(false)
    }
  })

  function field(name: keyof BookValues) {
    const props = form.textField(name)
    return {
      ...props,
      disabled: pending,
      error: props.error || Boolean(fieldErrors[name]),
      helperText: fieldErrors[name] ?? props.helperText,
      onChange: (event: Parameters<typeof props.onChange>[0]) => {
        props.onChange(event)
        setFieldErrors((previous) => ({ ...previous, [name]: undefined }))
      },
    }
  }

  return (
    <form className="book-form panel" onSubmit={submit} noValidate aria-labelledby={titleId} aria-busy={pending}>
      <h2 id={titleId}>{book ? 'Редактирование книги' : 'Предложить книгу для обмена'}</h2>
      {locations.length === 0 && <Alert severity="info">Добавить книгу можно, когда появится пункт выдачи.</Alert>}
      <div className="form-grid">
        <TextField label="Название" required autoComplete="off" {...field('title')} />
        <TextField label="Автор" required autoComplete="off" {...field('author')} />
        <TextField select label="Жанр" required {...field('genre')}>
          {genres.map((genre) => <MenuItem key={genre} value={genre}>{genre}</MenuItem>)}
        </TextField>
        <TextField select label="Пункт выдачи" required {...field('locationId')}>
          {locations.map((location) => <MenuItem key={location.id} value={String(location.id)}>{location.name}</MenuItem>)}
        </TextField>
        <TextField label="Год издания" required slotProps={{ htmlInput: { inputMode: 'numeric' } }} {...field('year')} />
        <TextField label="Количество страниц" required slotProps={{ htmlInput: { inputMode: 'numeric' } }} {...field('pages')} />
        <TextField className="form-wide" label="Описание" multiline minRows={3} {...field('description')} />
      </div>
      <div className="form-actions">
        {error && <Alert severity="error">{error}</Alert>}
        <Button disabled={pending || locations.length === 0} type="submit" variant="contained">
          {pending ? 'Сохраняем…' : book ? 'Сохранить изменения' : 'Добавить в каталог'}
        </Button>
        <Button disabled={pending} type="button" onClick={onCancel}>Отмена</Button>
      </div>
    </form>
  )
}

export default BookForm
