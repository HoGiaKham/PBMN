import { BaseEdge, EdgeLabelRenderer, EdgeProps, getSmoothStepPath } from "reactflow"
import { edgeLabelConfig, MyEdgeData, MyEdgeDataTypeEnum } from "../types"
import clsx from "clsx"

export default function AnimatedLabeledEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  data,
}: EdgeProps<MyEdgeData>) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 20,
  })

  // style cho label
  const TYPE_STYLES: Record<MyEdgeDataTypeEnum | "DEFAULT", string> = {
    [MyEdgeDataTypeEnum.TRUE]: "bg-slate-50 text-emerald-800 border-emerald-800",
    [MyEdgeDataTypeEnum.FALSE]: "bg-slate-50 text-red-900 border-red-900",
    [MyEdgeDataTypeEnum.CONTINUE]: "bg-slate-50 text-blue-900 border-blue-900",
    DEFAULT: "bg-slate-700 text-white border-slate-800",
  }

  // màu stroke/dot theo type
  const TYPE_COLORS: Record<MyEdgeDataTypeEnum | "DEFAULT", string> = {
    [MyEdgeDataTypeEnum.TRUE]: "#065f46",   // xanh ngọc đậm
    [MyEdgeDataTypeEnum.FALSE]: "#7f1d1d",  // đỏ đậm
    [MyEdgeDataTypeEnum.CONTINUE]: "#1e3a8a", // xanh dương đậm
    DEFAULT: "#334155",                     // slate
  }

  const color = TYPE_COLORS[data?.type ?? "DEFAULT"]

  return (
    <g>
      {/* line */}
      <BaseEdge
        path={edgePath}
        style={{
          stroke: color,
          strokeWidth: 2,
          ...style,
        }}
        markerEnd={markerEnd}
      />

      {/* dot animation */}
      <circle r={4} fill={color} opacity={1}>
        <animateMotion dur="5s" repeatCount="indefinite" rotate="auto" path={edgePath} />
      </circle>

      {/* label */}
      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: "none",
          }}
          className={clsx(
            "px-2 py-0.5 rounded-full text-[12px] font-semibold border shadow-sm select-none",
            TYPE_STYLES[data?.type ?? "DEFAULT"],
          )}
        >
          {!!data?.type ? edgeLabelConfig[data?.type].label : "Undefined"}
        </div>
      </EdgeLabelRenderer>
    </g>
  )
}
