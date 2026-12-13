import { useSearchParams } from 'react-router-dom'
import { matchesQuery } from '../../../entities/book'
import type { Book } from '../../../entities/book'
import { getBookStatus } from '../../../entities/reservation'
import type { BookAvailability } from '../../../entities/reservation'

// Фильтры хранятся в адресной строке: ссылку на результат поиска можно отправить.
export function useBookFilters(books: Book[], availability: BookAvailability) {
  const [params, setParams] = useSearchParams()
  const genres = [...new Set(books.map((book) => book.genre))]
  const query = params.get('q') ?? ''
  const genreParam = params.get('genre') ?? ''
  const genre = genres.includes(genreParam) ? genreParam : ''
  const onlyAvailable = params.get('available') === 'true'

  function update(key: string, value: string) {
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    }, { replace: true })
  }

  const visibleBooks = books.filter((book) =>
    matchesQuery(book, query)
    && (!genre || book.genre === genre)
    && (!onlyAvailable || getBookStatus(book.id, availability) === 'available'))

  return {
    query, genre, onlyAvailable, genres, visibleBooks,
    update,
    reset: () => setParams({}, { replace: true }),
  }
}
