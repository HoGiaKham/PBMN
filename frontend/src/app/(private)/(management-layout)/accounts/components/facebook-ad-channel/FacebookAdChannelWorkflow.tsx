"use client"

import { AdChannel } from "@/features/channel/types"
import { useWorkflowsForAdChannelQuery } from "@/hooks/queries/useWorkflowsForAdChannelQuery"
import { useWorkflowsQuery } from "@/hooks/queries/useWorkflowsQuery"

import { addWorkflowToAdChannel, removeWorkflowFromAdChannel } from "@/features/channel/services/ad-channel-workflow.service"
import { ScheduleConfig, ScheduleOptions, Workflow } from "@/features/workflow/types"
import { ADCHANNEL_WORKFLOWS_KEY } from "@/lib/constants"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import clsx from "clsx"
import { Pause, PlayIcon, Zap, ZapOff } from "lucide-react"
import { useCallback, useMemo } from "react"

type FacebookAdChannelWorkflowProps = {
  adChannel: AdChannel
}

export default function FacebookAdChannelWorkflow({
  adChannel,
}: FacebookAdChannelWorkflowProps) {
  const queryClient = useQueryClient()

  // Queries
  const {
    data: selectedWorkflows,
    isLoading: isLoadingSelected,
  } = useWorkflowsForAdChannelQuery(adChannel.id)
  const {
    data: workflows,
    isLoading: isLoadingAll,
  } = useWorkflowsQuery()

  // Mutations
  const addMutation = useMutation({
    mutationFn: (workflowId: number) =>
      addWorkflowToAdChannel(adChannel.id, workflowId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ADCHANNEL_WORKFLOWS_KEY, adChannel.id] })
    },
  })

  const removeMutation = useMutation({
    mutationFn: (workflowId: number) =>
      removeWorkflowFromAdChannel(adChannel.id, workflowId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ADCHANNEL_WORKFLOWS_KEY, adChannel.id] })
    },
  })

  // Chuyển selectedWorkflows sang Set để check nhanh
  const selectedIds = useMemo(
    () => new Set(selectedWorkflows?.map((w) => w.id) ?? []),
    [selectedWorkflows],
  )

  // Toggle workflow (add/remove)
  const handleToggle = useCallback(
    (workflowId: number) => {
      if (selectedIds.has(workflowId)) {
        removeMutation.mutate(workflowId)
      } else {
        addMutation.mutate(workflowId)
      }
    },
    [selectedIds, addMutation, removeMutation],
  )

  if (isLoadingAll || isLoadingSelected) {
    return (
      <div className="w-[900px] bg-white rounded-md min-h-[50vh] flex items-center justify-center">
        <p className="text-slate-500">Đang tải dữ liệu...</p>
      </div>
    )
  }

  return (
    <div className="w-[900px] bg-white rounded-md">
      <h2 className="font-semibold border-b border-line px-4 pb-3.5 pt-4 text-md">
        Cài đặt tài khoản
      </h2>
      <div className="min-h-[50vh] max-h-[50vh] overflow-auto custom-scrollbar mb-5">
        <div className="p-4 gap-3 grid grid-cols-3">
          {workflows?.map((workflow) => (
            <WorkflowItem
              key={workflow.id}
              workflow={workflow}
              isSelected={selectedIds.has(workflow.id)}
              onToggle={handleToggle}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

type WorkflowItemProps = {
  workflow: Workflow
  isSelected: boolean
  onToggle: (workflowId: number) => void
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
        <div className={clsx(
          "text-white w-[40px] h-[40px] mb-3 flex items-center justify-center rounded-full",
          workflow.isRunning
            ? "bg-green-800"
            : "bg-red-800"
        )}>
          {workflow.isRunning ?
            <PlayIcon size={18} />
            : <Pause size={18} />
          }
        </div>
      </div>
      <div className="font-semibold text-[0.85rem]  px-2.5">
        <p className="line-clamp-1">
          {workflow.name}
        </p>
      </div>
      <div className="border-t border-line p-2.5 text-[0.775rem] flex items-center justify-between mt-2 font-semibold">
        <p>
          {ScheduleConfig[workflow.scheduleType].label}
        </p>
        {workflow.time &&
          <p>
            Thời gian chạy: {workflow.time}
          </p>
        }
      </div>
    </button>
  )
}
