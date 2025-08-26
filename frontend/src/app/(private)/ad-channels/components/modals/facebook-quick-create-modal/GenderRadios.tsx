'use client'

import clsx from 'clsx'
import React, { useId, useMemo } from 'react'

type Props = {
  value: { genders?: number[] } // 1 = Nữ, 2 = Nam
  onChange: (next: { genders: number[] }) => void
  className?: string
  name?: string
  label?: string
}

const FEMALE = 0
const MALE = 1
const ALL = -1

export function GenderRadios({
  value,
  onChange,
  className = '',
  name,
  label = 'Giới tính',
}: Props) {
  const uid = useId()
  const groupName = name ?? `gender-${uid}`

  const selected = useMemo<number>(() => {
    const g = value.genders ?? []
    if (g.includes(FEMALE) && g.includes(MALE)) return ALL
    if (g.includes(MALE)) return MALE
    if (g.includes(FEMALE)) return FEMALE
    return ALL // mặc định xem như "Tất cả"
  }, [value.genders])

  const handleChange = (val: number) => {
    if (val === ALL) return onChange({ genders: [FEMALE, MALE] })
    if (val === MALE) return onChange({ genders: [MALE] })
    if (val === FEMALE) return onChange({ genders: [FEMALE] })
    onChange({ genders: [] })
  }

  return (
    <fieldset className={clsx('flex items-center gap-5', className)}>
      <legend className="sr-only">{label}</legend>

      <label className="flex items-center gap-2">
        <input
          type="radio"
          name={groupName}
          value={ALL}
          checked={selected === ALL}
          onChange={() => handleChange(ALL)}
        />
        <span>Tất cả</span>
      </label>

      <label className="flex items-center gap-2">
        <input
          type="radio"
          name={groupName}
          value={MALE}
          checked={selected === MALE}
          onChange={() => handleChange(MALE)}
        />
        <span>Nam</span>
      </label>

      <label className="flex items-center gap-2">
        <input
          type="radio"
          name={groupName}
          value={FEMALE}
          checked={selected === FEMALE}
          onChange={() => handleChange(FEMALE)}
        />
        <span>Nữ</span>
      </label>
    </fieldset>
  )
}
