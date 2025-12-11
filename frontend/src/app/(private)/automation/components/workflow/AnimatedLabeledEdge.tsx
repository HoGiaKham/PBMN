"use client"

import {
  BaseEdge,
  EdgeLabelRenderer,
  type EdgeProps,
  getSmoothStepPath,
  useReactFlow,
} from "reactflow"
import { edgeLabelConfig, MyEdgeDataTypeEnum, type MyEdgeData } from "@/features/workflow/types"
import clsx from "clsx"

type AnimatedLabeledEdgeProps = EdgeProps<MyEdgeData>

export default function AnimatedLabeledEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  data,
}: AnimatedLabeledEdgeProps) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 10,
  })

  const { setEdges } = useReactFlow()

  const TYPE_STYLES: Record<MyEdgeDataTypeEnum | "DEFAULT", string> = {
    [MyEdgeDataTypeEnum.TRUE]: "bg-white text-emerald-800 border-emerald-800",
    [MyEdgeDataTypeEnum.FALSE]: "bg-white text-red-900 border-red-900",
    [MyEdgeDataTypeEnum.CONTINUE]: "bg-white text-blue-900 border-blue-900",
    DEFAULT: "bg-slate-700 text-white border-slate-800",
  }

  const TYPE_COLORS: Record<MyEdgeDataTypeEnum | "DEFAULT", string> = {
    [MyEdgeDataTypeEnum.TRUE]: "#065f46",
    [MyEdgeDataTypeEnum.FALSE]: "#7f1d1d",
    [MyEdgeDataTypeEnum.CONTINUE]: "#1e3a8a",
    DEFAULT: "#334155",
  }

  const currentType = data?.type ?? MyEdgeDataTypeEnum.CONTINUE
  const color = TYPE_COLORS[currentType]

  const handleToggleType = () => {
    const TYPE_ORDER: MyEdgeDataTypeEnum[] = [
      MyEdgeDataTypeEnum.CONTINUE,
      MyEdgeDataTypeEnum.TRUE,
      MyEdgeDataTypeEnum.FALSE,
    ]
    const idx = TYPE_ORDER.indexOf(currentType)
    const nextType = TYPE_ORDER[(idx + 1) % TYPE_ORDER.length]

    setEdges((eds) =>
      eds.map((e) => (e.id === id ? { ...e, data: { ...e.data, type: nextType } } : e)),
    )
  }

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

      {/* label (toggle next type on click) */}
      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: "all",
          }}
        >
          <button
            type="button"
            onClick={handleToggleType}
            className={clsx(
              "px-2.5 py-1 rounded-full text-[0.825rem] font-semibold border-2 shadow-sm select-none",
              TYPE_STYLES[currentType ?? "DEFAULT"],
            )}
          >
            {edgeLabelConfig[currentType]?.label ?? "Undefined"}
          </button>
        </div>
      </EdgeLabelRenderer>
    </g>
  )
}
