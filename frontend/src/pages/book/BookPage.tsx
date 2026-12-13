import { useState } from 'react'
import { Alert, Button, Stack } from '@mui/material'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BookCover, StatusChip } from '../../entities/book'
import type { Book } from '../../entities/book'
import { useLibrary } from '../../entities/library'
import { getBookStatus } from '../../entities/reservation'
import { useAuth } from '../../entities/user'
import { BookForm } from '../../features/book-form'
import { ReserveBookForm } from '../../features/reserve-book'
import { AsyncBoundary, ConfirmDialog } from '../../shared'
import { NotFoundPage } from '../not-found'

function BookPage() {
  const { status, errorMessage, reload } = useLibrary()

  return (
    <AsyncBoundary status={status} errorMessage={errorMessage} onRetry={reload}>
      <BookDetails />
    </AsyncBoundary>
  )
}

function BookDetails() {
  const { user } = useAuth()
  const { id } = useParams()
  const { books, locations, reservations, availability, ownedBookIds, reserveBook } = useLibrary()
  const book = books.find((item) => String(item.id) === id)
  if (!book) return <NotFoundPage book />

  const location = locations.find((item) => item.id === book.locationId)
  const status = getBookStatus(book.id, availability)
  const myReservation = reservations.find((item) => item.bookId === book.id)

  return (
    <>
      <Link className="back-link" to="/">← Вернуться в каталог</Link>
      <section className="book-detail panel fade-in">
        <div className="detail-cover"><BookCover book={book} /></div>
        <div className="detail-content">
          <div className="card-meta"><span className="eyebrow">{book.genre}</span><StatusChip status={status} /></div>
          <h1>{book.title}</h1>
          <p className="detail-author">{book.author}</p>
          <dl className="book-facts"><div><dt>Год первой публикации</dt><dd>{book.year}</dd></div><div><dt>Страниц в экземпляре</dt><dd>{book.pages}</dd></div></dl>
          {book.description && <><h2>О книге</h2><p className="description">{book.description}</p></>}
          {location && (
            <div className="pickup-summary"><span className="eyebrow">МЕСТО ВЫДАЧИ</span><h3>{location.name}</h3><p>{location.address} · {location.hours}</p><Link to={`/locations#location-${location.id}`}>Подробнее о пункте →</Link></div>
          )}
          {ownedBookIds.has(book.id) && <BookManagement key={`management-${book.id}`} book={book} />}
          {!user ? (<Button component={Link} to="/login" state={{ from: `/books/${book.id}` }} variant="contained">Войти для бронирования</Button>) : status === 'available' ? (
            <ReserveBookForm key={book.id} onSubmit={(options) => reserveBook(book.id, options)} />
          ) : myReservation ? (
            <div className="action-stack fade-in"><Alert severity="success">{status === 'reserved' ? 'Книга забронирована вами и ждёт выдачи.' : 'Эта книга сейчас у вас. Срок возврата указан в бронированиях.'}</Alert><Button component={Link} to="/reservations" variant="contained">Мои бронирования</Button></div>
          ) : (
            <Alert severity="info">Книгу уже читает другой участник. Пока можно выбрать другую в каталоге.</Alert>
          )}
        </div>
      </section>
    </>
  )
}

function BookManagement({ book }: { book: Book }) {
  const { locations, editBook, deleteBook } = useLibrary()
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)
  const navigate = useNavigate()

  return (
    <Stack spacing={2} sx={{ mb: 3 }}>
      {dialog !== 'edit' && (
        <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: 'wrap' }}>
          <Button variant="outlined" onClick={() => setDialog('edit')}>Редактировать</Button>
          <Button color="error" onClick={() => setDialog('delete')}>Удалить книгу</Button>
        </Stack>
      )}
      {dialog === 'edit' && (
        <BookForm
          book={book}
          locations={locations}
          onCancel={() => setDialog(null)}
          onSubmit={async (draft) => { await editBook(book.id, draft); setDialog(null) }}
        />
      )}
      {dialog === 'delete' && (
        <ConfirmDialog
          title="Удалить книгу из каталога?"
          description={`Книга «${book.title}» исчезнет из каталога и поиска.`}
          confirmLabel="Удалить книгу"
          onClose={() => setDialog(null)}
          onConfirm={async () => { await deleteBook(book.id); navigate('/', { replace: true }) }}
        />
      )}
    </Stack>
  )
}

export default BookPage
