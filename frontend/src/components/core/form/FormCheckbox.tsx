'use client'

import { Controller, useFormContext } from 'react-hook-form'

type Props = {
  name: string
  label: string
}

export function FormCheckbox({ name, label }: Props) {
  const { control } = useFormContext()

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, value } }) => (
        <label className="flex items-center space-x-2 cursor-pointer mt-6">
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
            checked={value}
            onChange={onChange}
          />
          <span className="text-sm font-medium text-gray-700">{label}</span>
        </label>
      )}
    />
  )
}