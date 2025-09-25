"use client"

import { BASE_LABEL_CLASS } from "@/components/common/form"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import TimePicker from "@/components/common/form/TimePicker"
import { ScheduleOptions, ScheduleType, Workflow } from "@/features/workflow/types"
import clsx from "clsx"
import { useEffect, useState } from "react"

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

type Props = {
  workflow: Workflow
  onChange: (timePattern: string) => void
  onScheduleTypeChange: (type: ScheduleType) => void
}

export default function WorkflowScheduleTime({ workflow, onChange, onScheduleTypeChange }: Props) {
  const [dailyTime, setDailyTime] = useState("")
  const [weeklyTime, setWeeklyTime] = useState("")
  const [weekday, setWeekday] = useState<number | "">("")
  const [monthlyTime, setMonthlyTime] = useState("")
  const [monthDay, setMonthDay] = useState<number | "">("")

  // Parse lại khi workflow đổi
  useEffect(() => {
    if (!workflow) return
    if (isCron5(workflow.time)) {
      const parsed = parseCron(workflow.time)
      if (workflow.scheduleType === ScheduleType.DAILY && parsed.hhmm) {
        setDailyTime(parsed.hhmm)
      }
      if (workflow.scheduleType === ScheduleType.WEEKLY && parsed.hhmm) {
        setWeeklyTime(parsed.hhmm)
        setWeekday(parsed.weekday ?? "")
      }
      if (workflow.scheduleType === ScheduleType.MONTHLY && parsed.hhmm) {
        setMonthlyTime(parsed.hhmm)
        setMonthDay(parsed.monthDay ?? "")
      }
    } else {
      setDailyTime("")
      setWeeklyTime("")
      setWeekday("")
      setMonthlyTime("")
      setMonthDay("")
    }
  }, [workflow])

  return (
    <div>
      {/* Chọn ScheduleType */}
      <div className="mb-3">
        <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Thời gian chạy</p>
        <AdvancedSelectDropdown<ScheduleType>
          options={ScheduleOptions}
          value={workflow.scheduleType}
          onChange={(val) => {
            onScheduleTypeChange(val)
            // reset state khi đổi type
            setDailyTime("")
            setWeeklyTime("")
            setWeekday("")
            setMonthlyTime("")
            setMonthDay("")
            onChange("")
          }}
          className="w-full"
        />
      </div>

      {/* Daily */}
      {workflow.scheduleType === ScheduleType.DAILY && (
        <TimePicker
          label="Giờ chạy"
          value={dailyTime}
          onChange={(time) => {
            setDailyTime(time || "")
            if (time) onChange(buildCronDaily(time))
          }}
        />
      )}

      {/* Weekly */}
      {workflow.scheduleType === ScheduleType.WEEKLY && (
        <>
          <div className="mb-2">
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Chọn thứ</p>
            <select
              value={weekday}
              onChange={(e) => {
                const d = e.target.value === "" ? "" : Number(e.target.value)
                setWeekday(d)
                if (weeklyTime && d !== "") onChange(buildCronWeekly(weeklyTime, d as number))
              }}
              className="border rounded px-2 py-1 text-sm w-full"
            >
              <option value="">--Chọn--</option>
              <option value={0}>Chủ nhật</option>
              <option value={1}>Thứ 2</option>
              <option value={2}>Thứ 3</option>
              <option value={3}>Thứ 4</option>
              <option value={4}>Thứ 5</option>
              <option value={5}>Thứ 6</option>
              <option value={6}>Thứ 7</option>
            </select>
          </div>
          <TimePicker
            label="Giờ chạy"
            value={weeklyTime}
            onChange={(time) => {
              setWeeklyTime(time || "")
              if (time && weekday !== "") onChange(buildCronWeekly(time, weekday as number))
            }}
          />
        </>
      )}

      {/* Monthly */}
      {workflow.scheduleType === ScheduleType.MONTHLY && (
        <>
          <div className="mb-2">
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Chọn ngày</p>
            <input
              type="number"
              min={1}
              max={31}
              value={monthDay}
              onChange={(e) => {
                const d = e.target.value === "" ? "" : Number(e.target.value)
                setMonthDay(d)
                if (monthlyTime && d !== "") onChange(buildCronMonthly(monthlyTime, d as number))
              }}
              className="border rounded px-2 py-1 text-sm w-20"
            />
          </div>
          <TimePicker
            label="Giờ chạy"
            value={monthlyTime}
            onChange={(time) => {
              setMonthlyTime(time || "")
              if (time && monthDay !== "") onChange(buildCronMonthly(time, monthDay as number))
            }}
          />
        </>
      )}
    </div>
  )
}
