import type { Book } from '../../book'
import type { PickupLocation } from '../../location'
import type { Reservation } from '../../reservation'
import { delay } from '../../../shared'
import { createDemoReservations, demoBooks, demoLocations } from './demo'

export interface LibraryData {
  books: Book[]
  locations: PickupLocation[]
  reservations: Reservation[]
}

// Заглушка серверного запроса до интеграции с API.
// При simulateError запрос завершается ошибкой, чтобы показать состояние ошибки.
export async function fetchLibrary(simulateError: boolean): Promise<LibraryData> {
  await delay(700)
  if (simulateError) throw new Error('Не удалось связаться с сервером. Проверьте соединение и повторите попытку.')
  return { books: demoBooks, locations: demoLocations, reservations: createDemoReservations() }
}
