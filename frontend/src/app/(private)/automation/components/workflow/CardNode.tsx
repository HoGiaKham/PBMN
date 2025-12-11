"use client"

import clsx from "clsx"
import { LuPlus as Plus } from "react-icons/lu"
import { memo } from "react"
import { Handle, type Node, Position } from "reactflow"
import { useWorkflow } from "../../WorkflowProvider"
import { actionWorkflowConfig, nodeTypeConfig, type MyNodeData } from "@/features/workflow/types"

type Props = {
  id: string
  data: MyNodeData
  onAddNode?: (id: string, handleId?: string) => void
  onSelect?: (node: Node<MyNodeData>) => void
}

function CardNode({ id, data, onAddNode, onSelect }: Props) {
  const { selectedNode } = useWorkflow()
  const node: any = { id, type: "card", data }

  return (
    <div
      className={clsx(
        "rounded-md border-2 bg-white w-72 overflow-hidden transition-colors",
        selectedNode?.id === id ? "border-primary" : "border-slate-200",
      )}
    >
      <div className="relative">
        {/* Title + Subtitle */}
        <div className="p-3 flex items-center gap-2.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation()
              onSelect?.(node)
            }}
            className="max-w-[44px] min-w-[44px] max-h-[44px] min-h-[44px] border border-line flex items-center justify-center rounded-md"
          >
            {data.type && nodeTypeConfig[data.type].icon}
          </button>
          <div className="flex-1">
            <h3
              className={clsx(
                "text-[1rem] font-bold text-slate-900 leading-none",
                !!data.action && "mt-1",
              )}
            >
              {nodeTypeConfig[data.type].label}
            </h3>
            <span
              className={clsx(
                "text-[0.82rem] font-bold leading-none",
                !!data.action && actionWorkflowConfig[data.action].color,
              )}
            >
              {!!data.action && actionWorkflowConfig[data.action].label}
            </span>
          </div>
        </div>
        <div className="py-4 px-3 border-t border-line w-full">
          <p
            className={clsx(
              "text-[0.9rem] line-clamp-2 font-medium text-slate-800 tracking-[-0.25px]",
              !data.description && "italic",
            )}
          >
            {data.description || "No description"}
          </p>
        </div>
      </div>

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-4.5 !h-4.5 !rounded-full !bg-white z-10 !border-2 !border-slate-200 -translate-y-1/2 !top-0"
      />

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-4.5 !h-4.5 !rounded-full !bg-white z-10 !border-2 !border-slate-200 translate-y-1/2 !bottom-0"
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

export default memo(CardNode)
