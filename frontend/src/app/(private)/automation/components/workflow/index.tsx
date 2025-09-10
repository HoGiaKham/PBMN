"use client"

import { MouseEvent, useCallback, useEffect, useMemo } from "react"
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  Edge,
  Node,
  useEdgesState,
  useNodesState,
} from "reactflow"
import "reactflow/dist/style.css"
import { useWorkflow } from "../../WorkflowProvider"
import {
  MyEdgeData,
  MyEdgeDataTypeEnum,
  MyNodeData,
  MyNodeDataTypeEnum,
} from "@/features/workflow/types"
import CardNode from "./CardNode"
import RootNode from "./RootNode"
import AnimatedLabeledEdge from "./AnimatedLabeledEdge"

export const initialNodes = [
  {
    id: `${Date.now()}`,
    type: "root",
    position: { x: 250, y: 0 },
    data: {
      title: "Initializing",
      subtitle: "Initializing for Automation",
      type: MyNodeDataTypeEnum.ROOT,
    } as MyNodeData,
  },
]

function FlowCanvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState<MyNodeData>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<MyEdgeData>([])
  const {
    selectedWorkflow,
    setIsSidebarOpen,
    selectedNode,
    setSelectedNode,
    selectedEdge,
    setSelectedEdge,
  } = useWorkflow()

  // Sự kiện kéo edge (dây nối giữa các node)
  const onConnect = useCallback(
    (params: any) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            type: "animatedLabeled",
            data: { type: MyEdgeDataTypeEnum.CONTINUE },
          },
          eds,
        ),
      ),
    [setEdges],
  )

  // Sự kiện thêm node
  const handleAddNode = useCallback(
    (sourceId: string, handleId?: string) => {
      const newId = `${Date.now()}`
      const newNode = {
        id: newId,
        type: MyNodeDataTypeEnum.ACTION,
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
    (node: Node<MyNodeData>) => {
      setSelectedEdge(null)
      setSelectedNode(node)
      setIsSidebarOpen(true)
    },
    [setSelectedEdge, setSelectedNode, setIsSidebarOpen],
  )

  // Sự kiện chọn edge
  const handleSelectEdge = useCallback(
    (evt: MouseEvent<Element>, edge: Edge<MyEdgeData>) => {
      evt.stopPropagation()
      setSelectedEdge(edge)
    },
    [setSelectedEdge],
  )

  const nodeTypes = useMemo(
    () => ({
      root: (props: any) => (
        <RootNode {...props} onAddNode={handleAddNode} onSelect={handleSelectNode} />
      ),
      action: (props: any) => (
        <CardNode {...props} onAddNode={handleAddNode} onSelect={handleSelectNode} />
      ),
    }),
    [handleAddNode, handleSelectNode],
  )

  const edgeTypes = useMemo(() => {
    return {
      animatedLabeled: AnimatedLabeledEdge,
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Delete" && selectedEdge) {
        setEdges((eds) => eds.filter((ed) => ed.id !== selectedEdge.id))
        setSelectedEdge(null)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [selectedEdge, setEdges, setSelectedEdge])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Delete") {
        if (selectedEdge) {
          // Xóa edge
          setEdges((eds) => eds.filter((ed) => ed.id !== selectedEdge.id))
          setSelectedEdge(null)
        }
        if (selectedNode) {
          // Xóa node
          setNodes((nds) => nds.filter((nd) => nd.id !== selectedNode.id))
          setEdges((eds) =>
            eds.filter((ed) => ed.source !== selectedNode.id && ed.target !== selectedNode.id),
          )
          setSelectedNode(null)
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [selectedEdge, selectedNode, setEdges, setNodes, setSelectedEdge, setSelectedNode])

  useEffect(() => {
    if (selectedWorkflow) {
      setNodes(selectedWorkflow.nodes || [])
      setEdges(selectedWorkflow.edges || [])
    } else {
      setNodes(initialNodes)
      setEdges([])
    }
  }, [selectedWorkflow, setNodes, setEdges])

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
        fitViewOptions={{ padding: 0.2, maxZoom: 0.8 }}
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
