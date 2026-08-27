'use client'

import React from 'react'
import { Controller } from 'react-hook-form'
import { TextField } from './fields/text-field'
import { TextareaField } from './fields/textarea-field'
import { SelectField } from './fields/select-field'
import { CheckboxField } from './fields/checkbox-field'
import { RadioField } from './fields/radio-field'
import { SwitchField } from './fields/switch-field'
import { FileField } from './fields/file-field'
import type { BaseFieldProps } from './types'

/**
 * Universal FormField renderer that switches component based on type
 * and seamlessly supports React Hook Form Controller when `control` is provided,
 * as well as controlled and uncontrolled native React modes.
 */
export function FormField(props: BaseFieldProps) {
  const { control, name, type = 'text', render } = props

  // Custom render override
  if (render) {
    return render(props)
  }

  // If React Hook Form `control` is passed, wrap in `Controller` for complete state binding
  if (control) {
    return (
      <Controller
        name={name}
        control={control}
        render={({ field, fieldState }) => {
          const isCheckbox = type === 'checkbox' || type === 'switch'
          const fieldProps: BaseFieldProps = {
            ...props,
            value: !isCheckbox ? field.value : undefined,
            checked: isCheckbox ? Boolean(field.value) : undefined,
            onChange: (e: any) => {
              if (isCheckbox) {
                const val = typeof e === 'boolean' ? e : e?.target?.checked !== undefined ? e.target.checked : Boolean(e)
                field.onChange(val)
              } else {
                const val = e?.target?.value !== undefined ? e.target.value : e
                field.onChange(val)
              }
              if (props.onChange) props.onChange(e)
            },
            onBlur: () => {
              field.onBlur()
              if (props.onBlur) props.onBlur({ target: { name } } as any)
            },
            error: props.error || fieldState.error?.message,
          }

          return <RenderFieldByType {...fieldProps} />
        }}
      />
    )
  }

  // Otherwise, render directly for controlled / uncontrolled state
  return <RenderFieldByType {...props} />
}

function RenderFieldByType(props: BaseFieldProps) {
  const { type = 'text' } = props

  switch (type) {
    case 'textarea':
      return <TextareaField {...props} />

    case 'select':
      return <SelectField {...props} />

    case 'checkbox':
      return <CheckboxField {...props} />

    case 'radio':
      return <RadioField {...props} />

    case 'switch':
      return <SwitchField {...props} />

    case 'file':
      return <FileField {...props} />

    case 'hidden':
      return (
        <input
          type="hidden"
          name={props.name}
          id={props.id || props.name}
          value={props.value !== undefined ? props.value : props.defaultValue || ''}
        />
      )

    case 'text':
    case 'email':
    case 'number':
    case 'password':
    case 'tel':
    case 'url':
    case 'date':
    case 'datetime-local':
    case 'time':
    default:
      return <TextField {...props} />
  }
}
