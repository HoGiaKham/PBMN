"use client"

import { BaseTextInput } from "@/components/common/form"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import SelectDropdown from "@/components/common/form/dropdown/SelectDropdown"
import type { ColumnDef } from "@/features/table-config/types"
import { operatorOptions, type Condition, type ConditionOperator } from "@/features/workflow/types"
import { LuTrash2 as Trash2 } from "react-icons/lu"
import { useMemo } from "react"
import { useWorkflow } from "../../../WorkflowProvider"

export default function ConditionRow({
  condition,
  onChange,
  onRemove,
}: {
  condition: Condition
  onChange: (c: Condition) => void
  onRemove?: () => void
}) {
  const { groups, loading } = useWorkflow()

  const fieldOptions = useMemo(
    () =>
      groups.flatMap((g) =>
        (g.columns ?? []).map((c: ColumnDef) => ({
          ...c,
          groupCode: g.code,
        })),
      ),
    [groups],
  )

  if (loading) {
    return <p className="text-sm text-slate-500">Đang tải danh sách cột...</p>
  }

  return (
    <div className="space-y-2">
      {/* Field */}
      <DefaultSelectDropdown
        options={fieldOptions}
        getLabel={(opt) => opt.label}
        getValue={(opt) => opt.id}
        value={condition.field}
        onChange={(opt) =>
          onChange({
            ...condition,
            field: opt.id,
            key: opt.key,
            group: opt.groupCode,
            sources: opt.sources,
            keys: opt.keys ?? undefined,
          })
        }
        placeholder="Chọn trường"
      />

      <div className="flex items-center gap-2">
        {/* Operator */}
        <div className="w-1/4 min-w-max">
          <SelectDropdown
            options={operatorOptions}
            value={condition.operator}
            onChange={(val) => onChange({ ...condition, operator: val as ConditionOperator })}
            placeholder="Toán tử"
            className="w-full"
          />
        </div>

        {/* Value */}
        <BaseTextInput
          type="text"
          value={String(condition.value) ?? ""}
          onChange={(val) => onChange({ ...condition, value: val })}
          placeholder="Giá trị"
          containerClassName="flex-1"
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={onRemove}
          className="relative z-[2] text-xs text-red-800 bg-red-100 w-[26px] h-[26px] flex items-center justify-center rounded-full hover:underline"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  )
}
