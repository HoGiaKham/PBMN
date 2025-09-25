"use client"

import TabButton from "@/components/common/button/TabButton"
import { useState } from "react"
import BroadcastForm from "./components/BroadcastForm"
import SchedulerJobs from "./components/SchedulerJobs"

export default function SystemPage() {
  const [tab, setTab] = useState<TabKey>("jobs")

  return (
    <section>
      <div className="px-content pt-content flex border-b border-line bg-slate-50">
        {tabs.map(({ key, label }) => (
          <TabButton
            key={key}
            active={tab === key}
            onClick={() => setTab(key)}
            label={label}
          />
        ))}
      </div>

      <div className="p-4">
        {/* Tab content */}
        <div className="mt-4">
          {tab === "jobs" && <SchedulerJobs />}
          {tab === "broadcast" && <BroadcastForm />}
          {/* {tab === "config" && <div className="text-center mx-auto">Config content...</div>}
          {tab === "links" && <div className="text-center mx-auto">Links content...</div>}
          {tab === "logs" && <div className="text-center mx-auto">Logs content...</div>}
          {tab === "integrations" && <div className="text-center mx-auto">Integrations content...</div>} */}
        </div>
      </div>
    </section>
  )
}

/* ---------------- UI helper ---------------- */
type TabKey =
  | "jobs"
  | "broadcast"
  | "config"
  | "links"
  | "logs"
  | "integrations"

const tabs: { key: TabKey; label: string }[] = [
  { key: "jobs", label: "Tác vụ hệ thống" },
  { key: "broadcast", label: "Thông báo realtime" },
  { key: "config", label: "Cấu hình hệ thống" },
  { key: "links", label: "Liên kết hệ thống" },
  { key: "logs", label: "Giám sát & Logs" },
  { key: "integrations", label: "Tích hợp bên ngoài" },
]
