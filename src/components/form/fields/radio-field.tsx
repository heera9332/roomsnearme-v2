'use client'

import React from 'react'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { FormFieldWrapper } from '../field-wrapper'
import { cn } from '@/lib/utils'
import type { BaseFieldProps } from '../types'

export function RadioField({
  name,
  label,
  id,
  required,
  disabled,
  helpText,
  error,
  className,
  inputClassName,
  labelClassName,
  helpTextClassName,
  errorClassName,
  colSpan,
  options = [],
  value,
  defaultValue,
  onChange,
  onBlur,
}: BaseFieldProps) {
  const fieldId = id || `field-${name}`
  const isControlled = value !== undefined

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
      <RadioGroup
        name={name}
        disabled={disabled}
        value={isControlled ? String(value || '') : undefined}
        defaultValue={defaultValue !== undefined ? String(defaultValue) : undefined}
        onValueChange={handleValueChange}
        onBlur={onBlur}
        className="grid gap-2.5 pt-1"
      >
        {options.map((option) => {
          const optionId = `${fieldId}-${String(option.value)}`
          const isChecked = String(value) === String(option.value)

          return (
            <div
              key={String(option.value)}
              className={cn(
                'flex items-start gap-3 p-3 rounded-lg border transition-all duration-150 cursor-pointer bg-card',
                isChecked
                  ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                  : 'border-border hover:border-foreground/30',
                disabled || option.disabled ? 'opacity-50 cursor-not-allowed bg-muted/40' : '',
              )}
              onClick={() => {
                if (disabled || option.disabled) return
                handleValueChange(String(option.value))
              }}
            >
              <RadioGroupItem
                id={optionId}
                value={String(option.value)}
                disabled={disabled || option.disabled}
                className={cn('mt-0.5', inputClassName)}
              />
              <div className="grid gap-1 leading-none select-none">
                <Label
                  htmlFor={optionId}
                  className="text-sm font-medium text-foreground cursor-pointer flex items-center gap-2"
                >
                  {option.icon}
                  <span>{option.label}</span>
                </Label>
                {option.description && (
                  <p className="text-xs text-muted-foreground">{option.description}</p>
                )}
              </div>
            </div>
          )
        })}
      </RadioGroup>
    </FormFieldWrapper>
  )
}
