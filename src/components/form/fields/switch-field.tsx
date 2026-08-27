'use client'

import React from 'react'
import { Switch } from '@/components/ui/switch'
import { FormFieldWrapper } from '../field-wrapper'
import { cn } from '@/lib/utils'
import type { BaseFieldProps } from '../types'

export function SwitchField({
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
  checked,
  defaultChecked,
  onChange,
  onBlur,
  register,
}: BaseFieldProps) {
  const fieldId = id || `field-${name}`
  const registerProps = register ? register(name) : {}

  const isControlled = checked !== undefined

  const handleCheckedChange = (val: boolean) => {
    if (onChange) {
      onChange({
        target: {
          name,
          value: val,
          checked: val,
          type: 'checkbox',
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
      isCheckboxLayout={true}
    >
      <div className="flex items-center h-5">
        {isControlled ? (
          <Switch
            id={fieldId}
            name={name}
            disabled={disabled}
            checked={Boolean(checked)}
            onCheckedChange={handleCheckedChange}
            onBlur={onBlur}
            className={cn('mt-0.5', inputClassName)}
          />
        ) : (
          <Switch
            id={fieldId}
            name={name}
            disabled={disabled}
            defaultChecked={Boolean(defaultChecked)}
            onCheckedChange={(val) => {
              if (registerProps.onChange) {
                registerProps.onChange({
                  target: {
                    name,
                    value: val,
                    checked: val,
                  },
                })
              }
            }}
            onBlur={onBlur || registerProps.onBlur}
            ref={registerProps.ref}
            className={cn('mt-0.5', inputClassName)}
          />
        )}
      </div>
    </FormFieldWrapper>
  )
}
