"use client"

import { Condition, ConditionGroup } from "../types"
import ConditionRow from "./ConditionRow"

export default function ConditionGroupComponent({
  group,
  onChange,
  onRemove,
}: {
  group: ConditionGroup
  onChange: (g: ConditionGroup) => void
  onRemove?: () => void
}) {
  const updateChild = (index: number, child: Condition | ConditionGroup) => {
    const newChildren = [...group.children]
    newChildren[index] = child
    onChange({ ...group, children: newChildren })
  }

  const removeChild = (index: number) => {
    const newChildren = group.children.filter((_, i) => i !== index)
    onChange({ ...group, children: newChildren })
  }

  const addCondition = () => {
    const newCondition: Condition = {
      id: `c-${Date.now()}`,
      field: "",
      operator: "eq",
      value: "",
    }
    onChange({ ...group, children: [...group.children, newCondition] })
  }

  const addGroup = () => {
    const newGroup: ConditionGroup = {
      id: `g-${Date.now()}`,
      type: "group",
      logic: "AND",
      children: [{
        id: `c-${Date.now()}`,
        field: "",
        operator: "eq",
        value: "",
      }],
    }
    onChange({ ...group, children: [...group.children, newGroup] })
  }

  return (
    <div className="relative pb-4 pt-4 bg-white pr-0">
      {/* Header */}
      <div className="absolute left-0 top-0 bottom-0 flex flex-col items-center z-[2] group">
        {/* Nút logic */}
        <button
          type="button"
          tabIndex={-1}
          onClick={() =>
            onChange({ ...group, logic: group.logic === "AND" ? "OR" : "AND" })
          }
          className="absolute z-[1] top-1/2 left-0 -translate-y-1/2 w-[34px] text-center py-0.5 rounded border border-line text-[10px] font-medium text-slate-600 bg-white hover:bg-slate-100"
        >
          {group.logic}
        </button>

        {/* Thanh dọc */}
        <div className="flex-1 relative left-[17px] w-[20px] border border-r-0 border-line rounded-l-df"></div>

        {/* Nút thêm condition/group - chỉ hiện khi hover */}
        <div className="absolute z-[3] top-[calc(50%)] min-w-max left-0 flex-col items-start gap-1 hidden group-hover:flex bg-white ">
          <button
            onClick={addCondition}
            className="text-xs text-blue-600 hover:underline"
          >
            + Thêm điều kiện
          </button>
          <button
            onClick={addGroup}
            className="text-xs text-green-600 hover:underline"
          >
            + Thêm nhóm
          </button>
          {onRemove && (
            <button onClick={onRemove} className="text-xs text-red-500 hover:underline">
              Xoá nhóm
            </button>
          )}
        </div>
      </div>

      {/* Children */}
      <div className="space-y-5 ml-[34px] pl-4">
        {group.children.map((child: Condition | ConditionGroup, i: number) => (
          <div key={child.id} className="">
            {"type" in child && child.type === "group" ? (
              <div className="">
                <ConditionGroupComponent
                  group={child}
                  onChange={(newGroup) => updateChild(i, newGroup)}
                  onRemove={() => removeChild(i)}
                />
              </div>
            ) : (
              <ConditionRow
                condition={child as Condition}
                onChange={(newCond) => updateChild(i, newCond)}
                onRemove={() => removeChild(i)}
              />
            )}
          </div>
        ))}

        {/* Footer */}
      </div>

    </div>
  )
}
