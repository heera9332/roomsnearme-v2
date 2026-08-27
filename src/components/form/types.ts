import React from 'react'
import { type UseFormReturn, type Control, type FieldValues, type Path } from 'react-hook-form'
import { z } from 'zod'

export type FieldType =
  | 'text'
  | 'email'
  | 'number'
  | 'password'
  | 'tel'
  | 'url'
  | 'date'
  | 'datetime-local'
  | 'time'
  | 'textarea'
  | 'select'
  | 'checkbox'
  | 'radio'
  | 'switch'
  | 'file'
  | 'hidden'

export interface SelectOption {
  label: string
  value: string | number
  disabled?: boolean
  description?: string
  icon?: React.ReactNode
}

export type ColSpan = 1 | 2 | 3 | 4 | 6 | 12 | 'full' | 'half' | 'third' | 'two-thirds'

export interface BaseFieldProps<TValue = any> {
  name: string
  label?: React.ReactNode
  id?: string
  type?: FieldType
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  placeholder?: string
  helpText?: React.ReactNode
  error?: string | React.ReactNode
  className?: string
  inputClassName?: string
  labelClassName?: string
  helpTextClassName?: string
  errorClassName?: string
  colSpan?: ColSpan
  prefix?: React.ReactNode
  suffix?: React.ReactNode
  autoComplete?: string
  autoFocus?: boolean

  // Controlled & Uncontrolled Values
  value?: TValue
  defaultValue?: TValue
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (e: any) => void
  onBlur?: (e: any) => void
  onFocus?: (e: any) => void

  // React Hook Form integration
  control?: Control<any, any> | any
  register?: any

  // Zod Validation schema for config-driven auto schema generation
  zodSchema?: z.ZodTypeAny

  // Number / Text constraints
  min?: number | string
  max?: number | string
  step?: number | string
  minLength?: number
  maxLength?: number
  pattern?: string

  // Textarea specific
  rows?: number
  cols?: number

  // Select / Radio specific
  options?: SelectOption[]
  emptyOptionLabel?: string

  // File specific
  accept?: string
  multiple?: boolean

  // Custom render override
  render?: (props: BaseFieldProps) => React.ReactNode
}

export type FieldConfig = BaseFieldProps

export interface ConfigFormProps<TValues extends FieldValues = Record<string, any>> {
  fields: FieldConfig[]
  schema?: z.ZodType<TValues>
  defaultValues?: Partial<TValues>
  onSubmit: (values: TValues, form: UseFormReturn<TValues>) => Promise<void> | void
  onError?: (errors: any) => void
  submitText?: string
  submitButton?: React.ReactNode
  resetButton?: boolean
  resetText?: string
  isLoading?: boolean
  className?: string
  gridClassName?: string
  disabled?: boolean
  children?: React.ReactNode | ((form: UseFormReturn<TValues>) => React.ReactNode)
}
