// UploadFileModal.context.tsx
"use client"

import { createContext, useContext, useState } from "react"

type UploadFileModalContextType = {
  disableClose: boolean
  disableConfirm: boolean
  setDisableClose: (v: boolean) => void
  setDisableConfirm: (v: boolean) => void
}

const UploadFileModalContext = createContext<UploadFileModalContextType | null>(null)

export function UploadFileModalProvider({ children }: { children: React.ReactNode }) {
  const [disableClose, setDisableClose] = useState(false)
  const [disableConfirm, setDisableConfirm] = useState(false)

  return (
    <UploadFileModalContext.Provider
      value={{ disableClose, disableConfirm, setDisableClose, setDisableConfirm }}
    >
      {children}
    </UploadFileModalContext.Provider>
  )
}

export function useUploadFileModal() {
  const ctx = useContext(UploadFileModalContext)
  if (!ctx) throw new Error("useUploadFileModal must be used inside UploadFileModalProvider")
  return ctx
}
