'use client'

import React from 'react'
import { cn } from '@/lib/utils'
import { Label } from '@/components/ui/label'
import { AlertCircle } from 'lucide-react'
import type { ColSpan } from './types'

export interface FieldWrapperProps {
  id?: string
  name: string
  label?: React.ReactNode
  required?: boolean
  disabled?: boolean
  helpText?: React.ReactNode
  error?: string | React.ReactNode
  className?: string
  labelClassName?: string
  helpTextClassName?: string
  errorClassName?: string
  colSpan?: ColSpan
  children: React.ReactNode
  isCheckboxLayout?: boolean
}

export function getColSpanClass(colSpan?: ColSpan): string {
  if (!colSpan) return 'col-span-12'
  if (typeof colSpan === 'number') {
    switch (colSpan) {
      case 1:
        return 'col-span-12 sm:col-span-1'
      case 2:
        return 'col-span-12 sm:col-span-2'
      case 3:
        return 'col-span-12 sm:col-span-3'
      case 4:
        return 'col-span-12 sm:col-span-4'
      case 6:
        return 'col-span-12 sm:col-span-6'
      case 12:
        return 'col-span-12'
      default:
        return 'col-span-12'
    }
  }
  switch (colSpan) {
    case 'full':
      return 'col-span-12'
    case 'half':
      return 'col-span-12 md:col-span-6'
    case 'third':
      return 'col-span-12 md:col-span-4'
    case 'two-thirds':
      return 'col-span-12 md:col-span-8'
    default:
      return 'col-span-12'
  }
}

export function FormFieldWrapper({
  id,
  name,
  label,
  required,
  disabled,
  helpText,
  error,
  className,
  labelClassName,
  helpTextClassName,
  errorClassName,
  colSpan,
  children,
  isCheckboxLayout = false,
}: FieldWrapperProps) {
  const fieldId = id || `field-${name}`
  const helpId = `${fieldId}-help`
  const errorId = `${fieldId}-error`

  if (isCheckboxLayout) {
    return (
      <div className={cn('flex flex-col gap-1.5', getColSpanClass(colSpan), className)}>
        <div className="flex items-start gap-2.5">
          {children}
          {label && (
            <div className="grid gap-1 leading-none">
              <Label
                htmlFor={fieldId}
                className={cn(
                  'text-sm font-medium text-gray-900 cursor-pointer select-none',
                  disabled && 'opacity-50 cursor-not-allowed',
                  error && 'text-red-600',
                  labelClassName,
                )}
              >
                {label}
                {required && <span className="text-red-500 ml-1 font-bold">*</span>}
              </Label>
              {helpText && !error && (
                <p id={helpId} className={cn('text-xs text-gray-500', helpTextClassName)}>
                  {helpText}
                </p>
              )}
            </div>
          )}
        </div>

        {error && (
          <div
            id={errorId}
            role="alert"
            className={cn(
              'flex items-center gap-1.5 text-xs text-red-600 font-medium pl-6 animate-in fade-in duration-150',
              errorClassName,
            )}
          >
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col gap-1.5', getColSpanClass(colSpan), className)}>
      {label && (
        <div className="flex items-center justify-between">
          <Label
            htmlFor={fieldId}
            className={cn(
              'text-xs font-semibold uppercase tracking-wider text-gray-700 select-none flex items-center gap-1',
              disabled && 'opacity-50 cursor-not-allowed',
              error && 'text-red-600',
              labelClassName,
            )}
          >
            <span>{label}</span>
            {required && <span className="text-red-500 font-bold" aria-hidden="true">*</span>}
          </Label>
          {required && (
            <span className="text-[10px] lowercase font-normal text-gray-400">required</span>
          )}
        </div>
      )}

      <div className="relative w-full">{children}</div>

      {helpText && !error && (
        <p id={helpId} className={cn('text-xs text-gray-500 leading-normal', helpTextClassName)}>
          {helpText}
        </p>
      )}

      {error && (
        <div
          id={errorId}
          role="alert"
          className={cn(
            'flex items-center gap-1.5 text-xs text-red-600 font-medium mt-0.5 animate-in fade-in duration-150',
            errorClassName,
          )}
        >
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  )
}
