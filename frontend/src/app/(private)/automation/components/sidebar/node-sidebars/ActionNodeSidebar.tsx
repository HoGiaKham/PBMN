"use client"

import AdvancedSelectDropdown from "@/components/common/form/AdvancedSelectDropdown"
import { useState } from "react"
import { useReactFlow } from "reactflow"
import { useWorkflow } from "../../../WorkflowProvider"
import {
  actionOptions,
  ActionWorkflow,
  MyNodeData,
  MyNodeDataTypeEnum,
  nodeTypeConfig,
} from "../../types"
import { BASE_LABEL_CLASS, BaseTextarea, BaseTextInput } from "@/components/common/form"
import clsx from "clsx"

export function ActionNodeSidebar({ data }: { data: MyNodeData }) {
  const { selectedNode, setSelectedNode } = useWorkflow()
  const { setNodes } = useReactFlow()
  const [actionType, setActionType] = useState<ActionWorkflow>("create_ad_new")

  const handleToggleToCondition = () => {
    if (!selectedNode) return
    // Cập nhật trong ReactFlow
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selectedNode.id
          ? { ...n, data: { ...n.data, type: MyNodeDataTypeEnum.CONDITION } }
          : n,
      ),
    )
    // Cập nhật trong workflow context
    setSelectedNode({
      ...selectedNode,
      data: { ...selectedNode.data, type: MyNodeDataTypeEnum.CONDITION },
    })
  }

  const handleChangeField = (field: keyof MyNodeData, value: any) => {
    if (!selectedNode) return
    setSelectedNode({
      ...selectedNode,
      data: { ...selectedNode.data, [field]: value },
    })
  }

  return (
    <div className="">
      <div className="p-3 border-b border-line flex items-center gap-2.5">
        <div className="w-[40px] h-[40px] bg-black flex items-center justify-center rounded-md">
          <p className="text-white scale-120">{nodeTypeConfig[data.type]?.icon}</p>
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-slate-800">
            {nodeTypeConfig[data.type]?.label}
          </h3>
        </div>

        <button
          type="button"
          onClick={handleToggleToCondition}
          className="px-3 py-1.5 rounded border border-line text-sm hover:bg-slate-50"
        >
          Chuyển sang Condition
        </button>
      </div>
      <div className="p-3">
        <BaseTextInput
          label="Tiêu đề"
          value={data.title ?? ""}
          onChange={(val) => {
            handleChangeField("title", val)
          }}
          className="mb-3"
        />
        <BaseTextarea
          label="Mô tả"
          value={data.description ?? ""}
          onChange={(val) => {
            handleChangeField("description", val)
          }}
          className="mb-3"
          rows={3}
        />
        <label className={clsx(BASE_LABEL_CLASS, "mb-1")}>Hành động</label>
        <AdvancedSelectDropdown<ActionWorkflow>
          options={actionOptions}
          value={actionType}
          onChange={(val) => {
            setActionType(val)
          }}
          placeholder="Chọn trường"
          className="w-full"
        />
      </div>
    </div>
  )
}
