import { Plus } from "lucide-react"
import { memo } from "react"
import { Handle, Node, Position } from "reactflow"
import { actionWorkflowConfig, MyNodeData, MyNodeDataTypeEnum, nodeTypeConfig } from "../types"
import { useWorkflow } from "../../WorkflowProvider"
import clsx from "clsx"

type Props = {
  id: string
  data: MyNodeData
  onAddNode?: (id: string, handleId?: string) => void
  onSelect?: (node: Node<MyNodeData>) => void
}

function CardNode({ id, data, onAddNode, onSelect }: Props) {
  const { selectedNode } = useWorkflow();
  const node: any = { id, type: "card", data }

  return (
    <div className={clsx(
      "rounded-df border bg-white w-72 overflow-hidden transition-colors",
      selectedNode?.id === id ? "border-primary" : "border-line"
    )}>
      {/* Title + Subtitle */}
      <div className="p-3 flex items-center gap-2.5">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.stopPropagation() // chặn sự kiện lan lên nodeClick
            onSelect?.(node) // gọi callback bạn truyền từ FlowCanvas
          }}
          className="max-w-[45px] min-w-[45px] max-h-[45px] min-h-[45px] border border-line flex items-center justify-center rounded-md">
          {data.type && nodeTypeConfig[data.type].icon}
        </button>
        <div className="flex-1">
          <h3 className="text-[1.025rem] font-semibold text-slate-800 leading-none mt-1">
            {nodeTypeConfig[data.type].label}
          </h3>
          <span className={clsx(
            "text-[0.8rem] font-semibold leading-none",
            !!data.action && actionWorkflowConfig[data.action].color
          )}>
            {!!data.action && actionWorkflowConfig[data.action].label}
          </span>
        </div>
      </div>
      <div className="py-4 px-3 border-t border-line w-full">
        <p className="text-[0.9rem] line-clamp-2 font-semibold text-slate-600 italic">
          {data.description || "No description"}
        </p>
      </div>

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-4.5 !h-4.5 !rounded-full !bg-white z-10 !border !border-line -translate-y-1/2 !top-0"
      />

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

export default memo(CardNode)
