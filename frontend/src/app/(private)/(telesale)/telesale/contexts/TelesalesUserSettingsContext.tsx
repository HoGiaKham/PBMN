"use client"

import React, { createContext, useContext, useMemo, type ReactNode } from "react"
import { useTelesalesUserSettingsQuery } from "@/hooks/queries/useTelesalesDataQuery"
import type {
  TelesalesUserSettings,
  ProductInFlow,
  UserInGroup,
  GroupWithUsers,
} from "@/features/telesales/types"

interface TelesalesUserSettingsContextValue {
  userSettings: TelesalesUserSettings | undefined
  isLoading: boolean
  getProductsByFlowId: (flowId: string | null | undefined) => ProductInFlow[]
  getUsersByFlowId: (
    flowId: string | null | undefined,
    groupId?: string | null | undefined,
  ) => UserInGroup[]
  getGroupsByFlowId: (flowId: string | null | undefined) => GroupWithUsers[]
}

const TelesalesUserSettingsContext = createContext<TelesalesUserSettingsContextValue | undefined>(
  undefined,
)

export function TelesalesUserSettingsProvider({
  children,
  skipProducts = false,
}: {
  children: ReactNode
  skipProducts?: boolean
}) {
  const { data: userSettings, isLoading } = useTelesalesUserSettingsQuery(skipProducts)

  // Tạo Map từ flows: key là flowId, value là danh sách groups
  const flowsToGroupsMap = useMemo(() => {
    if (!userSettings?.flows) {
      return new Map<string, GroupWithUsers[]>()
    }

    const map = new Map<string, GroupWithUsers[]>()
    userSettings.flows.forEach((flow) => {
      map.set(flow.flowId, flow.groups || [])
    })
    return map
  }, [userSettings])

  const getProductsByFlowId = useMemo(
    () =>
      (flowId: string | null | undefined): ProductInFlow[] => {
        if (!flowId || !userSettings?.flows) {
          return []
        }

        const flow = userSettings.flows.find((f) => f.flowId === flowId)
        if (!flow) {
          return []
        }

        return flow.products || []
      },
    [userSettings],
  )

  const getUsersByFlowId = useMemo(
    () =>
      (flowId: string | null | undefined, groupId?: string | null | undefined): UserInGroup[] => {
        if (!flowId || !userSettings?.flows) {
          return []
        }

        const flow = userSettings.flows.find((f) => f.flowId === flowId)
        if (!flow) {
          return []
        }

        // Nếu có groupId, chỉ lấy users trong group đó
        if (groupId) {
          const group = flow.groups.find((g) => g.groupId === groupId)
          if (!group) {
            return []
          }
          return group.users || []
        }

        // Nếu không có groupId, lấy tất cả users từ các groups trong flow (loại bỏ duplicate)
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
    [userSettings],
  )

  const getGroupsByFlowId = useMemo(
    () =>
      (flowId: string | null | undefined): GroupWithUsers[] => {
        if (!flowId) {
          return []
        }
        return flowsToGroupsMap.get(flowId) || []
      },
    [flowsToGroupsMap],
  )

  const value: TelesalesUserSettingsContextValue = useMemo(
    () => ({
      userSettings,
      isLoading,
      getProductsByFlowId,
      getUsersByFlowId,
      getGroupsByFlowId,
    }),
    [userSettings, isLoading, getProductsByFlowId, getUsersByFlowId, getGroupsByFlowId],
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
