"use client"

import { useState } from "react"
import BroadcastForm from "./components/BroadcastForm"
import SchedulerJobs from "./components/SchedulerJobs"

export default function SystemPage() {
  const [tab, setTab] = useState<"jobs" | "broadcast">("jobs")

  return (
    <div className="p-4">
      {/* Tab Switcher */}
      <div className="flex gap-2 border-b mb-4">
        <button
          onClick={() => setTab("jobs")}
          className={`px-4 py-2 border-b-2 ${
            tab === "jobs"
              ? "border-blue-600 text-blue-600 font-semibold"
              : "border-transparent text-gray-600 hover:text-gray-800"
          }`}
        >
          Scheduler Jobs
        </button>
        <button
          onClick={() => setTab("broadcast")}
          className={`px-4 py-2 border-b-2 ${
            tab === "broadcast"
              ? "border-blue-600 text-blue-600 font-semibold"
              : "border-transparent text-gray-600 hover:text-gray-800"
          }`}
        >
          Broadcast
        </button>
      </div>

      {/* Tab content */}
      <div>
        {tab === "jobs" && <SchedulerJobs />}
        {tab === "broadcast" && <BroadcastForm />}
      </div>
    </div>
  )
}
