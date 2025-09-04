import { BaseEdge, EdgeLabelRenderer, EdgeProps, getSmoothStepPath } from "reactflow"
import { edgeLabelConfig, MyEdgeData } from "../types"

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
        <animateMotion dur="3s" repeatCount="indefinite" rotate="auto" path={edgePath} />
      </circle>

      {/* label */}
      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: "none",
          }}
          className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium border-1 !border-primary bg-primary-bg text-slate-700`}
        >
          {!!data?.type ? edgeLabelConfig[data?.type].label : "Underfined"}
        </div>
      </EdgeLabelRenderer>
    </g>
  )
}
