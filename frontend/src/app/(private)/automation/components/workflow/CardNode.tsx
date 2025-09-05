import { Plus } from "lucide-react"
import { memo } from "react"
import { Handle, Node, Position } from "reactflow"
import { MyNodeData, MyNodeDataTypeEnum, nodeTypeConfig } from "../types"

type Props = {
  id: string
  data: MyNodeData
  onAddNode?: (id: string, handleId?: string) => void
  onSelect?: (node: Node<MyNodeData>) => void
}

function CardNode({ id, data, onAddNode, onSelect }: Props) {
  const node: any = { id, type: "card", data }

  return (
    <div className="rounded-df border border-line bg-white w-72 overflow-hidden">
      {/* Title + Subtitle */}
      <div className="p-3 border-b border-line flex items-center gap-2.5">
        <p className="w-[40px] h-[40px] border border-line flex items-center justify-center rounded-md">
          {nodeTypeConfig[data.type].icon}
        </p>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-slate-800 ">
            {nodeTypeConfig[data.type].label}
          </h3>
        </div>
      </div>
      <div className="py-4 px-3">
        {data.type === MyNodeDataTypeEnum.CONDITION &&
          <div className="mt-4 p-2 border rounded bg-slate-50 text-xs whitespace-pre-wrap">
            {JSON.stringify(data.condition, null, 2)}
          </div>
        }
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.stopPropagation() // chặn sự kiện lan lên nodeClick
            console.log(onSelect);

            onSelect?.(node) // gọi callback bạn truyền từ FlowCanvas
          }}
          className="text-xs text-white bg-primary py-1 px-3 rounded-2xl"
        >
          Xem chi tiết
        </button>
      </div>

      {/* Handles */}
      {id !== "1" && (
        <Handle
          type="target"
          position={Position.Top}
          className="!w-4.5 !h-4.5 !rounded-full !bg-white z-10 !border !border-line -translate-y-1/2 !top-0"
        />
      )}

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
