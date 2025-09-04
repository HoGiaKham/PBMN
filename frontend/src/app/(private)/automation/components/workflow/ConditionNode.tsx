"use client"

import { memo } from "react"
import { Handle, Position } from "reactflow"

function ConditionNode({ data }: any) {
  return (
    <div className="rounded-md border border-violet-400 bg-white shadow-sm w-72">
      <div className="drag-handle px-3 py-2 bg-violet-50 border-b font-semibold text-sm text-violet-700">
        Condition
      </div>
      <div className="p-3 text-xs text-gray-700 space-y-1">
        <div>
          <b>Field:</b> {data.field || "—"}
        </div>
        <div>
          <b>Operator:</b> {data.operator || "—"}
        </div>
        <div>
          <b>Value:</b> {data.value || "—"}
        </div>
      </div>

      {/* Input handle */}
      <Handle type="target" position={Position.Top} className="!bg-violet-400" />

      {/* Output handles */}
      <Handle
        type="source"
        id="true"
        position={Position.Bottom}
        style={{ left: "30%" }}
        className="!bg-green-500"
      />
      <Handle
        type="source"
        id="false"
        position={Position.Bottom}
        style={{ left: "70%" }}
        className="!bg-red-500"
      />
    </div>
  )
}

export default memo(ConditionNode)
