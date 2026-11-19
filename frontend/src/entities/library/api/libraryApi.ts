import type { Book } from '../../book'
import type { PickupLocation } from '../../location'
import type { Reservation } from '../../reservation'
import { api } from '../../../shared/api/client'
interface ApiBook extends Omit<Book, 'locationId'> { location_id: number }
interface ApiReservation {
  id: number; book_id: number; user_id: number; status: string
  reserved_at: string; due_at: string; comment: string
}
export async function fetchLibrary(signedIn: boolean) {
  const [books, locations, availability, mine] = await Promise.all([
    api<ApiBook[]>('/books'), api<PickupLocation[]>('/locations'),
    api<{ book_id: number; status: 'reserved' | 'borrowed' }[]>('/availability'),
    signedIn ? api<ApiReservation[]>('/reservations', {}, true) : Promise.resolve([]),
  ])
  const active = mine.filter((item) => item.status === 'reserved' || item.status === 'borrowed')
  const reservations: Reservation[] = active.map((item) => ({
    id: String(item.id), bookId: item.book_id, userId: item.user_id,
    status: item.status as Reservation['status'], reservedAt: item.reserved_at,
    dueAt: item.due_at, comment: item.comment,
  }))
  availability.filter((item) => !active.some((own) => own.book_id === item.book_id)).forEach((item) => {
    // Только публичная доступность; персональных данных других читателей нет.
    reservations.push({ id: `availability-${item.book_id}`, bookId: item.book_id,
      userId: 0, status: item.status, reservedAt: '', dueAt: '' })
  })
  return { books: books.map(({ location_id, ...book }) => ({ ...book, locationId: location_id })), locations, reservations }
}
