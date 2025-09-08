"use client"

import ConditionGroupComponent from "./ConditionGroup"
import ConditionRow from "./ConditionRow"
import { Condition, ConditionGroup } from "../../types"
import { createCondition, createGroup } from "./condition-utils"

export default function ConditionBuilder({
  root,
  onChange,
}: {
  root?: ConditionGroup | Condition
  onChange: (g: ConditionGroup | Condition | undefined) => void
}) {
  return (
    <div className="space-y-4">
      {!root ? (
        <div className="space-x-2">
          <button
            type="button"
            onClick={() => onChange(createCondition())}
            className="px-2 py-1 text-xs bg-blue-100 text-blue-600 rounded hover:bg-blue-200"
          >
            + Thêm điều kiện
          </button>
          <button
            type="button"
            onClick={() => onChange(createGroup())}
            className="px-2 py-1 text-xs bg-green-100 text-green-600 rounded hover:bg-green-200"
          >
            + Thêm nhóm
          </button>
        </div>
      ) : "type" in root && root.type === "group" ? (
        <ConditionGroupComponent
          group={root}
          onChange={onChange as any}
          onRemove={() => onChange(undefined)}
        />
      ) : (
        <ConditionRow
          condition={root as Condition}
          onChange={onChange as any}
          onRemove={() => onChange(undefined)}
        />
      )}
      {root && (
        <div className="mt-10 p-2 border border-line font-medium rounded bg-slate-50 text-xs whitespace-pre-wrap  ">
          {JSON.stringify(root, null, 2)}
        </div>
      )}
    </div>
  )
}
