"use client"

import { getColumnGroupsWithColumns } from "@/features/table-config/services/table-config-service"
import type { ColumnGroup } from "@/features/table-config/types"
import { getWorkflows } from "@/features/workflow/services/workflow.service"
import type { MyEdgeData, MyNodeData, Workflow } from "@/features/workflow/types"
import { useRouter, useSearchParams } from "next/navigation"
import {
  createContext,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useContext,
  useEffect,
  useState,
} from "react"
import type { Edge, Node } from "reactflow"

type WorkflowContextType = {
  groups: ColumnGroup[]
  loading: boolean
  error: string | null
  refresh: () => void

  workflows: Workflow[]
  loadingWorkflows: boolean
  refreshWorkflows: () => void

  selectedWorkflow: Workflow | null
  setSelectedWorkflow: Dispatch<SetStateAction<Workflow | null>>

  selectedNode: Node<MyNodeData> | null
  setSelectedNode: Dispatch<SetStateAction<Node<MyNodeData> | null>>

  selectedEdge: Edge<MyEdgeData> | null
  setSelectedEdge: Dispatch<SetStateAction<Edge<MyEdgeData> | null>>

  isSidebarOpen: boolean
  setIsSidebarOpen: Dispatch<SetStateAction<boolean>>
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
  }, [])

  // Khi selectedWorkflow thay đổi, update query param
  // Khi workflows đã load hoặc query param thay đổi
  useEffect(() => {
    if (workflows.length === 0) return

    const idParam = searchParams.get("id")

    // Nếu chưa có selectedWorkflow
    if (!selectedWorkflow) {
      if (idParam) {
        // Nếu URL đã có id, chọn workflow theo id
        const wf = workflows.find((w) => w.id === idParam) || null
        if (wf) {
          setSelectedWorkflow(wf)
        } else {
          // Nếu idParam không hợp lệ thì fallback về workflow đầu tiên
          const first = workflows[0]
          setSelectedWorkflow(first)
          router.replace(`?id=${first.id}`)
        }
      } else {
        // Nếu chưa có idParam thì fallback về workflow đầu tiên
        const first = workflows[0]
        setSelectedWorkflow(first)
        router.replace(`?id=${first.id}`)
      }
      return
    }

    // Nếu đã có selectedWorkflow rồi
    if (selectedWorkflow) {
      if (selectedWorkflow.id.toString() !== idParam) {
        router.replace(`?id=${selectedWorkflow.id}`)
      }
    }
  }, [workflows, searchParams, selectedWorkflow, router])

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
