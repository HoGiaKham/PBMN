'use client'

import { FormField } from './FormField'
import PercentInput from '../ui/PercentInput'

export function FormPercent({ name }: { name: string }) {
  return (
    <FormField<number>
      name={name}
      render={(field) => (
        <PercentInput
          value={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    />
  )
}
