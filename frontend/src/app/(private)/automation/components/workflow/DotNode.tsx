import { memo } from "react"
import { Handle, Position } from "reactflow"

function DotNode({ data }: any) {
  return (
    <div className="relative w-6 h-6 flex items-center justify-center">
      {/* Chấm tròn nhấp nháy */}
      <div className="w-4 h-4 rounded-full bg-violet-500 animate-pulse" />

      {/* Handles: nếu cần kết nối */}
      {data?.isStart && (
        <Handle type="source" position={Position.Bottom} className="!bg-violet-500" />
      )}
      {data?.isEnd && <Handle type="target" position={Position.Top} className="!bg-violet-500" />}
    </div>
  )
}

export default memo(DotNode)
