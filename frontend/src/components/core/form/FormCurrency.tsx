import { CurrencyInput } from '../ui'
import { FormField } from './FormField'

type Props =
  Omit<
    React.ComponentProps<typeof CurrencyInput>,
    'value' | 'onChange' | 'onBlur'
  > & {
    name: string
  }

export function FormCurrency({ name, ...props }: Props) {
  return (
    <FormField<number>
      name={name}
      render={(field) => (
        <CurrencyInput
          {...props}
          value={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    />
  )
}
