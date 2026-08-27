'use client'

import React from 'react'
import { useForm, type FieldValues } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Form } from '@/components/ui/form'
import { FormField } from './form-field'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'
import type { ConfigFormProps, FieldConfig } from './types'

/**
 * Automatically builds a Zod schema based on the array of FieldConfig objects
 * if no explicit Zod schema is provided.
 */
export function buildZodSchemaFromFields(fields: FieldConfig[]): z.ZodObject<any> {
  const schemaShape: Record<string, z.ZodTypeAny> = {}

  fields.forEach((field) => {
    if (field.type === 'hidden') {
      schemaShape[field.name] = z.any().optional()
      return
    }

    if (field.zodSchema) {
      schemaShape[field.name] = field.zodSchema
      return
    }

    let validator: z.ZodTypeAny

    switch (field.type) {
      case 'number': {
        let numVal = z.coerce.number()
        if (field.min !== undefined) numVal = numVal.min(Number(field.min), `Must be at least ${field.min}`)
        if (field.max !== undefined) numVal = numVal.max(Number(field.max), `Must be at most ${field.max}`)
        validator = field.required ? numVal : numVal.optional()
        break
      }

      case 'email': {
        let emailVal = z.string().email('Please enter a valid email address')
        validator = field.required
          ? emailVal.min(1, `${field.label || field.name} is required`)
          : emailVal.optional().or(z.literal(''))
        break
      }

      case 'checkbox':
      case 'switch': {
        let boolVal = z.boolean()
        validator = field.required
          ? boolVal.refine((val) => val === true, `${field.label || field.name} is required`)
          : boolVal.optional()
        break
      }

      case 'url': {
        let urlVal = z.string().url('Please enter a valid URL')
        validator = field.required
          ? urlVal.min(1, `${field.label || field.name} is required`)
          : urlVal.optional().or(z.literal(''))
        break
      }

      default: {
        let strVal = z.string()
        if (field.minLength) strVal = strVal.min(field.minLength, `Minimum length is ${field.minLength}`)
        if (field.maxLength) strVal = strVal.max(field.maxLength, `Maximum length is ${field.maxLength}`)
        if (field.pattern) strVal = strVal.regex(new RegExp(field.pattern), 'Invalid format')

        validator = field.required
          ? strVal.min(1, `${field.label || field.name} is required`)
          : strVal.optional().or(z.literal(''))
        break
      }
    }

    schemaShape[field.name] = validator
  })

  return z.object(schemaShape)
}

/**
 * ConfigForm: High-performance, config-driven form engine powered by
 * shadcn UI, React Hook Form, and Zod.
 */
export function ConfigForm<TValues extends FieldValues = Record<string, any>>({
  fields,
  schema,
  defaultValues,
  onSubmit,
  onError,
  submitText = 'Submit',
  submitButton,
  resetButton = false,
  resetText = 'Reset',
  isLoading = false,
  className,
  gridClassName,
  disabled = false,
  children,
}: ConfigFormProps<TValues>) {
  // Use provided schema or generate automatically from fields
  const finalSchema = React.useMemo(() => {
    return schema || (buildZodSchemaFromFields(fields) as any)
  }, [schema, fields])

  // Derive initial default values from field configurations
  const computedDefaults = React.useMemo(() => {
    const defaults: Record<string, any> = { ...(defaultValues || {}) }
    fields.forEach((f) => {
      if (defaults[f.name] === undefined) {
        if (f.defaultValue !== undefined) {
          defaults[f.name] = f.defaultValue
        } else if (f.defaultChecked !== undefined) {
          defaults[f.name] = f.defaultChecked
        } else if (f.type === 'checkbox' || f.type === 'switch') {
          defaults[f.name] = false
        } else if (f.type === 'number') {
          defaults[f.name] = ''
        } else {
          defaults[f.name] = ''
        }
      }
    })
    return defaults as any
  }, [fields, defaultValues])

  const form = useForm<TValues>({
    resolver: zodResolver(finalSchema as any),
    defaultValues: computedDefaults,
    mode: 'onBlur',
  })

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = form

  const handleFormSubmit = handleSubmit(
    async (values) => {
      await onSubmit(values, form)
    },
    (errors) => {
      if (onError) onError(errors)
    },
  )

  const isFormLoading = isLoading || isSubmitting

  return (
    <Form {...form}>
      <form onSubmit={handleFormSubmit} className={cn('space-y-6', className)} noValidate>
        {/* Dynamic 12-Column Responsive Grid */}
        <div className={cn('grid grid-cols-12 gap-x-4 gap-y-5', gridClassName)}>
          {fields.map((field) => (
            <FormField
              key={field.name}
              {...field}
              disabled={disabled || field.disabled || isFormLoading}
              control={control}
            />
          ))}
        </div>

        {/* Form Action Controls */}
        {typeof children === 'function' ? (
          children(form)
        ) : children ? (
          children
        ) : (
          <div className="flex items-center gap-3 pt-2">
            {submitButton ? (
              submitButton
            ) : (
              <Button
                type="submit"
                disabled={disabled || isFormLoading}
                className="bg-[#003b95] text-white hover:bg-blue-800 h-10 px-6 font-medium shadow-sm transition"
              >
                {isFormLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {submitText}
              </Button>
            )}

            {resetButton && (
              <Button
                type="button"
                variant="outline"
                disabled={disabled || isFormLoading}
                onClick={() => reset()}
                className="h-10 px-4"
              >
                {resetText}
              </Button>
            )}
          </div>
        )}
      </form>
    </Form>
  )
}
