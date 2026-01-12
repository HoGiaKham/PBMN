'use client'

import React from 'react'
import { Controller, useFormContext } from 'react-hook-form'

type Props<TValue> = {
  name: string
  render: (field: {
    value: TValue
    onChange: (value: TValue) => void
    onBlur: () => void
  }) => React.ReactElement
}

export function FormField<TValue>({ name, render }: Props<TValue>) {
  const { control } = useFormContext()

  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) =>
        render({
          value: field.value as TValue,
          onChange: field.onChange as (value: TValue) => void,
          onBlur: field.onBlur,
        })
      }
    />
  )
}
