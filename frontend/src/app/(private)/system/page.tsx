"use client"

import TabButton from "@/components/common/button/TabButton"
import { useState } from "react"
import BroadcastForm from "./components/BroadcastForm"
import SchedulerJobs from "./components/SchedulerJobs"
import SystemLinks from "./components/SystemLinks"
import WebhookLogsTab from "./components/WebhookLogsTab"
import IntegrationsTab from "./components/IntegrationsTab"
import clsx from "clsx"

export default function SystemPage() {
  const [tab, setTab] = useState<TabKey>("integrations")

  return (
    <section>
      <div className="px-content pt-2.5 flex border-b border-line bg-slate-50 h-[44px]">
        {tabs.map(({ key, label }) => (
          <TabButton key={key} active={tab === key} onClick={() => setTab(key)} label={label} />
        ))}
      </div>

      <div className={clsx(tab !== "webhook" && "p-content")}>
        {/* Tab content */}
        {tab === "webhook" && <WebhookLogsTab />}
        {tab === "jobs" && <SchedulerJobs />}
        {tab === "broadcast" && <BroadcastForm />}
        {tab === "links" && <SystemLinks />}
        {tab === "integrations" && <IntegrationsTab />}
        {/* {tab === "config" && <div className="text-center mx-auto">Config content...</div>}
          {tab === "logs" && <div className="text-center mx-auto">Logs content...</div>}
          */}
      </div>
    </section>
  )
}

/* ---------------- UI helper ---------------- */
type TabKey = "jobs" | "broadcast" | "config" | "links" | "logs" | "integrations" | "webhook"

const tabs: { key: TabKey; label: string }[] = [
  { key: "integrations", label: "Tích hợp bên ngoài" },
  { key: "webhook", label: "Lịch sử Webhook" },
  { key: "jobs", label: "Tác vụ hệ thống" },
  { key: "broadcast", label: "Thông báo realtime" },
  { key: "config", label: "Cấu hình hệ thống" },
  { key: "links", label: "Liên kết hệ thống" },
]
