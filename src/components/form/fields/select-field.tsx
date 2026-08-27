'use client'

import React from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { FormFieldWrapper } from '../field-wrapper'
import { cn } from '@/lib/utils'
import type { BaseFieldProps } from '../types'

export function SelectField({
  name,
  label,
  id,
  required,
  disabled,
  placeholder = 'Select an option...',
  emptyOptionLabel,
  helpText,
  error,
  className,
  inputClassName,
  labelClassName,
  helpTextClassName,
  errorClassName,
  colSpan,
  prefix,
  options = [],
  value,
  defaultValue,
  onChange,
  onBlur,
  register,
}: BaseFieldProps) {
  const fieldId = id || `field-${name}`
  const placeholderText = emptyOptionLabel || placeholder
  const registerProps = register ? register(name) : {}

  const isControlled = value !== undefined

  // Handle value change for both controlled and standard React events
  const handleValueChange = (newVal: string) => {
    if (onChange) {
      onChange({
        target: {
          name,
          value: newVal,
        },
      })
    }
  }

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
      <div className="relative flex items-center w-full">
        {prefix && (
          <div className="absolute left-3 flex items-center justify-center text-muted-foreground pointer-events-none z-10 text-sm">
            {prefix}
          </div>
        )}

        <Select
          name={name}
          disabled={disabled}
          value={isControlled ? String(value || '') : undefined}
          defaultValue={defaultValue !== undefined ? String(defaultValue) : undefined}
          onValueChange={handleValueChange}
        >
          <SelectTrigger
            id={fieldId}
            aria-invalid={Boolean(error)}
            className={cn(
              'h-10 text-sm rounded-lg bg-background w-full transition-all',
              prefix && 'pl-9',
              error && 'border-destructive ring-destructive/20 text-destructive',
              inputClassName,
            )}
            onBlur={onBlur}
          >
            <SelectValue placeholder={placeholderText} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem
                key={String(option.value)}
                value={String(option.value)}
                disabled={option.disabled}
              >
                <div className="flex items-center gap-2">
                  {option.icon}
                  <span>{option.label}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </FormFieldWrapper>
  )
}
