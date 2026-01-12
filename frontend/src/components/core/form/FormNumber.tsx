'use client'

import { FormField } from './FormField'
import NumberInput from '../ui/NumberInput'

export function FormNumber({ name }: { name: string }) {
  return (
    <FormField<number>
      name={name}
      render={(field) => (
        <NumberInput
          value={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    />
  )
}
