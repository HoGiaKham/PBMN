"use client"

import ConditionGroupComponent from "./ConditionGroup"
import { ConditionGroup } from "../types"

export default function ConditionBuilder({
  root,
  onChange,
}: {
  root: ConditionGroup
  onChange: (g: ConditionGroup) => void
}) {
  return (
    <div className="space-y-4">
      <ConditionGroupComponent group={root} onChange={onChange} />

      {/* Debug/Preview */}
      <div className="mt-4 p-2 border rounded bg-slate-50 text-xs whitespace-pre-wrap">
        {JSON.stringify(root, null, 2)}
      </div>
    </div>
  )
}
