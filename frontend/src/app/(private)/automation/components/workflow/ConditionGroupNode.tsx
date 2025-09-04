import { memo } from "react"
import { Handle, Position } from "reactflow"

function ConditionGroupNode({ data }: { data: any }) {
  return (
    <div className="rounded-lg border border-indigo-400 bg-indigo-50 shadow-sm w-80">
      <div className="drag-handle px-3 py-2 bg-indigo-100 border-b font-semibold text-sm text-indigo-700">
        Group Condition ({data.mode || "AND"})
      </div>
      <div className="p-3 text-xs space-y-1">
        {data.conditions?.map((cond: any, i: number) => (
          <div key={i} className="flex gap-2">
            <span>{cond.field}</span>
            <span>{cond.operator}</span>
            <span>{cond.value}</span>
          </div>
        )) || <em className="text-gray-400">No conditions</em>}
      </div>
      <Handle type="target" position={Position.Top} className="!bg-indigo-500" />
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

export default memo(ConditionGroupNode)
