import React from "react";
import {
  BaseEdge,
  EdgeProps,
  EdgeLabelRenderer,
  getBezierPath,
} from "reactflow";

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
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  return (
    <g>
      {/* line */}
      <BaseEdge
        path={edgePath}
        style={{
          stroke: data?.strokeColor || "#CBD5E1",
          strokeWidth: 2,
          ...style,
        }}
        markerEnd={markerEnd}
      />

      {/* dot animation */}
      <circle r={3} fill={data?.dotColor || "#2563eb"} opacity={0.9}>
        <animateMotion
          dur="3s"
          repeatCount="indefinite"
          rotate="auto"
          path={edgePath}
        />
      </circle>

      {/* label */}
      {data?.label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "none",
            }}
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-medium shadow-sm border 
              ${data?.color || "bg-white text-slate-700 border-slate-300"}`}
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  );
}
