import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Book, NewBook } from '../../book'
import type { PickupLocation } from '../../location'
import type { Reservation } from '../../reservation'
import { useAuth } from '../../user'
import type { LoadStatus } from '../../../shared'
import { api } from '../../../shared/api/client'
import { fetchLibrary } from '../api/libraryApi'
import { LibraryContext } from './context'
import type { ReserveOptions } from './context'

function LibraryProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [books, setBooks] = useState<Book[]>([])
  const [locations, setLocations] = useState<PickupLocation[]>([])
  const [reservations, setReservations] = useState<Reservation[]>([])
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
      setBooks(data.books); setLocations(data.locations); setReservations(data.reservations)
      setStatus('ready')
    }).catch((error: unknown) => {
      if (cancelled) return
      setErrorMessage(error instanceof Error ? error.message : 'Не удалось загрузить каталог.')
      setStatus('error')
    })
    return () => { cancelled = true }
  }, [attempt, identity, loading])

  async function mutate(path: string, data?: unknown) {
    await api(path, { method: 'POST', ...(data ? { body: JSON.stringify(data) } : {}) }, true)
    if (!mounted.current) return false
    reload()
    return true
  }
  async function addBook({ locationId, ...draft }: NewBook) {
    if (await mutate('/books', { ...draft, location_id: locationId })) setNotice(`Книга «${draft.title}» добавлена в каталог.`)
  }
  async function reserveBook(bookId: number, { days, comment }: ReserveOptions) {
    if (await mutate('/reservations', { book_id: bookId, days, comment })) setNotice('Книга забронирована.')
  }
  async function cancelReservation(id: string) {
    if (await mutate(`/reservations/${id}/cancel`)) setNotice('Бронирование отменено.')
  }
  return <LibraryContext.Provider value={{ status, errorMessage, books, locations, reservations, notice,
    reload, dismissNotice: () => setNotice(''), addBook, reserveBook, cancelReservation }}>{children}</LibraryContext.Provider>
}
export default LibraryProvider
