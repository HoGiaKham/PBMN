"use client"

import { MouseEvent, useCallback, useMemo } from "react"
import ReactFlow, {
  Background,
  Controls,
  Edge,
  Node,
  addEdge,
  useEdgesState,
  useNodesState,
} from "reactflow"
import "reactflow/dist/style.css"
import { useWorkflow } from "../../WorkflowProvider"
import { edgeTypes, MyEdgeData, MyEdgeDataTypeEnum, MyNodeData, MyNodeDataTypeEnum } from "../types"
import CardNode from "./CardNode"
import ConditionNode from "./ConditionNode"

const initialNodes = [
  {
    id: "1",
    type: "card",
    position: { x: 250, y: 0 },
    data: {
      title: "User Initializing",
      subtitle: "Initializing for Automation",
      type: MyNodeDataTypeEnum.ACTION,
    } as MyNodeData,
  },
]

function FlowCanvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState<MyNodeData>(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState<MyEdgeData>([])
  const { setSelectedNode, setSelectedEdge } = useWorkflow()

  //
  const onConnect = useCallback(
    (params: any) => setEdges((eds) => addEdge({ ...params, type: "animated" }, eds)),
    [setEdges],
  )

  // Sự kiện thêm node
  const handleAddNode = useCallback(
    (sourceId: string, handleId?: string) => {
      const newId = `${Date.now()}`
      const newNode = {
        id: newId,
        type: "card",
        position: { x: Math.random() * 400, y: Math.random() * 400 },
        data: {
          type: MyNodeDataTypeEnum.CONDITION,
        } as MyNodeData,
      }
      setNodes((nds) => nds.concat(newNode))
      setEdges((eds) =>
        eds.concat({
          id: `e${sourceId}-${newId}`,
          source: sourceId,
          sourceHandle: handleId,
          target: newId,
          type: "animatedLabeled",
          data: { type: MyEdgeDataTypeEnum.CONTINUE },
        }),
      )
    },
    [setEdges, setNodes],
  )

  // Sự kiện chọn node
  const handleSelectNode = useCallback(
    (node: Node) => {
      setSelectedEdge(null)
      setSelectedNode(node)
    },
    [setSelectedEdge, setSelectedNode],
  )

  // Sự kiện chọn edge
  const handleSelectEdge = useCallback(
    (evt: MouseEvent<Element>, edge: Edge<MyEdgeData>) => {
      evt.stopPropagation()
      setSelectedNode(null)
      setSelectedEdge(edge)
    },
    [setSelectedEdge, setSelectedNode],
  )

  const nodeTypes = useMemo(
    () => ({
      card: (props: any) => (
        <CardNode {...props} onAddNode={handleAddNode} onSelect={handleSelectNode} />
      ),
      condition: ConditionNode,
    }),
    [handleAddNode, handleSelectNode],
  )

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
        onEdgeClick={handleSelectEdge}
        fitView
        fitViewOptions={{ padding: 0.2, maxZoom: 1.1 }}
        proOptions={{ hideAttribution: true }}
      >
        <Controls />
        <Background />
      </ReactFlow>
    </div>
  )
}

export default function Workflow() {
  return (
    <div className="flex-1 h-full">
      <FlowCanvas />
    </div>
  )
}
