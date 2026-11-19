import { useState } from 'react'
import type { FormEvent } from 'react'

export type FormValues = Record<string, string | boolean>
export type FormErrors<T> = Partial<Record<keyof T, string>>

// Ошибка поля показывается после ухода с поля или после попытки отправки.
export function useForm<T extends FormValues>(initial: T, validate: (values: T) => FormErrors<T>) {
  const [values, setValues] = useState(initial)
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const errors = validate(values)

  function errorOf(name: keyof T): string | undefined {
    return submitted || touched[name] ? errors[name] : undefined
  }

  function setValue<K extends keyof T>(name: K, value: T[K]) {
    setValues((previous) => ({ ...previous, [name]: value }))
  }

  function reset() {
    setValues(initial)
    setTouched({})
    setSubmitted(false)
  }

  // Свойства для TextField Material UI: значение, обработчики и текст ошибки.
  function textField(name: keyof T & string, hint?: string) {
    const error = errorOf(name)
    return {
      name,
      value: values[name] as string,
      onChange: (event: { target: { value: string } }) => setValue(name, event.target.value as T[typeof name]),
      onBlur: () => setTouched((previous) => ({ ...previous, [name]: true })),
      error: Boolean(error),
      helperText: error ?? hint,
    }
  }

  function handleSubmit(onValid: (values: T) => void | Promise<void>) {
    return (event: FormEvent) => {
      event.preventDefault()
      setSubmitted(true)
      if (Object.keys(errors).length === 0) onValid(values)
    }
  }

  return { values, setValue, errorOf, textField, handleSubmit, reset }
}
