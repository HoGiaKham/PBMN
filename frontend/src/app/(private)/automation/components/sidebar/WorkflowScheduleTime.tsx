"use client"

import { BASE_LABEL_CLASS, QuantityInputVi } from "@/components/common/form"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import TimePicker from "@/components/common/form/TimePicker"
import { ScheduleOptions, ScheduleType, Workflow } from "@/features/workflow/types"
import clsx from "clsx"
import { useEffect, useState, useCallback } from "react"

/** Helpers */
const pad2 = (n: number) => String(n).padStart(2, "0")
const isCron5 = (s?: string | null) =>
  !!s && typeof s === "string" && s.trim().split(/\s+/).length === 5

function buildCronDaily(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number)
  return `${m} ${h} * * *`
}
function buildCronWeekly(hhmm: string, weekday: number) {
  const [h, m] = hhmm.split(":").map(Number)
  return `${m} ${h} * * ${weekday}`
}
function buildCronMonthly(hhmm: string, monthDay: number) {
  const [h, m] = hhmm.split(":").map(Number)
  return `${m} ${h} ${monthDay} * *`
}
function parseCron(cron?: string | null) {
  if (!isCron5(cron)) return {}
  const [min, hour, dayOfMonth, , dayOfWeek] = cron!.split(" ")
  return {
    hhmm: `${pad2(Number(hour))}:${pad2(Number(min))}`,
    weekday: dayOfWeek !== "*" ? Number(dayOfWeek) : undefined,
    monthDay: dayOfMonth !== "*" ? Number(dayOfMonth) : undefined,
  }
}

const daysOfWeek = [
  { value: "", label: "--Chọn--" },
  { value: 0, label: "Chủ nhật" },
  { value: 1, label: "Thứ 2" },
  { value: 2, label: "Thứ 3" },
  { value: 3, label: "Thứ 4" },
  { value: 4, label: "Thứ 5" },
  { value: 5, label: "Thứ 6" },
  { value: 6, label: "Thứ 7" },
]

type Props = {
  workflow: Workflow
  onChange: (scheduleType: ScheduleType, pattern: string) => void
}

export default function WorkflowScheduleTime({ workflow, onChange }: Props) {
  const [scheduleType, setScheduleType] = useState<ScheduleType>(ScheduleType.RUN_IMMEDIATELY)
  const [dailyTime, setDailyTime] = useState("")
  const [weeklyTime, setWeeklyTime] = useState("")
  const [weekday, setWeekday] = useState<number | "">("")
  const [monthlyTime, setMonthlyTime] = useState("")
  const [monthDay, setMonthDay] = useState<number | undefined>(undefined)

  // Init state khi đổi workflow.id
  useEffect(() => {
    if (!workflow) return
    setScheduleType(workflow.scheduleType ?? ScheduleType.RUN_IMMEDIATELY)

    if (isCron5(workflow.time)) {
      const p = parseCron(workflow.time)
      if (workflow.scheduleType === ScheduleType.DAILY && p.hhmm) {
        setDailyTime(p.hhmm)
      } else if (workflow.scheduleType === ScheduleType.WEEKLY && p.hhmm) {
        setWeeklyTime(p.hhmm)
        setWeekday(p.weekday ?? "")
      } else if (workflow.scheduleType === ScheduleType.MONTHLY && p.hhmm) {
        setMonthlyTime(p.hhmm)
        setMonthDay(p.monthDay)
      }
    } else {
      setDailyTime("")
      setWeeklyTime("")
      setWeekday("")
      setMonthlyTime("")
      setMonthDay(undefined)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflow.id])

  /** callback build pattern và bắn ngược ra ngoài */
  const handleChange = useCallback(
    (
      next: Partial<{
        scheduleType: ScheduleType
        dailyTime: string
        weeklyTime: string
        weekday: number | ""
        monthlyTime: string
        monthDay: number | undefined
      }>,
    ) => {
      const merged = {
        scheduleType,
        dailyTime,
        weeklyTime,
        weekday,
        monthlyTime,
        monthDay,
        ...next,
      }

      let pattern = ""
      if (merged.scheduleType === ScheduleType.DAILY && merged.dailyTime) {
        pattern = buildCronDaily(merged.dailyTime)
      } else if (
        merged.scheduleType === ScheduleType.WEEKLY &&
        merged.weeklyTime &&
        merged.weekday !== ""
      ) {
        pattern = buildCronWeekly(merged.weeklyTime, merged.weekday as number)
      } else if (
        merged.scheduleType === ScheduleType.MONTHLY &&
        merged.monthlyTime &&
        merged.monthDay
      ) {
        pattern = buildCronMonthly(merged.monthlyTime, merged.monthDay)
      }

      console.log(merged.monthDay, merged.monthlyTime)

      setScheduleType(merged.scheduleType)
      setDailyTime(merged.dailyTime)
      setWeeklyTime(merged.weeklyTime)
      setWeekday(merged.weekday)
      setMonthlyTime(merged.monthlyTime)
      setMonthDay(merged.monthDay)

      onChange(merged.scheduleType, pattern)
    },
    [scheduleType, dailyTime, weeklyTime, weekday, monthlyTime, monthDay, onChange],
  )

  return (
    <div className="grid grid-cols-[40%_60%] space-x-3">
      {/* Chọn ScheduleType */}
      <div className="col">
        <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Thời gian chạy</p>
        <AdvancedSelectDropdown<ScheduleType>
          options={ScheduleOptions}
          value={scheduleType}
          onChange={(val) =>
            handleChange({
              scheduleType: val,
              dailyTime: "",
              weeklyTime: "",
              weekday: "",
              monthlyTime: "",
              monthDay: undefined,
            })
          }
          className="w-full"
        />
      </div>

      {scheduleType === ScheduleType.DAILY && (
        <TimePicker
          label="Giờ chạy"
          value={dailyTime}
          onChange={(t) => handleChange({ dailyTime: t || "" })}
        />
      )}

      {scheduleType === ScheduleType.WEEKLY && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Chọn thứ</p>
            <DefaultSelectDropdown
              options={daysOfWeek}
              value={weekday}
              onChange={({ value }) => handleChange({ weekday: Number(value) })}
              getLabel={(opt) => opt.label}
              getValue={(opt) => opt.value}
            />
          </div>
          <TimePicker
            label="Giờ chạy"
            value={weeklyTime}
            onChange={(t) => handleChange({ weeklyTime: t || "" })}
          />
        </div>
      )}

      {scheduleType === ScheduleType.MONTHLY && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Chọn ngày</p>
            <QuantityInputVi
              value={monthDay ?? null}
              min={1}
              max={31}
              onChange={(val) => handleChange({ monthDay: val ?? undefined })}
            />
          </div>
          <TimePicker
            label="Giờ chạy"
            value={monthlyTime}
            onChange={(t) => {
              console.log(monthDay)

              handleChange({ monthlyTime: t || "" })
            }}
          />
        </div>
      )}
    </div>
  )
}
