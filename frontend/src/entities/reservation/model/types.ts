export interface Reservation {
  id: string
  bookId: number
  userId: number
  status: 'reserved' | 'borrowed'
  reservedAt: string
  dueAt: string
  comment?: string
}

export type BookAvailability = ReadonlyMap<number, Reservation['status']>
