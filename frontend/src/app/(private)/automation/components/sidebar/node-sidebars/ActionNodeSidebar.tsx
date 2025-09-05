"use client"

import { MyNodeData, nodeTypeConfig } from "../../types"

export function ActionNodeSidebar({ data }: { data: MyNodeData }) {
  return (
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
    </div>
  )
}
