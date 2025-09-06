"use client"

import { Condition, ConditionGroup } from "../types"
import ConditionRow from "./ConditionRow"
import * as utils from "./condition-utils"

export default function ConditionGroupComponent({
  group,
  onChange,
  onRemove,
}: {
  group: ConditionGroup
  onChange: (g: ConditionGroup) => void
  onRemove?: () => void
}) {

  return (
    <div className="relative bg-white py-5 pr-5">
      {/* Header */}
      <div className="absolute left-0 top-0 bottom-0 flex flex-col items-center z-[2]">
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

      </div>
      <div className="flex-1 absolute top-0 bottom-0 left-[17px] right-0 border border-line rounded-df"></div>
      {/* Children */}
      <div className="space-y-5 ml-[34px] pl-4">
        {group.children.map((child: Condition | ConditionGroup, i: number) => (
          <div key={child.id}>
            {"type" in child && child.type === "group" ? (
              <ConditionGroupComponent
                group={child}
                onChange={(newGroup) =>
                  onChange(utils.updateChild(group, i, newGroup))
                }
                onRemove={() => onChange(utils.removeChild(group, i))}
              />
            ) : (
              <ConditionRow
                condition={child as Condition}
                onChange={(newCond) =>
                  onChange(utils.updateChild(group, i, newCond))
                }
                onRemove={() => onChange(utils.removeChild(group, i))}
              />
            )}
          </div>
        ))}
        <div className="absolute bottom-0 left-1/2 min-w-max -translate-x-1/2 flex items-center gap-8 bg-slate-100 px-5 translate-y-1/2 h-[30px] rounded-full">
          <button
            onClick={() => onChange(utils.addCondition(group))}
            className="font-semibold text-xs text-left text-blue-600 hover:underline"
          >
            + Thêm điều kiện
          </button>
          <button
            onClick={() => onChange(utils.addGroup(group))}
            className="font-semibold text-xs text-left text-green-600 hover:underline"
          >
            + Thêm nhóm
          </button>
          <button
            onClick={onRemove}
            className="font-semibold text-xs text-left text-red-500 hover:underline"
          >
            Xoá nhóm
          </button>
        </div>
      </div>
    </div>
  )
}
