"use client"

import { useReactFlow } from "reactflow"
import { useWorkflow } from "../../WorkflowProvider"
import ConditionBuilder from "./ConditionBuilder"
import { MyNodeData, nodeTypeConfig } from "../types"
import { useMemo, useState } from "react"
import { ConditionGroup } from "../types"

export default function NodeSidebar() {
  const { selectedNode, setSelectedNode } = useWorkflow()
  const { setNodes } = useReactFlow()

  const data: MyNodeData = useMemo(() => selectedNode?.data || ({} as MyNodeData), [selectedNode])

  const [root, setRoot] = useState<ConditionGroup>(
    (data.condition || {
      id: "root",
      type: "group",
      logic: "AND",
      children: [],
    }) as ConditionGroup,
  )

  const handleSave = () => {
    if (!selectedNode) return
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selectedNode.id ? { ...n, data: { ...n.data, condition: root } } : n,
      ),
    )
    setSelectedNode({ ...selectedNode, data: { ...selectedNode.data, condition: root } })
  }

  return (
    <>
      <div className="p-3 border-b border-line flex items-center gap-2.5">
        <div className="w-[60px] h-[60px] border border-line flex items-center justify-center rounded-md">
          <p className="scale-150">{nodeTypeConfig[data.type]?.icon}</p>
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-slate-800">
            {nodeTypeConfig[data.type]?.label}
          </h3>
          <h3 className="text-[12px] font-semibold text-slate-500 leading-none">{data.title}</h3>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="px-3 py-1.5 rounded bg-blue-600 text-white text-sm"
        >
          Save
        </button>
      </div>

      <div className="p-3 bg-white">
        <ConditionBuilder root={root} onChange={setRoot} />
      </div>
    </>
  )
}
