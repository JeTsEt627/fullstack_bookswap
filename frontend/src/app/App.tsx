import { useEffect, useRef } from 'react'
import { Alert, Snackbar } from '@mui/material'
import { Route, Routes, useLocation } from 'react-router-dom'
import { LibraryProvider, useLibrary } from '../entities/library'
import { BookPage } from '../pages/book'
import { CatalogPage } from '../pages/catalog'
import { LocationsPage } from '../pages/locations'
import { NotFoundPage } from '../pages/not-found'
import { ReservationsPage } from '../pages/reservations'
import { StatisticsPage } from '../pages/statistics'
import { Header } from '../widgets/header'
import { AuthProvider, useAuth } from '../entities/user'
import AuthPage, { RequireAuth } from '../pages/auth/AuthPage'
import './styles/App.css'

function Layout() {
  const { status, notice, dismissNotice } = useLibrary()
  const { pathname, hash } = useLocation()
  const mainRef = useRef<HTMLElement>(null)

  // После смены адреса и после загрузки данных обновляем заголовок вкладки,
  // прокрутку и фокус, чтобы навигация была заметна и с клавиатуры.
  useEffect(() => {
    const heading = mainRef.current?.querySelector('h1')?.textContent
    document.title = heading ? `${heading} — BookSwap` : 'BookSwap'
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'center' })
    else window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname, hash, status])

  return (
    <>
      <a className="skip-link" href="#main-content">Перейти к содержимому</a>
      <Header />
      <main ref={mainRef} id="main-content" className="container main-content" tabIndex={-1}>
        <Routes>
          <Route path="/login" element={<AuthPage key="login" />} />
          <Route path="/register" element={<AuthPage register key="register" />} />
          <Route path="/" element={<CatalogPage />} />
          <Route path="/books/:id" element={<BookPage />} />
          <Route path="/reservations" element={<RequireAuth><ReservationsPage /></RequireAuth>} />
          <Route path="/locations" element={<LocationsPage />} />
          <Route path="/statistics" element={<StatisticsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="footer-brand">BookSwap.</span>
        </div>
      </footer>
      <Snackbar open={Boolean(notice)} autoHideDuration={4500} onClose={dismissNotice}><Alert severity="success" onClose={dismissNotice}>{notice}</Alert></Snackbar>
    </>
  )
}

function LibrarySession() {
  const { user, loading } = useAuth()
  return <LibraryProvider key={loading ? 'loading' : user?.id ?? 'guest'}><Layout /></LibraryProvider>
}
function App() {
  return <AuthProvider><LibrarySession /></AuthProvider>
}

export default App
