"use client"

import { BASE_LABEL_CLASS, BaseTextarea } from "@/components/common/form"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import clsx from "clsx"
import { useReactFlow } from "reactflow"
import { useWorkflow } from "../../../WorkflowProvider"
import {
  actionOptions,
  MyNodeDataTypeEnum,
  nodeTypeConfig,
  type ActionWorkflowEnum,
  type MyNodeData,
} from "@/features/workflow/types"
import { useEffect, useState } from "react"

export function ActionNodeSidebar({ data }: { data: MyNodeData }) {
  const { selectedNode, setSelectedNode } = useWorkflow()
  const { setNodes } = useReactFlow()

  // state cục bộ
  const [localDescription, setLocalDescription] = useState(data.description ?? "")
  const [localAction, setLocalAction] = useState<ActionWorkflowEnum | null>(data.action ?? null)

  // Khi chọn node khác → đồng bộ state cục bộ lại
  useEffect(() => {
    setLocalDescription(data.description ?? "")
    setLocalAction(data.action ?? null)
  }, [data.description, data.action])

  const handleToggleToCondition = () => {
    if (!selectedNode) return
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selectedNode.id
          ? { ...n, data: { ...n.data, type: MyNodeDataTypeEnum.CONDITION } }
          : n,
      ),
    )
    setSelectedNode({
      ...selectedNode,
      data: { ...selectedNode.data, type: MyNodeDataTypeEnum.CONDITION },
    })
  }

  const handleChangeField = (field: keyof MyNodeData, value: any) => {
    if (!selectedNode) return
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selectedNode.id ? { ...n, data: { ...n.data, [field]: value } } : n,
      ),
    )
    setSelectedNode({
      ...selectedNode,
      data: { ...selectedNode.data, [field]: value },
    })
  }

  // debounce update ReactFlow khi localDescription thay đổi
  useEffect(() => {
    const handler = setTimeout(() => {
      if (localDescription !== data.description) {
        handleChangeField("description", localDescription)
      }
    }, 500)
    return () => clearTimeout(handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localDescription])

  // sync ngay khi đổi action
  useEffect(() => {
    if (localAction !== data.action) {
      handleChangeField("action", localAction)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localAction])

  return (
    <div>
      <div className="px-4 py-5 border-b border-line flex items-center gap-2.5">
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

      <div className="px-4 py-5">
        <BaseTextarea
          label="Mô tả"
          value={localDescription}
          onChange={(val) => setLocalDescription(val)}
          className="mb-3"
          rows={3}
        />

        <label className={clsx(BASE_LABEL_CLASS, "mb-1")}>Hành động</label>
        <AdvancedSelectDropdown<ActionWorkflowEnum>
          options={actionOptions}
          value={localAction}
          onChange={(val) => setLocalAction(val)}
          placeholder="Chọn hành động"
          className="w-full"
        />
      </div>
    </div>
  )
}
