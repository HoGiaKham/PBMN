import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { TimeBasedScheduledAction } from "@/features/telesales/types"
import { useMemo } from "react"

type StatusDropdownOption = {
  id: string
  label: string
}

interface Props {
  action: TimeBasedScheduledAction
  statusOptions: StatusDropdownOption[]
  dropdownButtonClass: string
  onUpdate: (id: string, field: string, value: any) => void
}

const formatMinutesToReadable = (minutes: number): string => {
  if (minutes === 0) return "0 phút"

  const days = Math.floor(minutes / (24 * 60))
  const hours = Math.floor((minutes % (24 * 60)) / 60)
  const mins = minutes % 60

  const parts: string[] = []
  if (days > 0) parts.push(`${days} ngày`)
  if (hours > 0) parts.push(`${hours} giờ`)
  if (mins > 0) parts.push(`${mins} phút`)

  return parts.join(" ") || "0 phút"
}

export default function TimeScheduledActionCard({
  action,
  statusOptions,
  dropdownButtonClass,
  onUpdate,
}: Props) {
  const minutesValue = useMemo(() => Math.floor(action.delayMs / 60000), [action.delayMs])

  return (
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className="text-xs text-gray-600 mb-1 block">Thời gian delay (phút)</label>
        <input
          type="number"
          min="0"
          step="1"
          value={minutesValue}
          onChange={(e) => {
            const inputValue = e.target.value
            if (inputValue === "") return
            const minutes = parseInt(inputValue, 10)
            if (!isNaN(minutes) && minutes >= 0) {
              const ms = minutes * 60000
              onUpdate(action.id, "delayMs", ms)
            }
          }}
          placeholder="Nhập số phút"
          className="w-full h-7 px-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
        />
        <p className="text-xs text-gray-500 mt-1 font-medium">
          {formatMinutesToReadable(minutesValue)}
        </p>
      </div>

      <div>
        <label className="text-xs text-gray-600 mb-1 block">Trạng thái mục tiêu</label>
        <DefaultSelectDropdown
          options={statusOptions}
          value={action.targetStatusId}
          onChange={(status) => onUpdate(action.id, "targetStatusId", status.id)}
          getLabel={(s) => s.label}
          getValue={(s) => s.id}
          placeholder="Chọn trạng thái..."
          className="w-full"
          buttonClassName={dropdownButtonClass}
          searchable={true}
          closeAfterSelect={true}
          usePortal={true}
        />
      </div>

      <div className="col-span-2 flex items-center gap-4">
        <label className="flex items-center gap-1.5 text-xs text-gray-600">
          <input
            type="checkbox"
            className="h-4 w-4 cursor-pointer rounded border-gray-300"
            checked={action.conditions?.requireStatusUnchanged ?? true}
            onChange={(e) =>
              onUpdate(action.id, "conditions", {
                ...action.conditions,
                requireStatusUnchanged: e.target.checked,
              })
            }
          />
          Chỉ thực hiện nếu trạng thái không đổi
        </label>
      </div>
    </div>
  )
}


