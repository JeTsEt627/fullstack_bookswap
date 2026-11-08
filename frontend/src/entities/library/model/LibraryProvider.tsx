import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Book, NewBook } from '../../book'
import type { PickupLocation } from '../../location'
import type { Reservation } from '../../reservation'
import { currentUser } from '../../user'
import { dateAfterDays } from '../../../shared'
import type { LoadStatus } from '../../../shared'
import { fetchLibrary } from '../api/fakeApi'
import { LibraryContext } from './context'
import type { ReserveOptions } from './context'

// Общее состояние данных приложения. Изменения хранятся в памяти React
// и сбрасываются при обновлении страницы, пока нет интеграции с API.
function LibraryProvider({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [books, setBooks] = useState<Book[]>([])
  const [locations, setLocations] = useState<PickupLocation[]>([])
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0)
  // Адрес с ?demo=error показывает состояние ошибки; повтор убирает параметр.
  const [simulateError, setSimulateError] = useState(() => params.get('demo') === 'error')

  useEffect(() => {
    let cancelled = false
    fetchLibrary(simulateError).then(
      (data) => {
        if (cancelled) return
        setBooks(data.books)
        setLocations(data.locations)
        setReservations(data.reservations)
        setStatus('ready')
      },
      (error: Error) => {
        if (cancelled) return
        setErrorMessage(error.message)
        setStatus('error')
      },
    )
    return () => { cancelled = true }
  }, [attempt, simulateError])

  const reload = useCallback(() => {
    setStatus('loading')
    setSimulateError(false)
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      next.delete('demo')
      return next
    }, { replace: true })
    setAttempt((value) => value + 1)
  }, [setParams])

  function addBook(draft: NewBook) {
    setBooks((previous) => [{ ...draft, id: Math.max(0, ...previous.map((book) => book.id)) + 1 }, ...previous])
    setNotice(`Книга «${draft.title}» добавлена в каталог.`)
  }

  function reserveBook(bookId: number, { days, comment }: ReserveOptions) {
    if (!books.some((book) => book.id === bookId) || reservations.some((item) => item.bookId === bookId)) return
    setReservations((previous) => previous.some((item) => item.bookId === bookId) ? previous : [
      {
        id: crypto.randomUUID(), bookId, userId: currentUser.id, status: 'reserved',
        reservedAt: dateAfterDays(0), dueAt: dateAfterDays(days), comment: comment.trim() || undefined,
      },
      ...previous,
    ])
    setNotice('Книга забронирована. Она появилась в ваших бронированиях.')
  }

  function cancelReservation(id: string) {
    setReservations((previous) => previous.filter((item) => !(item.id === id && item.userId === currentUser.id && item.status === 'reserved')))
    setNotice('Бронирование отменено. Книга снова доступна для обмена.')
  }

  return (
    <LibraryContext.Provider value={{
      status, errorMessage, books, locations, reservations, notice, reload,
      dismissNotice: () => setNotice(''), addBook, reserveBook, cancelReservation,
    }}>
      {children}
    </LibraryContext.Provider>
  )
}

export default LibraryProvider
