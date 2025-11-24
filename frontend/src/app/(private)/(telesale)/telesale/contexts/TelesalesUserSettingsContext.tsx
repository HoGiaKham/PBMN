"use client"

import React, { createContext, useContext, useMemo, ReactNode } from "react"
import { useTelesalesUserSettingsQuery } from "@/hooks/queries/useTelesalesDataQuery"
import { TelesalesUserSettings, ProductInFlow, UserInGroup } from "@/features/telesales/types"

interface TelesalesUserSettingsContextValue {
  userSettings: TelesalesUserSettings | undefined
  isLoading: boolean
  getProductsByFlowId: (flowId: string | null | undefined) => ProductInFlow[]
  getUsersByFlowId: (flowId: string | null | undefined) => UserInGroup[]
  getUsersByGroupId: (groupId: string | null | undefined) => UserInGroup[]
  getGroupById: (groupId: string | null | undefined) => { groupId: string; groupName: string; flowId: string } | null
  getFlowById: (flowId: string | null | undefined) => { flowId: string; flowName: string } | null
}

const TelesalesUserSettingsContext = createContext<TelesalesUserSettingsContextValue | undefined>(undefined)

export function TelesalesUserSettingsProvider({ children }: { children: ReactNode }) {
  const { data: userSettings, isLoading } = useTelesalesUserSettingsQuery()

  const getProductsByFlowId = useMemo(
    () => (flowId: string | null | undefined): ProductInFlow[] => {
      if (!flowId || !userSettings?.flows) {
        return []
      }

      const flow = userSettings.flows.find((f) => f.flowId === flowId)
      if (!flow) {
        return []
      }

      return flow.products || []
    },
    [userSettings]
  )

  const getUsersByFlowId = useMemo(
    () => (flowId: string | null | undefined): UserInGroup[] => {
      if (!flowId || !userSettings?.flows) {
        return []
      }

      const flow = userSettings.flows.find((f) => f.flowId === flowId)
      if (!flow) {
        return []
      }

      // Lấy tất cả users từ các groups trong flow (loại bỏ duplicate)
      const userMap = new Map<string, UserInGroup>()
      flow.groups.forEach((group) => {
        group.users.forEach((user) => {
          if (!userMap.has(user.userId)) {
            userMap.set(user.userId, user)
          }
        })
      })

      return Array.from(userMap.values())
    },
    [userSettings]
  )

  const getUsersByGroupId = useMemo(
    () => (groupId: string | null | undefined): UserInGroup[] => {
      if (!groupId || !userSettings?.groups) {
        return []
      }

      const group = userSettings.groups.find((g) => g.groupId === groupId)
      if (!group) {
        return []
      }

      return group.users || []
    },
    [userSettings]
  )

  const getGroupById = useMemo(
    () => (groupId: string | null | undefined): { groupId: string; groupName: string; flowId: string } | null => {
      if (!groupId || !userSettings?.groups) {
        return null
      }

      const group = userSettings.groups.find((g) => g.groupId === groupId)
      if (!group) {
        return null
      }

      // Tìm flowId từ flows
      let flowId = ""
      if (userSettings.flows) {
        for (const flow of userSettings.flows) {
          if (flow.groups.some((g) => g.groupId === groupId)) {
            flowId = flow.flowId
            break
          }
        }
      }

      return {
        groupId: group.groupId,
        groupName: group.groupName,
        flowId,
      }
    },
    [userSettings]
  )

  const getFlowById = useMemo(
    () => (flowId: string | null | undefined): { flowId: string; flowName: string } | null => {
      if (!flowId || !userSettings?.flows) {
        return null
      }

      const flow = userSettings.flows.find((f) => f.flowId === flowId)
      if (!flow) {
        return null
      }

      return {
        flowId: flow.flowId,
        flowName: flow.flowName,
      }
    },
    [userSettings]
  )

  const value: TelesalesUserSettingsContextValue = useMemo(
    () => ({
      userSettings,
      isLoading,
      getProductsByFlowId,
      getUsersByFlowId,
      getUsersByGroupId,
      getGroupById,
      getFlowById,
    }),
    [userSettings, isLoading, getProductsByFlowId, getUsersByFlowId, getUsersByGroupId, getGroupById, getFlowById]
  )

  return (
    <TelesalesUserSettingsContext.Provider value={value}>
      {children}
    </TelesalesUserSettingsContext.Provider>
  )
}

export function useTelesalesUserSettings() {
  const context = useContext(TelesalesUserSettingsContext)
  if (context === undefined) {
    throw new Error("useTelesalesUserSettings must be used within TelesalesUserSettingsProvider")
  }
  return context
}

