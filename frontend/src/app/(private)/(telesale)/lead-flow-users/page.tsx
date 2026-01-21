"use client"

import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import {
  useLeadFlowAssignmentMatrixQuery,
} from "@/features/telesales/queries"
import type { FlowUserMatrixGroup } from "@/features/telesales/types"
import { updateFlowUserAssignment } from "@/features/telesales/services/telesales-flow-assignment.service"
import { LuLoader } from "react-icons/lu"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { showToast } from "@/components/common/ToastMessage"
import { TELESALES_FLOW_ASSIGNMENTS_KEY } from "@/lib/constants"

type TogglePayload = {
  flowId: string
  userId: string
  enabled: boolean
  groupId: string
  previousEnabled: boolean
}

export default function LeadFlowUsersPage() {
  const { data, isLoading, isFetching } = useLeadFlowAssignmentMatrixQuery()
  const queryClient = useQueryClient()

  const toggleMutation = useMutation({
    mutationFn: ({ flowId, userId, enabled }: TogglePayload) =>
      updateFlowUserAssignment(flowId, userId, enabled),
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: [TELESALES_FLOW_ASSIGNMENTS_KEY, "lead-matrix"] })
      const previousData = queryClient.getQueryData<FlowUserMatrixGroup[]>([
        TELESALES_FLOW_ASSIGNMENTS_KEY,
        "lead-matrix",
      ])

      queryClient.setQueryData<FlowUserMatrixGroup[] | undefined>(
        [TELESALES_FLOW_ASSIGNMENTS_KEY, "lead-matrix"],
        (old) => {
          if (!old) return old
          return old.map((group) => {
            if (group.groupId !== variables.groupId) return group

            const flows = group.flows.map((flow) => {
              if (flow.flowId !== variables.flowId) return flow
              let activeUserCount = flow.activeUserCount
              if (variables.enabled !== variables.previousEnabled) {
                activeUserCount += variables.enabled ? 1 : -1
                activeUserCount = Math.max(activeUserCount, 0)
              }
              return { ...flow, activeUserCount }
            })

            const users = group.users.map((user) => {
              if (user.userId !== variables.userId) return user
              let cellFound = false
              const cells = user.cells.map((cell) => {
                if (cell.flowId !== variables.flowId) return cell
                cellFound = true
                return {
                  ...cell,
                  included: variables.enabled ? true : cell.included,
                  enabled: variables.enabled,
                }
              })

              const nextCells = cellFound
                ? cells
                : [
                    ...cells,
                    {
                      flowId: variables.flowId,
                      included: variables.enabled,
                      enabled: variables.enabled,
                    },
                  ]

              return { ...user, cells: nextCells }
            })

            return { ...group, flows, users }
          })
        },
      )

      return { previousData }
    },
    onError: (error, _variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData([TELESALES_FLOW_ASSIGNMENTS_KEY, "lead-matrix"], context.previousData)
      }
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error?.message ?? "Không thể cập nhật trạng thái. Vui lòng thử lại.",
      })
    },
  })

  if (isLoading || isFetching) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <LuLoader className="animate-spin" />
          Đang tải dữ liệu phân quyền...
        </div>
      </div>
    )
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col gap-3 items-center justify-center py-16 text-center">
        <p className="text-base font-semibold text-slate-700">Không có nhóm nào cần quản lý</p>
        <p className="text-sm text-slate-500 max-w-md">
          Bạn hiện không phải là lead của nhóm nào nằm trong các workflow phân phối. Khi được phân
          quyền lead, trang này sẽ hiển thị ma trận quản lý người dùng tương ứng.
        </p>
      </div>
    )
  }

  return (
    <div className="p-content space-y-3 bg-slate-50">
      {data.map((group) => (
        <GroupMatrixCard
          key={group.groupId}
          group={group}
          onToggle={(payload) => toggleMutation.mutate(payload)}
          pendingKey={
            toggleMutation.variables
              ? `${toggleMutation.variables.flowId}-${toggleMutation.variables.userId}`
              : undefined
          }
          loading={toggleMutation.isPending}
        />
      ))}
    </div>
  )
}

function GroupMatrixCard({
  group,
  onToggle,
  loading,
  pendingKey,
}: {
  group: FlowUserMatrixGroup
  onToggle: (payload: TogglePayload) => void
  loading: boolean
  pendingKey?: string
}) {
  const FLOW_COLUMN_TARGET = 5
  const placeholderCount = Math.max(0, FLOW_COLUMN_TARGET - group.flows.length)

  return (
    <section className="">
      <div className="bg-white border border-line rounded-df">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-primary font-semibold">
              Nhóm phụ trách
            </p>
            <h2 className="text-lg font-semibold text-slate-900">{group.groupName}</h2>
            <p className="text-xs text-slate-500">
              Tổng {group.users.length} thành viên - {group.flows.length} workflow
            </p>
          </div>
        </header>
        <div className="overflow-x-auto custom-scrollbar px-4 py-3">
          <table className="min-w-full border border-line rounded-df text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-600">
                <th className="px-3 py-2 text-left font-semibold sticky left-0 bg-slate-50 border-r border-line">
                  Nhân sự
                </th>
                {group.flows.map((flow) => (
                  <th
                    key={flow.flowId}
                    className="px-3 py-2 text-left font-semibold border-r border-line w-[200px]"
                  >
                    <div className="flex flex-col">
                      <span className="text-[0.8rem] mb-1">{flow.flowName}</span>
                      <span className="text-[0.7rem] text-slate-500">
                        {flow.activeUserCount}/{flow.totalUserCount} đang bật
                      </span>
                    </div>
                  </th>
                ))}
                {Array.from({ length: placeholderCount }).map((_, index) => (
                  <th
                    key={`flow-placeholder-${index}`}
                    className="px-3 py-2 text-left font-semibold border-r border-line w-[200px] text-slate-400"
                  >
                    <div className="flex flex-col">
                      <span className="text-[0.8rem] mb-1">Chưa cấu hình</span>
                      <span className="text-[0.7rem] text-slate-400">---</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {group.users.map((user) => (
                <tr key={user.userId} className="border-t border-line">
                  <td className="px-3 py-2 text-sm font-medium text-slate-800 sticky left-0 bg-white border-r border-line">
                    <div className="flex flex-col">
                      <span>{user.fullName || user.username || user.userId}</span>
                      {user.username && (
                        <span className="text-xs text-slate-500">{user.username}</span>
                      )}
                    </div>
                  </td>
                  {group.flows.map((flow) => {
                    const cell = user.cells.find((item) => item.flowId === flow.flowId)
                    const key = `${flow.flowId}-${user.userId}`
                    const isPending = loading && pendingKey === key
                    const checked = cell?.enabled ?? false

                    return (
                      <td
                        key={flow.flowId}
                        className="px-3 py-2 text-center border-r border-line w-[200px] relative"
                      >
                        <div className="flex items-center justify-center">
                          <ToggleSwitch
                            checked={checked}
                            onChange={(checked) =>
                              onToggle({
                                flowId: flow.flowId,
                                userId: user.userId,
                                enabled: checked,
                                groupId: group.groupId,
                                previousEnabled: cell?.enabled ?? false,
                              })
                            }
                            disabled={isPending}
                          />
                        </div>
                        {isPending && (
                          <div className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap flex items-center gap-1 text-[0.65rem] text-slate-500 pointer-events-none z-20 bg-white px-1.5 py-0.5 rounded border border-slate-200 shadow-sm">
                            <LuLoader className="animate-spin" size={12} />
                            <span>Đang cập nhật</span>
                          </div>
                        )}
                      </td>
                    )
                  })}
                  {Array.from({ length: placeholderCount }).map((_, index) => (
                    <td
                      key={`user-placeholder-${user.userId}-${index}`}
                      className="px-3 py-2 text-center border-r border-line w-[200px] text-slate-400 text-xs"
                    >
                      --
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
