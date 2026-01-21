'use client'

import { Controller, useFormContext } from 'react-hook-form'
import DefaultSelectDropdown, {
  type DefaultSelectDropdownProps,
} from '@/components/common/form/dropdown/DefaultSelectDropdown'
import { FieldWrapper } from './FieldWrapper'

type FormSelectProps<T> = Omit<
  DefaultSelectDropdownProps<T>,
  'value' | 'onChange' | 'options' | 'allowClear'
> & {
  name: string
  label?: string
  options: T[]
  getLabel: (opt: T) => string
  getValue: (opt: T) => any
  allowClear?: true
}

export const FormSelect = <T,>({
  name,
  label,
  options,
  getLabel,
  getValue,
  allowClear = true,
  ...dropdownProps
}: FormSelectProps<T>) => {
  const { control } = useFormContext()

  return (
    <FieldWrapper name={name} label={label}>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <DefaultSelectDropdown<T>
            {...dropdownProps}
            allowClear={allowClear}
            options={options}
            value={field.value ?? null}
            getLabel={getLabel}
            getValue={getValue}
            onChange={(opt) => field.onChange(opt ? getValue(opt) : null)}
          />
        )}
      />
    </FieldWrapper>
  )
}
