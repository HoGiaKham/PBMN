'use client'

import { useFormContext } from 'react-hook-form'
import { Input } from '../ui'
import { FieldWrapper } from './FieldWrapper'

type Props = React.ComponentProps<typeof Input> & {
  name: string
  label?: string
}

export function FormInput({ name, label, ...props }: Props) {
  const { register } = useFormContext()
  
  return (
    <FieldWrapper name={name} label={label}>
      <Input {...register(name)} {...props} />
    </FieldWrapper>
  )
}