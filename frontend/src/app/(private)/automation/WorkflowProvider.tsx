"use client"

import { getColumnGroupsWithColumns } from "@/features/table-config/services/table-config-service"
import { ColumnGroup } from "@/features/table-config/types"
import { createContext, ReactNode, useContext, useEffect, useState } from "react"
import { Edge, Node } from "reactflow"
import { MyEdgeData, MyNodeData } from "@/features/workflow/types"
import { Workflow } from "@/features/workflow/types"
import { getWorkflows } from "@/features/workflow/services/workflow.service"
import { useRouter, useSearchParams } from "next/navigation"

type WorkflowContextType = {
  groups: ColumnGroup[]
  loading: boolean
  error: string | null
  refresh: () => void

  workflows: Workflow[]
  loadingWorkflows: boolean
  refreshWorkflows: () => void

  selectedWorkflow: Workflow | null
  setSelectedWorkflow: (wf: Workflow | null) => void

  selectedNode: Node<MyNodeData> | null
  setSelectedNode: (node: Node<MyNodeData> | null) => void

  selectedEdge: Edge<MyEdgeData> | null
  setSelectedEdge: (edge: Edge<MyEdgeData> | null) => void

  isSidebarOpen: boolean
  setIsSidebarOpen: (value: boolean) => void
}

const WorkflowContext = createContext<WorkflowContextType | undefined>(undefined)

export function WorkflowProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<ColumnGroup[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedNode, setSelectedNode] = useState<Node<MyNodeData> | null>(null)
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [loadingWorkflows, setLoadingWorkflows] = useState(false)
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null)
  const [selectedEdge, setSelectedEdge] = useState<Edge<MyEdgeData> | null>(null)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  const router = useRouter()
  const searchParams = useSearchParams()

  const fetchWorkflows = async () => {
    setLoadingWorkflows(true)
    try {
      const res = await getWorkflows()
      setWorkflows(res)
      const idParam = searchParams.get("id")
      if (idParam) {
        const wf = res.find((w) => w.id === Number(idParam)) || null
        setSelectedWorkflow(wf)
      } else if (res.length > 0) {
        setSelectedWorkflow(res[0])
      }
    } catch (err) {
      console.error(err)
      setError("Không thể tải danh sách workflow")
    } finally {
      setLoadingWorkflows(false)
    }
  }

  const fetchGroups = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await getColumnGroupsWithColumns({ withColumns: true, enableWorkflow: true })
      setGroups(res)
    } catch (err) {
      console.error(err)
      setError("Không thể tải dữ liệu nhóm cột")
    } finally {
      setLoading(false)
    }
  }

  // Load dữ liệu ban đầu
  useEffect(() => {
    fetchWorkflows()
    fetchGroups()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Khi workflows đã load, check query param để set workflow mặc định
  useEffect(() => {
    if (workflows.length === 0) return

    const idParam = searchParams.get("id")
    if (idParam) {
      const wf = workflows.find((w) => w.id === Number(idParam)) || null
      setSelectedWorkflow(wf)
    }
  }, [workflows, searchParams])

  // Khi selectedWorkflow thay đổi, update query param
  useEffect(() => {
    if (selectedWorkflow) {
      router.replace(`?id=${selectedWorkflow.id}`)
    } else {
      router.replace("?") // clear query
    }
  }, [selectedWorkflow, router])

  return (
    <WorkflowContext.Provider
      value={{
        groups,
        loading,
        error,
        refresh: fetchGroups,

        workflows,
        loadingWorkflows,
        refreshWorkflows: fetchWorkflows,

        selectedWorkflow,
        setSelectedWorkflow,

        selectedNode,
        setSelectedNode,

        selectedEdge,
        setSelectedEdge,

        isSidebarOpen,
        setIsSidebarOpen,
      }}
    >
      {children}
    </WorkflowContext.Provider>
  )
}

export function useWorkflow() {
  const ctx = useContext(WorkflowContext)
  if (!ctx) throw new Error("useWorkflow must be used within WorkflowProvider")
  return ctx
}
