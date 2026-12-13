import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { NewBook } from '../../book'
import { useAuth } from '../../user'
import type { LoadStatus } from '../../../shared'
import { api } from '../../../shared/api/client'
import { fetchLibrary } from '../api/libraryApi'
import { LibraryContext } from './context'
import type { ReserveOptions } from './context'

const emptyLibrary: Awaited<ReturnType<typeof fetchLibrary>> = {
  books: [], locations: [], reservations: [], availability: new Map(), ownedBookIds: new Set(),
}

function LibraryProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [library, setLibrary] = useState(emptyLibrary)
  const [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0)
  const identity = user?.id
  const mounted = useRef(true)
  const reload = useCallback(() => { setStatus('loading'); setAttempt((value) => value + 1) }, [])

  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])

  useEffect(() => {
    let cancelled = false
    if (loading) return
    fetchLibrary(Boolean(identity)).then((data) => {
      if (cancelled) return
      setLibrary(data)
      setStatus('ready')
    }).catch((error: unknown) => {
      if (cancelled) return
      setErrorMessage(error instanceof Error ? error.message : 'Не удалось загрузить каталог.')
      setStatus('error')
    })
    return () => { cancelled = true }
  }, [attempt, identity, loading])

  async function mutate(path: string, method: string, message: string, data?: unknown) {
    await api(path, { method, body: data === undefined ? undefined : JSON.stringify(data) }, true)
    if (!mounted.current) return
    reload()
    setNotice(message)
  }

  function addBook({ locationId, ...draft }: NewBook) {
    return mutate('/books', 'POST', `Книга «${draft.title}» добавлена в каталог.`, { ...draft, location_id: locationId })
  }

  function editBook(id: number, { locationId, ...draft }: NewBook) {
    return mutate(`/books/${id}`, 'PUT', 'Изменения книги сохранены.', { ...draft, location_id: locationId })
  }

  function deleteBook(id: number) {
    return mutate(`/books/${id}`, 'DELETE', 'Книга удалена из каталога.')
  }

  function reserveBook(bookId: number, { days, comment }: ReserveOptions) {
    return mutate('/reservations', 'POST', 'Книга забронирована.', { book_id: bookId, days, comment })
  }

  function cancelReservation(id: string) {
    return mutate(`/reservations/${id}/cancel`, 'POST', 'Бронирование отменено.')
  }

  return <LibraryContext.Provider value={{ ...library, status, errorMessage, notice,
    reload, dismissNotice: () => setNotice(''), addBook, editBook, deleteBook, reserveBook, cancelReservation }}>{children}</LibraryContext.Provider>
}
export default LibraryProvider
