"use client"

import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { TvMinimalPlay } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import FileCard, { AdMetadata, UploadFile } from "./components/FileCard"
import GlobalConfigSidebar from "./components/GlobalConfigSidebar"
import UploadButton from "./components/UploadButton"

export default function CreateAdsPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const [files, setFiles] = useState<UploadFile[]>([])
  const [globalConfig, setGlobalConfig] = useState<AdMetadata>({
    title: "",
    content: "",
    timeRun: new Date(),
    useGlobal: true
  })

  useEffect(() => {
    setHeaderSectionPage({
      title: "Tạo quảng cáo Facebook",
      subTitle: "Define & organize ads",
      icon: <TvMinimalPlay className="text-primary" />,
      actions: [],
    })
  }, [setHeaderSectionPage])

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
      setFiles((prev) =>
        prev.map((f, i) => (i === index ? { ...f, [field]: value } : f))
      )
    },
    []
  )

  const handleCardChange = useCallback(
    (index: number, value: AdMetadata) => {
      setFiles((prev) =>
        prev.map((f, i) => (i === index ? { ...f, adMetadata: { ...f.adMetadata, ...value } } : f))
      )
    },
    []
  )

  const handleRemoveFile = useCallback((index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const handleClearAll = useCallback(() => {
    setFiles([])
  }, [])

  const handleToggleGlobal = useCallback((index: number, value: boolean) => {
    setFiles((prev) =>
      prev.map((f, i) => (i === index ? { ...f, adMetadata: { ...f.adMetadata, useGlobal: value } } : f))
    )
  }, [])

  return (
    <section>
      <div className="flex flex-wrap">
        {/* Main content */}
        <div className="flex-1">
          <div className="w-full bg-white mb-3 py-3 px-content flex items-center justify-between border-b border-line">
            <div className="flex items-center gap-5">
              <UploadButton onChange={handleFileChange} />
              <p className="text-sm text-gray-600">
                Đã chọn {files.length}/10 file
              </p>
            </div>
            <button
              type="button"
              tabIndex={-1}
              onClick={handleClearAll}
              disabled={files.length <= 0}
              className="ml-4 px-3 py-1 rounded bg-red-500 text-white text-sm hover:bg-red-600"
            >
              Clear All
            </button>
          </div>
          <div className="p-content">
            <div className="grid gap-3 md:grid-cols-3">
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
        <GlobalConfigSidebar
          globalConfig={globalConfig}
          setGlobalConfig={setGlobalConfig}
        />
      </div>
    </section>
  )
}
