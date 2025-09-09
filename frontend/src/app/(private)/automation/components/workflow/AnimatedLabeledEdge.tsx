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
  
  const TYPE_STYLES: Record<MyEdgeDataTypeEnum | "DEFAULT", string> = {
    [MyEdgeDataTypeEnum.TRUE]: "bg-emerald-800 text-white border-emerald-800",
    [MyEdgeDataTypeEnum.FALSE]: "bg-red-900 text-white border-red-900",
    [MyEdgeDataTypeEnum.CONTINUE]: "bg-blue-900 text-white border-blue-900",
    DEFAULT: "bg-slate-700 text-white border-slate-800",
  };

  return (
    <g>
      {/* line */}
      <BaseEdge
        path={edgePath}
        style={{
          stroke: "#002366",
          strokeWidth: 2,
          ...style,
        }}
        markerEnd={markerEnd}
      />

      {/* dot animation */}
      <circle r={5} fill={"#002366"} opacity={1}>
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
            // base
            "px-1.5 py-0.5 rounded-full text-[10px] font-semibold border shadow-sm select-none",
            TYPE_STYLES[data?.type ?? "DEFAULT"]
          )}
        >
          {!!data?.type ? edgeLabelConfig[data?.type].label : "Underfined"}
        </div>
      </EdgeLabelRenderer>
    </g >
  )
}
