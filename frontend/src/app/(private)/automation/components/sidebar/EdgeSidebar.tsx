"use client"

import { useReactFlow } from "reactflow"
import { useWorkflow } from "../../WorkflowProvider"
import { MyEdgeDataTypeEnum } from "../types"
import { useState } from "react"
import AdvancedSelectDropdown from "@/components/common/form/AdvancedSelectDropdown"

const EDGE_OPTIONS = [
  { label: "True", value: MyEdgeDataTypeEnum.TRUE },
  { label: "False", value: MyEdgeDataTypeEnum.FALSE },
  { label: "Continue", value: MyEdgeDataTypeEnum.CONTINUE },
]

export default function EdgeSidebar() {
  const { selectedEdge, setSelectedEdge } = useWorkflow()
  const { setEdges } = useReactFlow()

  // const [edgeType, handleChangeType] = useState<MyEdgeDataTypeEnum>(
  //   (selectedEdge?.data?.type as MyEdgeDataTypeEnum) ?? MyEdgeDataTypeEnum.CONTINUE,
  // )

  const handleChangeType = (edgeType: MyEdgeDataTypeEnum) => {
    if (!selectedEdge) return
    setEdges((eds) =>
      eds.map((e) =>
        e.id === selectedEdge.id ? { ...e, data: { ...e.data, type: edgeType } } : e,
      ),
    )
    setSelectedEdge({
      ...selectedEdge,
      data: { ...selectedEdge.data, type: edgeType },
    })
  }

  return (
    <section>
      <div className="p-3 border-b border-line">
        <h3 className="text-sm font-semibold text-slate-800">Edge</h3>
        <p className="text-xs text-slate-500">{selectedEdge?.id}</p>
      </div>

      <div className="p-3 space-y-2">
        <label className="text-xs text-slate-600">Loại Edge:</label>
        <AdvancedSelectDropdown<MyEdgeDataTypeEnum>
          options={EDGE_OPTIONS}
          value={selectedEdge?.data?.type ?? null}
          onChange={handleChangeType}
          placeholder="Chọn loại edge"
          className="w-full"
        />
      </div>
    </section>
  )
}
