import { useState } from 'react'
import { Button } from '@mui/material'
import { Link } from 'react-router-dom'
import { BookCover, StatusChip } from '../../entities/book'
import { useLibrary } from '../../entities/library'
import { useAuth } from '../../entities/user'
import { CancelReservationDialog } from '../../features/cancel-reservation'
import { AsyncBoundary, dateAfterDays, EmptyState, formatDate, PageHeading } from '../../shared'

function ReservationsPage() {
  const { status, errorMessage, reload } = useLibrary()

  return (
    <>
      <PageHeading eyebrow="ЛИЧНАЯ ПОЛКА" title="Мои бронирования" description="Здесь книги, которые ждут встречи с вами, и те, что вы уже читаете." />
      <AsyncBoundary status={status} errorMessage={errorMessage} onRetry={reload}>
        <ReservationList />
      </AsyncBoundary>
    </>
  )
}

function ReservationList() {
  const { user } = useAuth()
  const { books, locations, reservations, cancelReservation } = useLibrary()
  const [cancelId, setCancelId] = useState<string | null>(null)
  const mine = reservations.filter((item) => item.userId === user?.id)
  const readyCount = mine.filter((item) => item.status === 'reserved').length
  const today = dateAfterDays(0)

  return (
    <>
      <div className="reservation-summary"><span>Всего: <strong>{mine.length}</strong></span><span>Ждут выдачи: <strong>{readyCount}</strong></span><span>На руках: <strong>{mine.length - readyCount}</strong></span></div>
      <div className="reservation-list">
        {mine.map((reservation) => {
          const book = books.find((item) => item.id === reservation.bookId)
          const location = locations.find((item) => item.id === book?.locationId)
          if (!book) return null
          return (
            <article key={reservation.id} className="reservation-card panel fade-in">
              <Link to={`/books/${book.id}`} className="reservation-cover" aria-label={`О книге «${book.title}»`}><BookCover book={book} /></Link>
              <div className="reservation-info">
                <StatusChip status={reservation.status} />
                <h2><Link to={`/books/${book.id}`}>{book.title}</Link></h2>
                <p className="muted">{book.author}</p>
                {location && <Link className="location-link" to={`/locations#location-${location.id}`}>{location.name} →</Link>}
                {reservation.comment && <p className="reservation-comment">Комментарий: {reservation.comment}</p>}
              </div>
              <div className="reservation-dates"><span className="muted">Дата бронирования</span><time dateTime={reservation.reservedAt}>{formatDate(reservation.reservedAt)}</time><span className="muted">Вернуть до</span><time className={reservation.dueAt < today ? 'overdue' : 'due-date'} dateTime={reservation.dueAt}>{formatDate(reservation.dueAt)}</time>{reservation.dueAt < today && <span className="overdue">Срок возврата истёк</span>}</div>
              <div className="reservation-action">{reservation.status === 'reserved' ? <Button variant="outlined" onClick={() => setCancelId(reservation.id)}>Отменить бронь</Button> : <p className="helper-text">Верните книгу в пункт,<br />где вы её получили.</p>}</div>
            </article>
          )
        })}
      </div>
      {!mine.length && (
        <EmptyState title="Ваша полка пока пуста" description="Выберите книгу в каталоге — и она появится здесь.">
          <Button component={Link} to="/" variant="contained">Найти книгу</Button>
        </EmptyState>
      )}
      <aside className="reading-note"><span aria-hidden="true">↳</span><div><h3>Хорошая история не должна ждать</h3><p>Если планы изменились, отмените бронь, чтобы книгу смог забрать другой читатель.</p></div></aside>
      <CancelReservationDialog
        open={cancelId !== null}
        onClose={() => setCancelId(null)}
        onConfirm={async () => { if (cancelId) await cancelReservation(cancelId); setCancelId(null) }}
      />
    </>
  )
}

export default ReservationsPage
