"use client";

import React, { useCallback, useRef } from "react";
import ReactFlow, {
  Background,
  Controls,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from "reactflow";
import "reactflow/dist/style.css";
import AnimatedLabeledEdge from "./AnimatedEdge";
import CardNode from "./CardNode";
import ConditionGroupNode from "./ConditionGroupNode";
import ConditionNode from "./ConditionNode";
import CustomNode from "./CustomNode";
import DotNode from "./DotNode";
import LabeledEdge from "./LabeledEdge";

const nodeTypes = {
  custom: CustomNode,
  condition: ConditionNode,
  dot: DotNode,
  card: CardNode,
  conditionGroup: ConditionGroupNode,
};
const edgeTypes = {
  animatedLabeled: AnimatedLabeledEdge,
  labeled: LabeledEdge
};

let id = 1;
const getId = () => `${id++}`;

const initialNodes = [
  {
    id: "1",
    type: "card",
    position: { x: 250, y: 0 },
    data: {
      title: "User Initializing",
      subtitle: "Initializing for Automation",
      metrics: [],
    },
  },
  {
    id: "2",
    type: "card",
    position: { x: 50, y: 150 },
    data: {
      title: "Data Collection",
      subtitle: "Gathering Data Connected",
      metrics: [
        { value: 11, color: "bg-slate-100 text-slate-800" },
        { value: 27, color: "bg-green-100 text-green-600" },
        { value: 41, color: "bg-slate-100 text-slate-800" },
        { value: 72, color: "bg-violet-100 text-violet-600" },
      ],
    },
  },
  {
    id: "3",
    type: "card",
    position: { x: 400, y: 150 },
    data: {
      title: "Trigger Automation",
      subtitle: "Workflows on Triggers",
      metrics: [
        { value: 11 },
        { value: 27, color: "bg-green-100 text-green-600" },
        { value: 41 },
        { value: 72, color: "bg-violet-100 text-violet-600" },
      ],
    },
  },
];

const initialEdges = [
  {
    id: "e1-2",
    source: "1",
    target: "2",
    type: "animatedLabeled",
    data: { label: "Initialize Data", color: "bg-blue-100 text-blue-600" },
  },
  {
    id: "e1-3",
    source: "1",
    target: "3",
    type: "animatedLabeled",
    data: { label: "Setup Automation", color: "bg-green-100 text-green-600" },
  },
  {
    id: "e2-4",
    source: "2",
    target: "4",
    type: "animatedLabeled",
    data: { label: "Execute Triggered", color: "bg-orange-100 text-orange-600" },
  },
];

function FlowCanvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState<any>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const lastNodeRef = useRef<string | null>(null);

  const { project } = useReactFlow();

  const onConnect = useCallback(
    (params: any) => setEdges((eds) => addEdge({ ...params, type: "animated" }, eds)),
    [setEdges]
  );

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const data = event.dataTransfer.getData("application/reactflow");
      if (!data) return;

      const { type, title } = JSON.parse(data);

      // chuyển vị trí chuột sang tọa độ của ReactFlow
      const position = project({ x: event.clientX, y: event.clientY });

      const newNodeId = getId();
      const newNode: any = {
        id: newNodeId,
        type,
        position,
        data:
          type === "condition"
            ? { expression: "x > 5" }
            : { title, fields: [{ label: "New", value: "Node" }] },
        dragHandle: ".drag-handle",
      };

      setNodes((nds) => nds.concat(newNode));

      // tạo edge nối
      if (lastNodeRef.current) {
        setEdges((eds) =>
          eds.concat({
            id: `e${lastNodeRef.current}-${newNodeId}`,
            source: lastNodeRef.current,
            target: newNodeId,
            type: "animated",
          } as any)
        );
      } else {
        setEdges((eds) =>
          eds.concat({
            id: `estart-${newNodeId}`,
            source: "start",
            target: newNodeId,
            type: "animated",
          })
        );
      }

      lastNodeRef.current = newNodeId;
    },
    [setNodes, setEdges, project]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  return (
    <div className="flex-1 h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onDrop={onDrop}
        onDragOver={onDragOver}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Controls />
        <Background />
      </ReactFlow>
    </div>
  );
}

export default function Workflow() {
  return (
    <div className="flex-1 h-full">
      <FlowCanvas />
    </div>
  );
}
