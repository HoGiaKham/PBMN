"use client";

import { Database, GitBranch } from "lucide-react";

const nodeItems = [
  { type: "condition", title: "Condition", icon: <GitBranch /> },
  { type: "conditionGroup", title: "Group Condition (AND)", icon: <GitBranch /> },
  { type: "conditionGroup", title: "Group Condition (OR)", icon: <GitBranch /> },
  { type: "custom", title: "Tiếp tục chạy quảng cáo", icon: <Database /> },
];

export default function WorkflowSidebar() {
  const onDragStart = (event: React.DragEvent, nodeType: string, title: string) => {
    event.dataTransfer.setData("application/reactflow", JSON.stringify({ type: nodeType, title }));
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <aside className="w-[450px] border-l border-line bg-slate-50 p-4 space-y-3">
      <h2 className="font-semibold text-gray-700 mb-2">Nodes</h2>
      {nodeItems.map((item, i) => (
        <div
          key={i}
          className="flex items-center gap-2 px-3 py-2 rounded-md bg-white border border-slate-200 shadow-sm cursor-move hover:bg-slate-100"
          onDragStart={(e) => onDragStart(e, item.type, item.title)}
          draggable
        >
          {item.icon}
          <span>{item.title}</span>
        </div>
      ))}
    </aside>
  );
}
