// Имитация времени ответа сервера, пока frontend не подключён к API.
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
