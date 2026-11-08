import type { BookStatus } from '../../book'
import type { Reservation } from '../model/types'

export function getBookStatus(bookId: number, reservations: Reservation[]): BookStatus {
  return reservations.find((reservation) => reservation.bookId === bookId)?.status ?? 'available'
}
