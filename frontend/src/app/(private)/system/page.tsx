"use client"

import BroadcastForm from "./components/BroadcastForm"

export default function SystemPage() {
  return (
    <div className="p-4">
      <div className="grid grid-cols-1 xl:grid-cols-3">
        <BroadcastForm />
      </div>
    </div>
  )
}
