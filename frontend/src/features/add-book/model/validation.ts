import { validateInteger, validateText } from '../../../shared'
import type { FormErrors } from '../../../shared'

export interface AddBookValues {
  [field: string]: string
  title: string
  author: string
  genre: string
  year: string
  pages: string
  locationId: string
  description: string
}

export const emptyAddBook: AddBookValues = {
  title: '', author: '', genre: '', year: '', pages: '', locationId: '', description: '',
}

export const descriptionLimit = 600

export function validateAddBook(values: AddBookValues): FormErrors<AddBookValues> {
  const errors: FormErrors<AddBookValues> = {}
  const set = (field: keyof AddBookValues, message: string | undefined) => { if (message) errors[field] = message }
  set('title', validateText(values.title, 'Название', 2, 100))
  set('author', validateText(values.author, 'Автор', 2, 100))
  if (!values.genre) errors.genre = 'Выберите жанр'
  set('year', validateInteger(values.year, 'Год издания', 1000, new Date().getFullYear()))
  set('pages', validateInteger(values.pages, 'Количество страниц', 1, 5000))
  if (!values.locationId) errors.locationId = 'Выберите пункт выдачи'
  set('description', validateText(values.description, 'Описание', 20, descriptionLimit))
  return errors
}
