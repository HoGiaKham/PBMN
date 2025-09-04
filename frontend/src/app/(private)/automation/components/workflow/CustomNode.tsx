import { memo } from "react";
import { Handle, Position } from "reactflow";

function CustomNode({ data }: any) {
  return (
    <div className="rounded-lg border border-slate-300 bg-white shadow-sm w-64 text-sm font-medium overflow-hidden">
      {/* Header */}
      <div className="drag-handle cursor-move px-3 py-2 bg-slate-50 border-b font-semibold text-gray-700">
        {data.title}
      </div>

      {/* Body */}
      <div className="p-3 space-y-1 text-gray-600 text-xs">
        {data.fields?.map((f: any, i: number) => (
          <div key={i} className="flex">
            <span className="w-20">{f.label}:</span>
            <span className="font-medium">{f.value}</span>
          </div>
        ))}
      </div>

      {/* Connection points */}
      <Handle type="target" position={Position.Top} className="!bg-slate-400" />
      <Handle type="source" position={Position.Bottom} className="!bg-slate-400" />
    </div>
  );
}

export default memo(CustomNode);
