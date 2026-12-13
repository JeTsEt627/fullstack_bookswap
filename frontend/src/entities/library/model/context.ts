import { createContext, useContext } from 'react'
import type { Book, NewBook } from '../../book'
import type { PickupLocation } from '../../location'
import type { BookAvailability, Reservation } from '../../reservation'
import type { LoadStatus } from '../../../shared'

export interface ReserveOptions {
  days: number
  comment: string
}

export interface LibraryContextValue {
  status: LoadStatus
  errorMessage: string
  books: Book[]
  locations: PickupLocation[]
  reservations: Reservation[]
  availability: BookAvailability
  ownedBookIds: ReadonlySet<number>
  notice: string
  reload: () => void
  dismissNotice: () => void
  addBook: (draft: NewBook) => Promise<void>
  editBook: (id: number, draft: NewBook) => Promise<void>
  deleteBook: (id: number) => Promise<void>
  reserveBook: (bookId: number, options: ReserveOptions) => Promise<void>
  cancelReservation: (id: string) => Promise<void>
}

export const LibraryContext = createContext<LibraryContextValue | null>(null)

export function useLibrary(): LibraryContextValue {
  const value = useContext(LibraryContext)
  if (!value) throw new Error('useLibrary нужно вызывать внутри LibraryProvider')
  return value
}
