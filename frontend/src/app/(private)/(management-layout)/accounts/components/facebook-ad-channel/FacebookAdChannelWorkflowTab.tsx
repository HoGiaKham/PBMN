"use client"

import type { AdChannel } from "@/features/channel/types"
import { useWorkflowsForAdChannelQuery } from "@/hooks/queries/useWorkflowsForAdChannelQuery"
import { useWorkflowsQuery } from "@/hooks/queries/useWorkflowsQuery"
import {
  addWorkflowToAdChannel,
  removeWorkflowFromAdChannel,
} from "@/features/channel/services/ad-channel-workflow.service"
import type { Workflow } from "@/features/workflow/types"
import { ScheduleConfig } from "@/features/workflow/types"
import { ADCHANNEL_WORKFLOWS_KEY } from "@/lib/constants"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import clsx from "clsx"
import {
  LuPause as Pause,
  LuPlay as PlayIcon,
  LuZap as Zap,
  LuZapOff as ZapOff,
} from "react-icons/lu"
import { useCallback, useMemo } from "react"

type FacebookAdChannelWorkflowTabProps = {
  adChannel?: AdChannel
}

export default function FacebookAdChannelWorkflowTab({
  adChannel,
}: FacebookAdChannelWorkflowTabProps) {
  const queryClient = useQueryClient()
  const adChannelId = adChannel?.id ?? null

  // Queries
  const { data: selectedWorkflows, isLoading: isLoadingSelected } =
    useWorkflowsForAdChannelQuery(adChannelId)
  const { data: workflows, isLoading: isLoadingAll } = useWorkflowsQuery()

  // Mutations
  const addMutation = useMutation({
    mutationFn: (workflowId: string) => addWorkflowToAdChannel(adChannelId!, workflowId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ADCHANNEL_WORKFLOWS_KEY, adChannelId] })
    },
  })

  const removeMutation = useMutation({
    mutationFn: (workflowId: string) => removeWorkflowFromAdChannel(adChannelId!, workflowId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ADCHANNEL_WORKFLOWS_KEY, adChannelId] })
    },
  })

  // Chuyển selectedWorkflows sang Set để check nhanh
  const selectedIds = useMemo(
    () => new Set(selectedWorkflows?.map((w) => w.id) ?? []),
    [selectedWorkflows],
  )

  // Toggle workflow (add/remove)
  const handleToggle = useCallback(
    (workflowId: string) => {
      if (!adChannelId) return

      if (selectedIds.has(workflowId)) {
        removeMutation.mutate(workflowId)
      } else {
        addMutation.mutate(workflowId)
      }
    },
    [selectedIds, addMutation, removeMutation, adChannelId],
  )

  if (!adChannelId || !adChannel) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="text-slate-500">Không có dữ liệu Ad Channel</p>
      </div>
    )
  }

  if (isLoadingAll || isLoadingSelected) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="text-slate-500">Đang tải dữ liệu...</p>
      </div>
    )
  }

  return (
    <div className="p-4 gap-3 grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4">
      {workflows?.map((workflow) => (
        <WorkflowItem
          key={workflow.id}
          workflow={workflow}
          isSelected={selectedIds.has(workflow.id)}
          onToggle={handleToggle}
        />
      ))}
    </div>
  )
}

type WorkflowItemProps = {
  workflow: Workflow
  isSelected: boolean
  onToggle: (workflowId: string) => void
}

function WorkflowItem({ workflow, isSelected, onToggle }: WorkflowItemProps) {
  return (
    <button
      type="button"
      onClick={() => onToggle(workflow.id)}
      className={clsx(
        "w-full text-left rounded-df border transition-all relative",
        isSelected
          ? "bg-slate-100 border-primary text-primary"
          : "bg-white border-line text-gray-700 hover:border-primary hover:bg-gray-50",
      )}
    >
      <div className="absolute right-2.5 top-2.5">
        {isSelected ? <Zap size={17} /> : <ZapOff size={17} />}
      </div>
      <div className="px-2.5 pt-2.5">
        <div
          className={clsx(
            "text-white w-[40px] h-[40px] mb-3 flex items-center justify-center rounded-full",
            workflow.isRunning ? "bg-red-700" : "bg-green-700",
          )}
        >
          {workflow.isRunning ? <Pause size={18} /> : <PlayIcon size={18} />}
        </div>
      </div>
      <div className="font-semibold text-[0.85rem] px-2.5">
        <p className="line-clamp-1">{workflow.name}</p>
      </div>
      <div className="border-t border-line p-2.5 text-[0.775rem] flex items-center justify-between mt-2 font-semibold">
        <p>{ScheduleConfig[workflow.scheduleType].label}</p>
        {workflow.time && <p>Thời gian chạy: {workflow.time}</p>}
      </div>
    </button>
  )
}
