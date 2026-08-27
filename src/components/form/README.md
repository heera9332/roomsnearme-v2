# Reusable Config-Driven Form System

A robust, type-safe, and modular form field ecosystem built on top of **shadcn UI**, **React Hook Form**, **Zod**, and **Tailwind CSS**.

---

## 1. Supported Field Types

| Field Type | Component | Description |
| :--- | :--- | :--- |
| `'text'` | `TextField` | Standard single-line text input with prefix/suffix support. |
| `'email'` | `TextField` | Email input with built-in email regex validation. |
| `'password'` | `TextField` | Password input with toggleable show/hide eye icon. |
| `'number'` | `TextField` | Numeric input with `min`, `max`, and `step` constraints. |
| `'tel'` | `TextField` | Telephone / phone number input. |
| `'url'` | `TextField` | Web URL input with validation. |
| `'date'` / `'datetime-local'` | `TextField` | Date & datetime pickers. |
| `'textarea'` | `TextareaField` | Multi-line text with `rows`, character counter, and resize. |
| `'select'` | `SelectField` | Dropdown with customizable options and placeholder. |
| `'checkbox'` | `CheckboxField` | Accessible checkbox (shadcn/radix) with label and help text. |
| `'radio'` | `RadioField` | Radio options card grid with icons and descriptions. |
| `'switch'` | `SwitchField` | iOS/modern toggle switch. |
| `'file'` | `FileField` | File upload dropzone with preview badges. |

---

## 2. Common Field Configuration (`FieldConfig`)

Every field supports the following props:

- `name`: Field name identifier (key in form values).
- `label`: Label text or ReactNode.
- `id`: Unique HTML id (defaults to `field-${name}`).
- `type`: Field type string (`text`, `email`, `select`, etc.).
- `required`: Marks field as mandatory with red asterisk.
- `disabled`: Disables user input.
- `readOnly`: Makes field read-only.
- `placeholder`: Placeholder text.
- `helpText`: Descriptive guide text below the input.
- `error`: Error message string or element.
- `className`: Outer wrapper class.
- `inputClassName`: Inner control styling class.
- `labelClassName`: Custom label styling class.
- `colSpan`: Responsive grid sizing (`1` to `12`, `'full'`, `'half'`, `'third'`, `'two-thirds'`).
- `prefix` / `suffix`: Icons or currency symbols (e.g. `₹`, `@`).
- `options`: Array of `{ label, value, description, disabled, icon }` for `select` and `radio`.
- `zodSchema`: Custom Zod validator override for the field.

---

## 3. Usage Modes

### Mode A: Config-Driven Form (`ConfigForm`)

```tsx
import { ConfigForm, FieldConfig } from '@/components/form'
import { z } from 'zod'

const bookingFields: FieldConfig[] = [
  {
    name: 'fullName',
    label: 'Full Name',
    type: 'text',
    required: true,
    colSpan: 'half',
    placeholder: 'John Doe',
  },
  {
    name: 'email',
    label: 'Email Address',
    type: 'email',
    required: true,
    colSpan: 'half',
    placeholder: 'john@example.com',
  },
  {
    name: 'roomType',
    label: 'Preferred Room Type',
    type: 'select',
    required: true,
    colSpan: 'half',
    options: [
      { label: 'Single Room', value: 'single' },
      { label: '1 BHK Apartment', value: '1bhk' },
      { label: '2 BHK Apartment', value: '2bhk' },
    ],
  },
  {
    name: 'budget',
    label: 'Monthly Budget (₹)',
    type: 'number',
    min: 1000,
    required: true,
    colSpan: 'half',
    prefix: '₹',
  },
  {
    name: 'notes',
    label: 'Special Requests',
    type: 'textarea',
    colSpan: 'full',
    rows: 3,
    placeholder: 'Any preferences on floor, parking, etc.',
  },
  {
    name: 'agreeToTerms',
    label: 'I accept the rental terms and conditions',
    type: 'checkbox',
    required: true,
    colSpan: 'full',
  },
]

export function BookingInquiryForm() {
  const handleSubmit = async (values: any) => {
    console.log('Form values:', values)
  }

  return (
    <ConfigForm
      fields={bookingFields}
      onSubmit={handleSubmit}
      submitText="Send Inquiry"
      resetButton
    />
  )
}
```

---

### Mode B: Standalone Controlled / Uncontrolled Field

```tsx
import { TextField, SelectField, CheckboxField } from '@/components/form'
import { useState } from 'react'

// Controlled
const [email, setEmail] = useState('')
<TextField
  type="email"
  name="email"
  label="Email Address"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
  helpText="We'll send your invoice here."
/>

// Uncontrolled
<TextField
  type="text"
  name="city"
  label="City"
  defaultValue="Bhopal"
  required
/>
```

---

### Mode C: Direct React Hook Form Integration

```tsx
import { useForm } from 'react-hook-form'
import { FormField } from '@/components/form'

export function CustomForm() {
  const { control, handleSubmit } = useForm()

  return (
    <form onSubmit={handleSubmit((data) => console.log(data))}>
      <FormField
        control={control}
        type="password"
        name="password"
        label="Password"
        required
      />
    </form>
  )
}
```
