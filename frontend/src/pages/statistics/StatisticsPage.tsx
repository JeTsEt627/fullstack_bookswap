import { useLibrary } from '../../entities/library'
import { getBookStatus } from '../../entities/reservation'
import { AsyncBoundary, EmptyState } from '../../shared'

function StatisticsPage() {
  const { status, errorMessage, reload, books, availability } = useLibrary()
  const statuses = books.map((book) => getBookStatus(book.id, availability))
  const available = statuses.filter((status) => status === 'available').length
  const reserved = statuses.filter((status) => status === 'reserved').length
  const borrowed = statuses.filter((status) => status === 'borrowed').length
  const genres = [...new Set(books.map((book) => book.genre))]
  const bookStats = [
    { label: 'Всего книг', count: books.length },
    { label: 'Доступно', count: available },
    { label: 'Ждут выдачи', count: reserved },
    { label: 'На руках', count: borrowed },
    { label: 'Активных бронирований', count: reserved + borrowed },
  ]

  return (
    <>
      <div className="page-heading">
        <h1>Статистика по книгам</h1>
      </div>
      <AsyncBoundary status={status} errorMessage={errorMessage} onRetry={reload}>
        {books.length ? (
          <div className="statistics-details">
            <section className="panel statistics-panel fade-in">
              <h2>Книги</h2>
              <dl className="statistics-list">
                {bookStats.map((stat) => (
                  <div key={stat.label}>
                    <dt>{stat.label}</dt>
                    <dd>{stat.count}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="panel statistics-panel fade-in">
              <h2>Жанры</h2>
              <dl className="statistics-list">
                {genres.map((genre) => (
                  <div key={genre}>
                    <dt>{genre}</dt>
                    <dd>{books.filter((book) => book.genre === genre).length}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        ) : (
          <EmptyState title="Данных для статистики пока нет" description="Статистика появится после добавления книг." />
        )}
      </AsyncBoundary>
    </>
  )
}

export default StatisticsPage
