"use client"

import AdvancedSelectDropdown from "@/components/common/form/AdvancedSelectDropdown"
import SelectDropdown from "@/components/common/form/SelectDropdown"
import { ColumnDef } from "@/features/table-config/types"
import { useMemo } from "react"
import { useWorkflow } from "../../WorkflowProvider"
import { Condition, ConditionOperator, operatorOptions } from "../types"
import { BaseTextInput } from "@/components/common/form"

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
          label: `${g.name} - ${c.label}`,
          value: `${c.id}`,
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
      <AdvancedSelectDropdown
        options={fieldOptions}
        value={condition.field}
        onChange={(val) => onChange({ ...condition, field: val })}
        placeholder="Chọn trường"
        className="w-full"
      />

      <div className="flex gap-2">
        {/* Operator */}
        <div className="w-1/4">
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
      </div>

      {/* {onRemove && (
        <button onClick={onRemove} className="text-xs text-red-500 hover:underline">
          Xoá
        </button>
      )} */}
    </div>
  )
}
