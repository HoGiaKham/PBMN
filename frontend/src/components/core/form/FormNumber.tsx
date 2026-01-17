'use client'

import { FormField } from './FormField'
import NumberInput, { type NumberInputProps } from '../ui/NumberInput'
import { FieldWrapper } from './FieldWrapper'

type Props = NumberInputProps & {
  name: string
  label?: string
}

export function FormNumber({ name, label, ...props }: Props) {
  return (
    <FieldWrapper name={name} label={label}>
      <FormField<number>
        name={name}
        render={(field) => (
          <NumberInput
            {...props}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
          />
        )}
      />
    </FieldWrapper>
  )
}
