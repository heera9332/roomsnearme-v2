'use client'

import React, { useRef, useState } from 'react'
import { FormFieldWrapper } from '../field-wrapper'
import { cn } from '@/lib/utils'
import { UploadCloud, File, X } from 'lucide-react'
import type { BaseFieldProps } from '../types'

export function FileField({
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
  accept,
  multiple,
  onChange,
  onBlur,
  register,
}: BaseFieldProps) {
  const fieldId = id || `field-${name}`
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [fileNames, setFileNames] = useState<string[]>([])
  const registerProps = register ? register(name) : {}

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      const names = Array.from(files).map((f) => f.name)
      setFileNames(names)
    } else {
      setFileNames([])
    }
    if (onChange) onChange(e)
    if (registerProps.onChange) registerProps.onChange(e)
  }

  const handleClear = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    setFileNames([])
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
      <div className="relative">
        <label
          htmlFor={fieldId}
          className={cn(
            'flex flex-col items-center justify-center p-5 border-2 border-dashed rounded-xl cursor-pointer transition-all bg-gray-50/50 hover:bg-gray-50',
            disabled && 'opacity-50 cursor-not-allowed hover:bg-gray-50/50',
            error ? 'border-red-300 bg-red-50/10' : 'border-gray-300 hover:border-gray-400',
            inputClassName,
          )}
        >
          <UploadCloud className="w-8 h-8 text-gray-400 mb-2" />
          <span className="text-sm font-medium text-gray-700">
            Click or drag & drop to upload
          </span>
          <span className="text-xs text-gray-400 mt-0.5">
            {accept ? `Supported formats: ${accept}` : 'Upload any document or image'}
          </span>

          <input
            id={fieldId}
            type="file"
            name={name}
            accept={accept}
            multiple={multiple}
            disabled={disabled}
            onChange={handleFileChange}
            onBlur={onBlur || registerProps.onBlur}
            ref={(e) => {
              (fileInputRef as any).current = e
              if (registerProps.ref) registerProps.ref(e)
            }}
            className="hidden"
          />
        </label>

        {fileNames.length > 0 && (
          <div className="mt-2 space-y-1.5">
            {fileNames.map((fileName, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 rounded-lg bg-blue-50 border border-blue-100 text-xs text-blue-900"
              >
                <div className="flex items-center gap-2 truncate">
                  <File className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  <span className="truncate font-medium">{fileName}</span>
                </div>
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-blue-600 hover:text-blue-800 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </FormFieldWrapper>
  )
}
