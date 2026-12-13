import { validateInteger, validateText } from '../../../shared'
import type { FormErrors } from '../../../shared'

export type BookValues = {
  title: string
  author: string
  genre: string
  year: string
  pages: string
  locationId: string
  description: string
}

export const emptyBook: BookValues = {
  title: '', author: '', genre: '', year: '', pages: '', locationId: '', description: '',
}

export function validateBook(values: BookValues): FormErrors<BookValues> {
  const errors: FormErrors<BookValues> = {}
  const set = (field: keyof BookValues, message: string | undefined) => {
    if (message) errors[field] = message
  }
  set('title', validateText(values.title, 'Название', 1, 255))
  set('author', validateText(values.author, 'Автор', 1, 255))
  if (!values.genre) errors.genre = 'Выберите жанр'
  set('year', validateInteger(values.year, 'Год издания', 1, 2147483647))
  set('pages', validateInteger(values.pages, 'Количество страниц', 1, 2147483647))
  if (!values.locationId) errors.locationId = 'Выберите пункт выдачи'
  return errors
}
