'use client'

import React from 'react'
import { FormFieldWrapper } from '../field-wrapper'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { BaseFieldProps } from '../types'

export function TextareaField({
  name,
  label,
  id,
  required,
  disabled,
  readOnly,
  placeholder,
  helpText,
  error,
  className,
  inputClassName,
  labelClassName,
  helpTextClassName,
  errorClassName,
  colSpan,
  rows = 4,
  cols,
  minLength,
  maxLength,
  value,
  defaultValue,
  onChange,
  onBlur,
  onFocus,
  register,
}: BaseFieldProps) {
  const fieldId = id || `field-${name}`
  const registerProps = register ? register(name) : {}
  const currentLength = typeof value === 'string' ? value.length : 0

  return (
    <FormFieldWrapper
      id={fieldId}
      name={name}
      label={label}
      required={required}
      disabled={disabled}
      helpText={helpText}
      error={error}
      className={className}
      labelClassName={labelClassName}
      helpTextClassName={helpTextClassName}
      errorClassName={errorClassName}
      colSpan={colSpan}
    >
      <div className="relative w-full">
        <Textarea
          id={fieldId}
          name={name}
          rows={rows}
          cols={cols}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          placeholder={placeholder}
          minLength={minLength}
          maxLength={maxLength}
          value={value !== undefined ? value : undefined}
          defaultValue={defaultValue !== undefined ? defaultValue : undefined}
          onChange={onChange || registerProps.onChange}
          onBlur={onBlur || registerProps.onBlur}
          onFocus={onFocus}
          ref={registerProps.ref}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${fieldId}-error` : helpText ? `${fieldId}-help` : undefined
          }
          className={cn(
            'resize-y min-h-[90px] text-sm rounded-lg',
            error && 'border-red-400 focus-visible:ring-red-400/30 border-2 bg-red-50/10 text-red-900',
            inputClassName,
          )}
          {...registerProps}
        />

        {maxLength && (
          <div className="absolute right-2.5 bottom-2 text-[11px] text-gray-400 font-mono pointer-events-none bg-white/80 px-1 rounded">
            {currentLength}/{maxLength}
          </div>
        )}
      </div>
    </FormFieldWrapper>
  )
}
