"use client"

import { BASE_LABEL_CLASS } from "@/components/common/form/inputStyles"
import clsx from "clsx"
import { useMemo } from "react"

type Props = {
  value: { genders?: number[] } // 1 = Nam, 2 = Nữ
  onChange: (next: { genders: number[] }) => void
  className?: string
  name?: string
  label?: string
  disabled?: boolean // ✅ thêm prop disabled
}

const FEMALE = 2
const MALE = 1
const ALL = 0

export function FacebookGenderRadios({ value, onChange, className = "", disabled = false }: Props) {
  const selected = useMemo<number>(() => {
    const g = value.genders ?? []
    if (g.includes(FEMALE) && g.includes(MALE)) return ALL
    if (g.includes(MALE)) return MALE
    if (g.includes(FEMALE)) return FEMALE
    return ALL // mặc định xem như "Tất cả"
  }, [value.genders])

  const handleChange = (val: number) => {
    if (disabled) return // ✅ không cho thay đổi khi disabled
    if (val === ALL) return onChange({ genders: [FEMALE, MALE] })
    if (val === MALE) return onChange({ genders: [MALE] })
    if (val === FEMALE) return onChange({ genders: [FEMALE] })
    onChange({ genders: [] })
  }

  return (
    <div className={clsx(disabled && "opacity-60 pointer-events-none select-none")}>
      <fieldset className={clsx("flex items-center gap-10", className)}>
        <legend className={clsx(BASE_LABEL_CLASS, "inline-block pb-2")}>Giới tính</legend>

        <label className="flex items-center gap-2 text-sm" htmlFor="gender_all">
          <input
            id="gender_all"
            type="radio"
            name="gender"
            value={ALL}
            checked={selected === ALL}
            onChange={() => handleChange(ALL)}
            disabled={disabled} // ✅ disable input
          />
          <span>Tất cả</span>
        </label>

        <label className="flex items-center gap-2 text-sm" htmlFor="gender_male">
          <input
            id="gender_male"
            type="radio"
            name="gender"
            value={MALE}
            checked={selected === MALE}
            onChange={() => handleChange(MALE)}
            disabled={disabled}
          />
          <span>Nam</span>
        </label>

        <label className="flex items-center gap-2 text-sm" htmlFor="gender_female">
          <input
            id="gender_female"
            type="radio"
            name="gender"
            value={FEMALE}
            checked={selected === FEMALE}
            onChange={() => handleChange(FEMALE)}
            disabled={disabled}
          />
          <span>Nữ</span>
        </label>
      </fieldset>
    </div>
  )
}
