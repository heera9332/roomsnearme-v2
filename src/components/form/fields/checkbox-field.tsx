'use client'

import React from 'react'
import { FormFieldWrapper } from '../field-wrapper'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import type { BaseFieldProps } from '../types'

export function CheckboxField({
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
          <Checkbox
            id={fieldId}
            name={name}
            disabled={disabled}
            checked={Boolean(checked)}
            onCheckedChange={(val) => {
              if (onChange) {
                onChange({
                  target: {
                    name,
                    value: Boolean(val),
                    checked: Boolean(val),
                    type: 'checkbox',
                  },
                })
              }
            }}
            onBlur={onBlur}
            aria-invalid={Boolean(error)}
            className={cn(
              'mt-0.5',
              error && 'border-red-500 data-[state=checked]:bg-red-500',
              inputClassName,
            )}
          />
        ) : (
          <input
            id={fieldId}
            type="checkbox"
            name={name}
            disabled={disabled}
            defaultChecked={defaultChecked}
            onChange={onChange || registerProps.onChange}
            onBlur={onBlur || registerProps.onBlur}
            ref={registerProps.ref}
            aria-invalid={Boolean(error)}
            className={cn(
              'h-4 w-4 rounded border-gray-300 text-[#003b95] focus:ring-[#003b95] cursor-pointer mt-0.5',
              error && 'border-red-500 focus:ring-red-500',
              inputClassName,
            )}
            {...registerProps}
          />
        )}
      </div>
    </FormFieldWrapper>
  )
}
