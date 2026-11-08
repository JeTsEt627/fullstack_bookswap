import type { Book } from '../model/types'

export function matchesQuery(book: Book, query: string): boolean {
  const text = `${book.title} ${book.author}`.toLocaleLowerCase('ru')
  return text.includes(query.trim().toLocaleLowerCase('ru'))
}
