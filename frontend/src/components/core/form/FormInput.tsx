'use client'

import { useFormContext } from 'react-hook-form'
import { Input } from '../ui'

type Props = React.ComponentProps<typeof Input> & {
  name: string
}

export function FormInput({ name, ...props }: Props) {
  const { register } = useFormContext()
  return <Input {...register(name)} {...props} />
}
