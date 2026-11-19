import { Link } from 'react-router-dom'
import { useAuth } from '../../entities/user'
import { useState } from 'react'
import { Button, Collapse } from '@mui/material'
import { BookCard } from '../../entities/book'
import { useLibrary } from '../../entities/library'
import { getBookStatus } from '../../entities/reservation'
import { AddBookForm } from '../../features/add-book'
import { BookFilters, useBookFilters } from '../../features/filter-books'
import { AsyncBoundary, EmptyState } from '../../shared'

function CatalogPage() {
  const { user } = useAuth()
  const { status, errorMessage, reload, books, locations, reservations, addBook } = useLibrary()
  const [formOpen, setFormOpen] = useState(false)
  const filters = useBookFilters(books, reservations)

  return (
    <section aria-labelledby="catalog-title">
      <div className="section-heading">
        <h1 id="catalog-title">Каталог книг</h1>
        {status === 'ready' && (
          <div className="section-actions">
            <span className="muted" aria-live="polite">Показано: {filters.visibleBooks.length} из {books.length}</span>
            {user ? <Button variant={formOpen ? 'outlined' : 'contained'} aria-expanded={formOpen} aria-controls="add-book-panel" onClick={() => setFormOpen((open) => !open)}>
              {formOpen ? 'Скрыть форму' : 'Предложить книгу'}
            </Button> : <Button component={Link} to="/login">Войти, чтобы добавить книгу</Button>}
          </div>
        )}
      </div>
      <AsyncBoundary status={status} errorMessage={errorMessage} onRetry={reload}>
        <Collapse in={formOpen && Boolean(user)} unmountOnExit>
          <div id="add-book-panel" className="form-wrapper">
            <AddBookForm
              locations={locations}
              onCancel={() => setFormOpen(false)}
              onSubmit={async (book) => { await addBook(book); setFormOpen(false) }}
            />
          </div>
        </Collapse>
        <BookFilters query={filters.query} genre={filters.genre} genres={filters.genres} onlyAvailable={filters.onlyAvailable} onChange={filters.update} />
        {filters.visibleBooks.length ? (
          <div className="book-grid">
            {filters.visibleBooks.map((book) => <BookCard key={book.id} book={book} status={getBookStatus(book.id, reservations)} />)}
          </div>
        ) : books.length ? (
          <EmptyState title="Книги не найдены" description="Попробуйте другое название или измените фильтры.">
            <Button onClick={filters.reset} variant="outlined">Сбросить фильтры</Button>
          </EmptyState>
        ) : (
          <EmptyState title="В каталоге пока нет книг" description="Предложите первую книгу для обмена." />
        )}
      </AsyncBoundary>
    </section>
  )
}

export default CatalogPage
