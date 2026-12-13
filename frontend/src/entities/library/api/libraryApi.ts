import type { Book } from '../../book'
import type { PickupLocation } from '../../location'
import type { Reservation } from '../../reservation'
import { api } from '../../../shared/api/client'
interface ApiBook extends Omit<Book, 'locationId'> { location_id: number }
interface ApiReservation {
  id: number; book_id: number; user_id: number; status: Reservation['status'] | 'returned' | 'cancelled'
  reserved_at: string; due_at: string; comment: string
}
export async function fetchLibrary(signedIn: boolean) {
  const [books, locations, availability, mine, ownedBookIds] = await Promise.all([
    api<ApiBook[]>('/books'),
    api<PickupLocation[]>('/locations'),
    api<{ book_id: number; status: Reservation['status'] }[]>('/availability'),
    signedIn ? api<ApiReservation[]>('/reservations', {}, true) : [],
    signedIn ? api<number[]>('/books/mine', {}, true) : [],
  ])
  const reservations = mine.flatMap((item): Reservation[] => (
    item.status === 'returned' || item.status === 'cancelled' ? [] : [{
      id: String(item.id), bookId: item.book_id, userId: item.user_id,
      status: item.status, reservedAt: item.reserved_at,
      dueAt: item.due_at, comment: item.comment,
    }]
  ))
  return {
    books: books.map(({ location_id, ...book }) => ({ ...book, locationId: location_id })),
    locations,
    reservations,
    availability: new Map(availability.map(({ book_id, status }) => [book_id, status])),
    ownedBookIds: new Set(ownedBookIds),
  }
}
