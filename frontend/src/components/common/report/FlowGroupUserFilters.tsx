"use client"

import { useMemo } from "react"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { useAllTelesalesFlowAssignmentsQuery } from "@/features/telesales/queries/useTelesalesFlowAssignmentQuery"
import { UserGroupType } from "@/features/user-group/types"

interface FlowGroupUserFiltersProps {
  flowId: string | null
  groupId: string | null
  userId: string | null
  onFlowChange: (flow: { id: string; name: string } | null) => void
  onGroupChange: (group: { id: string; name: string; type: string } | null) => void
  onUserChange: (user: { id: string; fullName: string | null } | null) => void
  groupType?: UserGroupType
}

export default function FlowGroupUserFilters({
  flowId,
  groupId,
  userId,
  onFlowChange,
  onGroupChange,
  onUserChange,
  groupType = UserGroupType.DIGITAL_MARKETING,
}: FlowGroupUserFiltersProps) {
  // Fetch flows with groups and users
  const { data: flows } = useAllTelesalesFlowAssignmentsQuery({
    groupType,
  })

  // Xử lý groups từ flows (filter theo flowId nếu có)
  const groups = useMemo(() => {
    if (!flows || flows.length === 0) {
      return []
    }

    const groupsMap = new Map<string, { id: string; name: string; type: string }>()

    flows.forEach((flow: any) => {
      // Nếu có flowId filter, chỉ xử lý flow đó
      if (flowId && flow.id !== flowId) {
        return
      }

      // Xử lý groups trong flow
      if (flow.groups && Array.isArray(flow.groups)) {
        flow.groups.forEach((flowGroup: any) => {
          if (flowGroup.group) {
            const group = flowGroup.group
            groupsMap.set(group.id, {
              id: group.id,
              name: group.name,
              type: group.type,
            })
          }
        })
      }
    })

    return Array.from(groupsMap.values())
  }, [flows, flowId])

  // Xử lý users từ flows (filter theo flowId và groupId nếu có)
  const users = useMemo(() => {
    if (!flows || flows.length === 0) {
      return []
    }

    const usersMap = new Map<string, { id: string; fullName: string | null }>()

    flows.forEach((flow: any) => {
      // Nếu có flowId filter, chỉ xử lý flow đó
      if (flowId && flow.id !== flowId) {
        return
      }

      // Xử lý groups trong flow
      if (flow.groups && Array.isArray(flow.groups)) {
        flow.groups.forEach((flowGroup: any) => {
          if (flowGroup.group) {
            const group = flowGroup.group
            // Nếu có groupId filter, chỉ xử lý group đó
            if (groupId && group.id !== groupId) {
              return
            }

            // Xử lý users trong group
            if (group.members && Array.isArray(group.members)) {
              group.members.forEach((member: any) => {
                if (member.user) {
                  const user = member.user
                  usersMap.set(user.id, {
                    id: user.id,
                    fullName: user.fullName,
                  })
                }
              })
            }
          }
        })
      }
    })

    return Array.from(usersMap.values())
  }, [flows, flowId, groupId])

  // Reset groupId và userId khi flowId thay đổi
  const handleFlowChange = (flow: any) => {
    onFlowChange(flow ? { id: flow.id, name: flow.name } : null)
    onGroupChange(null)
    onUserChange(null)
  }

  // Reset userId khi groupId thay đổi
  const handleGroupChange = (group: any) => {
    onGroupChange(group ? { id: group.id, name: group.name, type: group.type } : null)
    onUserChange(null)
  }

  const handleUserChange = (user: any) => {
    onUserChange(user ? { id: user.id, fullName: user.fullName } : null)
  }

  return (
    <>
      <DefaultSelectDropdown
        options={flows || []}
        value={flowId}
        onChange={handleFlowChange}
        getLabel={(flow) => flow.name}
        getValue={(flow) => flow.id}
        placeholder="Chọn nguồn dữ liệu..."
        label="Nguồn dữ liệu"
        allowClear={true}
      />
      <DefaultSelectDropdown
        options={groups}
        value={groupId}
        onChange={handleGroupChange}
        getLabel={(group) => group.name}
        getValue={(group) => group.id}
        placeholder="Chọn nhóm..."
        label="Nhóm"
        allowClear={true}
      />
      <DefaultSelectDropdown
        options={users}
        value={userId}
        onChange={handleUserChange}
        getLabel={(user) => user.fullName || "N/A"}
        getValue={(user) => user.id}
        placeholder="Chọn người dùng..."
        label="Người dùng"
        allowClear={true}
      />
    </>
  )
}
