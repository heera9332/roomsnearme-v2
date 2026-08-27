'use client'

import React, { useState } from 'react'
import { Input } from '@/components/ui/input'
import { FormFieldWrapper } from '../field-wrapper'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { BaseFieldProps } from '../types'

export function TextField({
  name,
  label,
  id,
  type = 'text',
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
  prefix,
  suffix,
  autoComplete,
  autoFocus,
  min,
  max,
  step,
  minLength,
  maxLength,
  pattern,
  value,
  defaultValue,
  onChange,
  onBlur,
  onFocus,
  register,
}: BaseFieldProps) {
  const [showPassword, setShowPassword] = useState(false)
  const fieldId = id || `field-${name}`
  const isPassword = type === 'password'
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type

  const registerProps = register ? register(name) : {}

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

        <Input
          id={fieldId}
          name={name}
          type={inputType}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          min={min}
          max={max}
          step={step}
          minLength={minLength}
          maxLength={maxLength}
          pattern={pattern}
          value={value !== undefined ? value : undefined}
          defaultValue={defaultValue !== undefined ? defaultValue : undefined}
          onChange={onChange || registerProps.onChange}
          onBlur={onBlur || registerProps.onBlur}
          onFocus={onFocus}
          ref={registerProps.ref}
          aria-invalid={Boolean(error)}
          className={cn(
            'h-10 text-sm rounded-lg transition-all',
            prefix && 'pl-9',
            (suffix || isPassword) && 'pr-10',
            error && 'border-destructive focus-visible:ring-destructive/20 text-destructive',
            inputClassName,
          )}
          {...registerProps}
        />

        {isPassword ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 flex items-center justify-center text-muted-foreground hover:text-foreground p-1 rounded transition focus:outline-none"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        ) : suffix ? (
          <div className="absolute right-3 flex items-center justify-center text-muted-foreground pointer-events-none z-10 text-sm">
            {suffix}
          </div>
        ) : null}
      </div>
    </FormFieldWrapper>
  )
}
