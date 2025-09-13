"use client"

import { Account } from "@/features/account/types"
import { AdChannel } from "@/features/channel/types"
import { useAccountsWithAdChannelsQuery } from "@/hooks/queries/useAccountsAdChannelsQuery"
import { useCallback, useEffect, useState } from "react"
import FileCard, { AdMetadata, UploadFile } from "./components/FileCard"
import GlobalConfigSidebar from "./components/GlobalConfigSidebar"
import UploadButton from "./components/UploadButton"
import AdAccountDropdown from "../ad-channels/components/dropdowns/AdAccountDropdown"

export default function CreateAdsPage() {
  const [files, setFiles] = useState<UploadFile[]>([])
  const [globalConfig, setGlobalConfig] = useState<AdMetadata>({
    title: "",
    content: "",
    timeRun: new Date(),
    useGlobal: true,
  })
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null)
  const [selectedAdChannel, setSelectedAdChannel] = useState<AdChannel | null>(null)

  const { data: accounts } = useAccountsWithAdChannelsQuery({ isActive: true })

  useEffect(() => {
    if (!accounts || accounts.length <= 0) return
    const account = accounts[0]
    setSelectedAccount(account)
    setSelectedAdChannel(account.accountAdChannels[0].adChannel)
  }, [accounts])

  useEffect(() => {
    return () => {
      // cleanup khi component bị unmount
      files.forEach((f) => {
        if (f.previewUrl) URL.revokeObjectURL(f.previewUrl)
      })
    }
  }, [files])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files).map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
        adMetadata: {
          title: "",
          content: "",
          timeRun: undefined,
          useGlobal: true,
        },
      }))
      setFiles((prev) => {
        const combined = [...prev, ...selected]
        return combined.length > 10 ? combined.slice(0, 10) : combined
      })
    }
  }, [])

  const handleInputChange = useCallback(
    (index: number, field: keyof AdMetadata, value?: string | Date) => {
      setFiles((prev) => prev.map((f, i) => (i === index ? { ...f, [field]: value } : f)))
    },
    [],
  )

  const handleCardChange = useCallback((index: number, value: AdMetadata) => {
    setFiles((prev) =>
      prev.map((f, i) => (i === index ? { ...f, adMetadata: { ...f.adMetadata, ...value } } : f)),
    )
  }, [])

  const handleRemoveFile = useCallback((index: number) => {
    setFiles((prev) => {
      const fileToRemove = prev[index]
      if (fileToRemove?.previewUrl) {
        URL.revokeObjectURL(fileToRemove.previewUrl)
      }
      return prev.filter((_, i) => i !== index)
    })
  }, [])

  const handleClearAll = useCallback(() => {
    setFiles((prev) => {
      prev.forEach((f) => {
        if (f.previewUrl) URL.revokeObjectURL(f.previewUrl)
      })
      return []
    })
  }, [])

  const handleToggleGlobal = useCallback((index: number, value: boolean) => {
    setFiles((prev) =>
      prev.map((f, i) =>
        i === index ? { ...f, adMetadata: { ...f.adMetadata, useGlobal: value } } : f,
      ),
    )
  }, [])

  return (
    <section>
      <div className="flex flex-wrap">
        {/* Main content */}
        <div className="flex-1">
          <div className="w-full bg-white mb-3 py-3 px-content flex items-center justify-between border-b border-line">
            <div className="flex items-center gap-5">
              <AdAccountDropdown
                accounts={accounts}
                selectedAccountId={selectedAccount?.id}
                selectedChannelId={selectedAdChannel?.id}
                onSelectChannel={(channelId, accountId) => {
                  console.log(channelId, accountId)
                }}
              />
              <UploadButton onChange={handleFileChange} />
              <p className="text-sm text-gray-600">Đã chọn {files.length}/10 file</p>
            </div>
            <button
              type="button"
              tabIndex={-1}
              onClick={handleClearAll}
              disabled={files.length <= 0}
              className="pl-2.5 pr-4 py-2 leading-0 flex items-center gap-2.5 rounded bg-primary hover:bg-primary-hover text-white text-[0.8rem] font-bold"
            >
              Xóa tất cả
            </button>
          </div>
          <div className="p-content">
            <div className="grid gap-6 md:grid-cols-2">
              {files.map((f, index) => (
                <FileCard
                  key={index}
                  fileData={f}
                  index={index}
                  onChange={handleInputChange}
                  onCardChange={handleCardChange}
                  onRemove={handleRemoveFile}
                  onToggleGlobal={handleToggleGlobal}
                  globalConfig={globalConfig}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <GlobalConfigSidebar globalConfig={globalConfig} setGlobalConfig={setGlobalConfig} />
      </div>
    </section>
  )
}
