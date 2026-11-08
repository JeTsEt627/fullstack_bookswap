// Проверка целого числа из текстового поля формы.
export function validateInteger(value: string, label: string, min: number, max: number): string | undefined {
  const text = value.trim()
  if (!text) return `${label}: укажите значение`
  if (!/^\d+$/.test(text)) return `${label}: введите целое число`
  const number = Number(text)
  if (number < min || number > max) return `${label}: от ${min} до ${max}`
}

export function validateText(value: string, label: string, min: number, max: number): string | undefined {
  const length = value.trim().length
  if (!length) return `${label}: заполните поле`
  if (length < min) return `${label}: не короче ${min} символов`
  if (length > max) return `${label}: не длиннее ${max} символов`
}
