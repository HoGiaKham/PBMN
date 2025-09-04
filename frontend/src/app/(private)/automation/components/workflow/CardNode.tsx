import { memo } from "react";
import { Handle, Position } from "reactflow";

function CardNode({ data }: any) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm w-72 overflow-hidden">
      {/* Title + Subtitle */}
      <div className="px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-800">
          {data.title || "Untitled"}
        </h3>
        {data.subtitle && (
          <p className="text-xs text-slate-500 mt-0.5">{data.subtitle}</p>
        )}
      </div>

      {/* Metrics */}
      {data.metrics && data.metrics.length > 0 && (
        <div className="flex flex-wrap gap-1 px-3 pb-3">
          {data.metrics.map((m: any, i: number) => (
            <span
              key={i}
              className={`px-2 py-0.5 text-[11px] rounded-md font-medium ${
                m.color || "bg-slate-100 text-slate-700"
              }`}
            >
              {m.value}
            </span>
          ))}
        </div>
      )}

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-slate-400"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-slate-400"
      />
    </div>
  );
}

export default memo(CardNode);
