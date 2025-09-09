"use client"

import { useCallback, useEffect, useState } from "react"
import { useReactFlow } from "reactflow"
import { useWorkflow } from "../../../WorkflowProvider"
import {
  Condition,
  ConditionGroup,
  MyNodeData,
  MyNodeDataTypeEnum,
  nodeTypeConfig,
} from "../../types"
import ConditionBuilder from "../condition-builder/ConditionBuilder"
import { BaseTextarea } from "@/components/common/form"

export function ConditionNodeSidebar({ data }: { data: MyNodeData }) {
  const { selectedNode, setSelectedNode } = useWorkflow()
  const { setNodes } = useReactFlow()
  const [root, setRoot] = useState<ConditionGroup | Condition | undefined>(data.condition)

  // Khi prop data thay đổi từ ngoài (chọn node khác/ load workflow), đồng bộ về local root
  useEffect(() => {
    setRoot(selectedNode?.data?.condition)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNode?.id])

  // Helper cập nhật đồng bộ cả nodes và selectedNode
  const syncSelectedNodeData = useCallback(
    (patch: Partial<MyNodeData>) => {
      if (!selectedNode) return
      // Cập nhật vào graph nodes
      setNodes((nds) =>
        nds.map((n) => (n.id === selectedNode.id ? { ...n, data: { ...n.data, ...patch } } : n)),
      )
      const nextSelected = { ...selectedNode, data: { ...selectedNode.data, ...patch } }
      setSelectedNode(nextSelected)
    },
    [selectedNode, setNodes, setSelectedNode],
  )

  // >>> HÀM SET ROOT TỰ ĐỘNG ĐẨY LÊN GRAPH + SELECTED NODE <<<
  const handleSetRoot = useCallback(
    (nextRoot: ConditionGroup | Condition | undefined) => {
      setRoot(nextRoot) // local state cho UI/ConditionBuilder
      syncSelectedNodeData({ condition: nextRoot }) // đồng bộ graph + sidebar selection
    },
    [syncSelectedNodeData],
  )

  // Toggle sang ACTION và cũng sync ngay
  const handleToggleToAction = () => {
    syncSelectedNodeData({ type: MyNodeDataTypeEnum.ACTION })
  }

  const handleChangeField = (field: keyof MyNodeData, value: any) => {
    if (!selectedNode) return

    // Cập nhật trong ReactFlow
    setNodes((nds) =>
      nds.map((n) => (n.id === selectedNode.id ? { ...n, data: { ...n.data, [field]: value } } : n)),
    )
    setSelectedNode({
      ...selectedNode,
      data: { ...selectedNode.data, [field]: value },
    })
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
            <h3 className="text-[12px] font-semibold text-slate-500 leading-none">
              {data.title}
            </h3>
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
        <div className="">
          <BaseTextarea
            label="Mô tả"
            value={data.description ?? ""}
            onDebouncedChange={(val) => {
              handleChangeField("description", val)
            }}
            debounceMs={500}
            rows={3}
          />
        </div>
      </div>
      <div className="px-4 py-5">
        {/* Thay onChange={setRoot} bằng onChange={handleSetRoot} */}
        <ConditionBuilder root={root} onChange={handleSetRoot} />
      </div>

    </section>
  )
}
