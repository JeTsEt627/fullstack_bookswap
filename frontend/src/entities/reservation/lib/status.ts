import type { BookStatus } from '../../book'
import type { BookAvailability } from '../model/types'

export function getBookStatus(bookId: number, availability: BookAvailability): BookStatus {
  return availability.get(bookId) ?? 'available'
}
