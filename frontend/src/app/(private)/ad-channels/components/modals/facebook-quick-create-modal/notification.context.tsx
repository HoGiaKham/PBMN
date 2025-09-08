"use client"

import { useSocket } from "@/context/SocketContext"
import React, { createContext, useContext, useEffect, useState } from "react"
import { useQuickAds } from "./quick-ads.context"

export type StepKey = "campaign" | "adset" | "ad"

export type Status = "idle" | "loading" | "success" | "error" | "validated"

type NotificationContextType = {
  statuses: Record<StepKey, Status>
  setLoading: (key: StepKey) => void
  setStatus: (key: StepKey, status: Status) => void
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { socket } = useSocket()
  const { form, patchAd, patchAdset, patchCampaign } = useQuickAds()
  const [statuses, setStatuses] = useState<Record<StepKey, Status>>({
    campaign: "idle",
    adset: "idle",
    ad: "idle",
  })

  useEffect(() => {
    if (!socket) return

    socket.on("create-ad", (data: any) => {
      console.log("[Socket] create-ad:", data)
      const step = data.meta.key as StepKey
      let status: Status
      if (data.meta.status) {
        status = data.meta.status as Status
      } else {
        status = data.type === "SUCCESS" ? "success" : "error"
      }
      setStatuses((prev) => ({ ...prev, [step]: status }))
      if (!form) return
      switch (step) {
        case "campaign":
          patchCampaign({ id: data.meta.id })
          break
        case "adset":
          patchAdset({ id: data.meta.id })
          break
        case "ad":
          patchAd({ id: data.meta.id })
          break
        default:
          break
      }
    })

    return () => {
      socket.off("create-ad")
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket])

  const setLoading = (key: StepKey) => {
    setStatuses((prev) => ({ ...prev, [key]: "loading" }))
  }

  const setStatus = (key: StepKey, status: Status) => {
    setStatuses((prev) => ({ ...prev, [key]: status }))
  }

  return (
    <NotificationContext.Provider value={{ statuses, setLoading, setStatus }}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotification() {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error("useNotification must be used inside NotificationProvider")
  return ctx
}
