"use client"

import { Fragment } from "react"
import type { WorkflowAdEvent } from "@/features/workflow-logs/types"

export default function AdEventLogModalContent({
  event,
  logs,
}: {
  event: WorkflowAdEvent | null
  logs: any[]
}) {
  if (!event) return <div className="p-3 text-sm text-slate-500">Không có dữ liệu.</div>

  if (!logs?.length) {
    return <div className="p-3 text-sm text-slate-500">Không có traversal logs.</div>
  }

  return (
    <div className="max-h-[70vh] min-w-[40vw] custom-scrollbar overflow-auto p-3 space-y-3">
      <p>
        ID: Ad {event.adId} • #{event.id}
      </p>
      {logs.map((log, idx) => (
        <div key={idx} className="rounded border border-slate-200">
          <div className="flex items-center justify-between bg-slate-50 px-3 py-2">
            <div className="text-sm">
              <span className="font-medium">{String(log.type || "").toUpperCase()}</span>{" "}
              <span className="text-slate-500">• nodeId:</span>{" "}
              <span className="font-mono">{log.nodeId}</span>{" "}
              <span className="ml-2 text-slate-500">• result:</span>{" "}
              <span
                className={`font-semibold ${log.result ? "text-emerald-600" : "text-rose-600"}`}
              >
                {String(log.result).toUpperCase()}
              </span>
              {log.timestamp && (
                <span className="ml-2 text-slate-500">
                  • {new Date(log.timestamp).toLocaleString()}
                </span>
              )}
            </div>
          </div>

          <div className="p-3">
            {log.type === "condition" ? (
              <EvalTreeView node={log.evalTree} />
            ) : (
              <pre className="text-xs text-slate-700 whitespace-pre-wrap">
                {JSON.stringify(log, null, 2)}
              </pre>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------- Render cây evalTree: group/leaf đệ quy ---------- */
function EvalTreeView({ node, depth = 0 }: { node: any; depth?: number }) {
  if (!node) return null
  const pad = depth > 0 ? `pl-${Math.min(depth * 4, 12)}` : ""

  if (node.kind === "group") {
    return (
      <div
        className={`border-l ${depth ? "border-slate-200" : "border-transparent"} ${pad} space-y-2`}
      >
        <div className="text-sm">
          <span className="rounded bg-slate-100 px-2 py-0.5 mr-2 font-mono">GROUP</span>
          <span className="text-slate-600">logic:</span>{" "}
          <span className="font-semibold">{node.logic}</span>{" "}
          <span className="ml-2 text-slate-600">result:</span>{" "}
          <span className={`font-semibold ${node.result ? "text-emerald-600" : "text-rose-600"}`}>
            {String(node.result).toUpperCase()}
          </span>
        </div>
        <div className="space-y-2">
          {Array.isArray(node.children) &&
            node.children.map((c: any, i: number) => (
              <Fragment key={i}>
                <EvalTreeView node={c} depth={depth + 1} />
              </Fragment>
            ))}
        </div>
      </div>
    )
  }

  // leaf
  return (
    <div className={`border-l ${depth ? "border-slate-200" : "border-transparent"} ${pad}`}>
      <div className="rounded bg-white p-2 text-xs leading-5">
        <div>
          <span className="rounded bg-amber-50 px-2 py-0.5 mr-2 font-mono">LEAF</span>
          <span className="text-slate-600">key:</span> <span className="font-mono">{node.key}</span>
        </div>
        <div className="mt-1 grid grid-cols-1 md:grid-cols-2 gap-x-6">
          <div>
            <span className="text-slate-600">operator:</span>{" "}
            <span className="font-mono">{node.operator}</span>
          </div>
          <div>
            <span className="text-slate-600">expected:</span>{" "}
            <span className="font-mono">{String(node.expectedValue)}</span>
          </div>
          {"actualValue" in node && (
            <div className="md:col-span-2">
              <span className="text-slate-600">actual:</span>{" "}
              <span className="font-mono break-all">
                {typeof node.actualValue === "object"
                  ? JSON.stringify(node.actualValue)
                  : String(node.actualValue)}
              </span>
            </div>
          )}
          <div className="md:col-span-2">
            <span className="text-slate-600">result:</span>{" "}
            <span className={`font-semibold ${node.result ? "text-emerald-600" : "text-rose-600"}`}>
              {String(node.result).toUpperCase()}
            </span>
            {node.error && <span className="ml-2 text-rose-600">• error: {node.error}</span>}
          </div>
        </div>
      </div>
    </div>
  )
}
