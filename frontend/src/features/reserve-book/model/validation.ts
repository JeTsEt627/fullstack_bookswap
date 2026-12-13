import type { FormErrors } from '../../../shared'

export interface ReserveValues {
  [field: string]: string | boolean
  days: string
  comment: string
  agree: boolean
}

export const loanPeriods = [7, 14, 21, 30]
export const commentLimit = 500

export const initialReserve: ReserveValues = { days: '14', comment: '', agree: false }

export function validateReserve(values: ReserveValues): FormErrors<ReserveValues> {
  const errors: FormErrors<ReserveValues> = {}
  if (!loanPeriods.includes(Number(values.days))) errors.days = 'Выберите срок чтения'
  if (String(values.comment).trim().length > commentLimit) errors.comment = `Комментарий не длиннее ${commentLimit} символов`
  if (!values.agree) errors.agree = 'Подтвердите, что вернёте книгу в срок'
  return errors
}
