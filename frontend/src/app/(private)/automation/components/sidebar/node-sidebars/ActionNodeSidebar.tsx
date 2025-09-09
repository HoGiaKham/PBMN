"use client"

import { BASE_LABEL_CLASS, BaseTextarea, BaseTextInput } from "@/components/common/form"
import AdvancedSelectDropdown from "@/components/common/form/AdvancedSelectDropdown"
import clsx from "clsx"
import { useReactFlow } from "reactflow"
import { useWorkflow } from "../../../WorkflowProvider"
import {
  actionOptions,
  ActionWorkflowEnum,
  MyNodeData,
  MyNodeDataTypeEnum,
  nodeTypeConfig,
} from "../../types"

export function ActionNodeSidebar({ data }: { data: MyNodeData }) {
  const { selectedNode, setSelectedNode } = useWorkflow()
  const { setNodes } = useReactFlow()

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
    // Cập nhật trong ReactFlow
    setNodes((nds) =>
      nds.map((n) => (n.id === selectedNode.id ? { ...n, data: { ...n.data, action: value } } : n)),
    )
    setSelectedNode({
      ...selectedNode,
      data: { ...selectedNode.data, [field]: value },
    })
  }

  return (
    <div className="">
      <div className="p-3 py-5 border-b border-line flex items-center gap-2.5">
        <div className="w-[42px] h-[42px] bg-black flex items-center justify-center rounded-md">
          <p className="text-white">{nodeTypeConfig[data.type]?.icon}</p>
        </div>
        <div className="flex-1">
          <h3 className="text-md font-extrabold text-slate-900">
            {nodeTypeConfig[data.type]?.label}
          </h3>
          <h3 className="text-[0.8rem] font-semibold text-slate-500">
            Thực hiện hành động theo cấu hình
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
        <AdvancedSelectDropdown<ActionWorkflowEnum>
          options={actionOptions}
          value={data.action ?? null}
          onChange={(val) => {
            handleChangeField("action", val)
          }}
          placeholder="Chọn trường"
          className="w-full"
        />
      </div>
    </div>
  )
}
