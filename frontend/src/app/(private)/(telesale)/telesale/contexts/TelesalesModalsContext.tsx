"use client"

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from "react"
import type { TelesalesTask } from "@/features/telesales/types"

interface TelesalesModalsContextValue {
  // Order Modal
  orderTask: TelesalesTask | null
  openOrderModal: (task: TelesalesTask) => void
  closeOrderModal: () => void

  // Notes Modal
  notesModalTaskId: string | null
  openNotesModal: (taskId: string) => void
  closeNotesModal: () => void
  activeNotesTask: TelesalesTask | null

  // Logs Modal
  logsModalTaskId: string | null
  openLogsModal: (taskId: string) => void
  closeLogsModal: () => void
  activeLogsTask: TelesalesTask | null

  // Customer Lookup Modal
  customerLookupTask: TelesalesTask | null
  openCustomerLookup: (task: TelesalesTask) => void
  closeCustomerLookup: () => void

  // Create Task Modal
  isCreateTaskModalOpen: boolean
  openCreateTaskModal: () => void
  closeCreateTaskModal: () => void

  // Note submitting state
  noteSubmittingMap: Record<string, boolean>
  setNoteSubmitting: (taskId: string, submitting: boolean) => void
}

const TelesalesModalsContext = createContext<TelesalesModalsContextValue | undefined>(undefined)

export function TelesalesModalsProvider({
  children,
  tasks,
}: {
  children: ReactNode
  tasks: TelesalesTask[]
}) {
  // Order Modal
  const [orderTask, setOrderTask] = useState<TelesalesTask | null>(null)

  // Notes Modal
  const [notesModalTaskId, setNotesModalTaskId] = useState<string | null>(null)

  // Logs Modal
  const [logsModalTaskId, setLogsModalTaskId] = useState<string | null>(null)

  // Customer Lookup Modal
  const [customerLookupTask, setCustomerLookupTask] = useState<TelesalesTask | null>(null)

  // Create Task Modal
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false)

  // Note submitting state
  const [noteSubmittingMap, setNoteSubmittingMap] = useState<Record<string, boolean>>({})

  // Find active tasks for modals
  const activeNotesTask = useMemo(
    () => (notesModalTaskId ? (tasks.find((t) => t.id === notesModalTaskId) ?? null) : null),
    [tasks, notesModalTaskId],
  )

  const activeLogsTask = useMemo(
    () => (logsModalTaskId ? (tasks.find((t) => t.id === logsModalTaskId) ?? null) : null),
    [tasks, logsModalTaskId],
  )

  // Order Modal handlers
  const openOrderModal = useCallback((task: TelesalesTask) => {
    setOrderTask(task)
  }, [])

  const closeOrderModal = useCallback(() => {
    setOrderTask(null)
  }, [])

  // Notes Modal handlers
  const openNotesModal = useCallback((taskId: string) => {
    setNotesModalTaskId(taskId)
  }, [])

  const closeNotesModal = useCallback(() => {
    setNotesModalTaskId(null)
  }, [])

  // Logs Modal handlers
  const openLogsModal = useCallback((taskId: string) => {
    setLogsModalTaskId(taskId)
  }, [])

  const closeLogsModal = useCallback(() => {
    setLogsModalTaskId(null)
  }, [])

  // Customer Lookup Modal handlers
  const openCustomerLookup = useCallback((task: TelesalesTask) => {
    setCustomerLookupTask(task)
  }, [])

  const closeCustomerLookup = useCallback(() => {
    setCustomerLookupTask(null)
  }, [])

  // Create Task Modal handlers
  const openCreateTaskModal = useCallback(() => {
    setIsCreateTaskModalOpen(true)
  }, [])

  const closeCreateTaskModal = useCallback(() => {
    setIsCreateTaskModalOpen(false)
  }, [])

  // Note submitting handlers
  const setNoteSubmitting = useCallback((taskId: string, submitting: boolean) => {
    setNoteSubmittingMap((prev) => {
      if (submitting) {
        return { ...prev, [taskId]: true }
      } else {
        const next = { ...prev }
        delete next[taskId]
        return next
      }
    })
  }, [])

  const value: TelesalesModalsContextValue = useMemo(
    () => ({
      orderTask,
      openOrderModal,
      closeOrderModal,
      notesModalTaskId,
      openNotesModal,
      closeNotesModal,
      activeNotesTask,
      logsModalTaskId,
      openLogsModal,
      closeLogsModal,
      activeLogsTask,
      customerLookupTask,
      openCustomerLookup,
      closeCustomerLookup,
      isCreateTaskModalOpen,
      openCreateTaskModal,
      closeCreateTaskModal,
      noteSubmittingMap,
      setNoteSubmitting,
    }),
    [
      orderTask,
      openOrderModal,
      closeOrderModal,
      notesModalTaskId,
      openNotesModal,
      closeNotesModal,
      activeNotesTask,
      logsModalTaskId,
      openLogsModal,
      closeLogsModal,
      activeLogsTask,
      customerLookupTask,
      openCustomerLookup,
      closeCustomerLookup,
      isCreateTaskModalOpen,
      openCreateTaskModal,
      closeCreateTaskModal,
      noteSubmittingMap,
      setNoteSubmitting,
    ],
  )

  return <TelesalesModalsContext.Provider value={value}>{children}</TelesalesModalsContext.Provider>
}

export function useTelesalesModals() {
  const context = useContext(TelesalesModalsContext)
  if (context === undefined) {
    throw new Error("useTelesalesModals must be used within TelesalesModalsProvider")
  }
  return context
}
