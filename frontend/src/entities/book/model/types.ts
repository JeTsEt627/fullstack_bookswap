export interface Book {
  id: number
  title: string
  author: string
  genre: string
  year: number
  pages: number
  description: string
  locationId: number
}

export type NewBook = Omit<Book, 'id'>

export type BookStatus = 'available' | 'reserved' | 'borrowed'
