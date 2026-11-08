import { FormControlLabel, MenuItem, Switch, TextField } from '@mui/material'

interface BookFiltersProps {
  query: string
  genre: string
  genres: string[]
  onlyAvailable: boolean
  onChange: (key: 'q' | 'genre' | 'available', value: string) => void
}

function BookFilters({ query, genre, genres, onlyAvailable, onChange }: BookFiltersProps) {
  return (
    <div className="filters panel">
      <TextField label="Название книги или автор" value={query} onChange={(event) => onChange('q', event.target.value)} size="small" className="search-field" />
      <TextField select label="Жанр" value={genre} onChange={(event) => onChange('genre', event.target.value)} size="small" className="genre-field">
        <MenuItem value="">Все жанры</MenuItem>
        {genres.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
      </TextField>
      <FormControlLabel control={<Switch checked={onlyAvailable} onChange={(_, checked) => onChange('available', checked ? 'true' : '')} />} label="Только доступные" />
    </div>
  )
}

export default BookFilters
