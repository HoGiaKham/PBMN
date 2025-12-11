"use client"

import { useCallback, useEffect, useState } from "react"
import { useReactFlow } from "reactflow"
import { useWorkflow } from "../../../WorkflowProvider"
import {
  MyNodeDataTypeEnum,
  nodeTypeConfig,
  type Condition,
  type ConditionGroup,
  type MyNodeData,
} from "@/features/workflow/types"
import ConditionBuilder from "../condition-builder/ConditionBuilder"
import { BaseTextarea } from "@/components/common/form"

export function ConditionNodeSidebar({ data }: { data: MyNodeData }) {
  const { selectedNode, setSelectedNode } = useWorkflow()
  const { setNodes } = useReactFlow()

  const [root, setRoot] = useState<ConditionGroup | Condition | undefined>(data.condition)
  const [description, setDescription] = useState(data.description ?? "") // local state cho description

  // Khi chọn node khác → đồng bộ lại local state
  useEffect(() => {
    setRoot(selectedNode?.data?.condition)
    setDescription(selectedNode?.data?.description ?? "")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNode?.id])

  const syncSelectedNodeData = useCallback(
    (patch: Partial<MyNodeData>) => {
      if (!selectedNode) return
      setNodes((nds) =>
        nds.map((n) => (n.id === selectedNode.id ? { ...n, data: { ...n.data, ...patch } } : n)),
      )
      setSelectedNode({ ...selectedNode, data: { ...selectedNode.data, ...patch } })
    },
    [selectedNode, setNodes, setSelectedNode],
  )

  const handleSetRoot = useCallback(
    (nextRoot: ConditionGroup | Condition | undefined) => {
      setRoot(nextRoot)
      syncSelectedNodeData({ condition: nextRoot })
    },
    [syncSelectedNodeData],
  )

  const handleToggleToAction = () => {
    syncSelectedNodeData({ type: MyNodeDataTypeEnum.ACTION })
  }

  return (
    <section>
      <div className="px-4 py-5 border-b border-line flex items-center justify-between gap-2.5">
        <div className="w-[42px] h-[42px] bg-black flex items-center justify-center rounded-md">
          <p className="text-white">{nodeTypeConfig[data.type]?.icon}</p>
        </div>
        <div className="flex-1">
          <h3 className="text-md font-extrabold text-slate-900">
            {nodeTypeConfig[data.type]?.label}
          </h3>
          <div className="flex-1">
            <h3 className="text-[12px] font-semibold text-slate-500 leading-none">{data.title}</h3>
            <h3 className="text-[0.8rem] font-semibold text-slate-500">
              Kiểm tra dữ liệu theo cài đặt
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleToAction}
          className="px-3 py-1.5 rounded border border-line text-sm hover:bg-slate-50"
        >
          Chuyển sang Action
        </button>
      </div>

      <div className="px-4 py-5 border-b border-line">
        <BaseTextarea
          label="Mô tả"
          value={description} // dùng local state để gõ mượt
          onChange={(val) => {
            setDescription(val) // update local state ngay
          }}
          onDebouncedChange={(val) => {
            syncSelectedNodeData({ description: val })
          }}
          debounceMs={500}
          rows={3}
        />
      </div>

      <div className="px-4 py-5">
        <ConditionBuilder root={root} onChange={handleSetRoot} />
      </div>
    </section>
  )
}
