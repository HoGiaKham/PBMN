"use client"

import clsx from "clsx"
import { LuPlus as Plus } from "react-icons/lu"
import { memo } from "react"
import { Handle, type Node, Position } from "reactflow"
import { useWorkflow } from "../../WorkflowProvider"
import { nodeTypeConfig, type MyNodeData } from "@/features/workflow/types"

type Props = {
  id: string
  data: MyNodeData
  onAddNode?: (id: string, handleId?: string) => void
  onSelect?: (node: Node<MyNodeData>) => void
}

function RootNode({ id, data, onAddNode, onSelect }: Props) {
  const { selectedNode } = useWorkflow()
  const node: any = { id, type: "card", data }

  return (
    <div
      className={clsx(
        "rounded border-2 bg-white w-72 overflow-hidden transition-colors",
        selectedNode?.id === id ? "border-primary" : "border-slate-200",
      )}
    >
      <div className="p-3 flex items-center gap-2.5">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.stopPropagation() // chặn sự kiện lan lên nodeClick
            onSelect?.(node) // gọi callback bạn truyền từ FlowCanvas
          }}
          className="max-w-[44px] min-w-[44px] max-h-[44px] min-h-[44px] border border-line flex items-center justify-center rounded-md"
        >
          {nodeTypeConfig[data.type].icon}
        </button>
        <div className="flex-1">
          <h3 className="text-[1rem] font-semibold text-slate-800">
            {nodeTypeConfig[data.type].label}
          </h3>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-4.5 !h-4.5 !rounded-full !bg-white z-10 !border !border-line translate-y-1/2 !bottom-0"
      />

      <button
        onClick={(e) => {
          e.stopPropagation()
          onAddNode?.(id, "out-1")
        }}
        className="absolute left-full top-1/2 -translate-y-1/2 ml-1.5 text-xs bg-primary text-white rounded-sm p-0.5"
      >
        <Plus size={17} />
      </button>
    </div>
  )
}

export default memo(RootNode)
