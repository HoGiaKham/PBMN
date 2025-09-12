"use client"

import { useState, useCallback } from "react"
import FileCard, { UploadFile } from "./components/FileCard"

export default function CreateAdsPage() {
  const [files, setFiles] = useState<UploadFile[]>([])
  const [globalConfig, setGlobalConfig] = useState({
    title: "",
    content: "",
    timeRun: "",
  })

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files).map((file) => ({
        file,
        title: "",
        content: "",
        timeRun: "",
        previewUrl: URL.createObjectURL(file),
        useGlobal: false, // mặc định dùng config riêng
      }))
      setFiles((prev) => {
        const combined = [...prev, ...selected]
        return combined.length > 10 ? combined.slice(0, 10) : combined
      })
    }
  }, [])

  const handleInputChange = useCallback(
    (index: number, field: keyof UploadFile, value: string) => {
      setFiles((prev) =>
        prev.map((f, i) => (i === index ? { ...f, [field]: value } : f))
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
      prev.map((f, i) => (i === index ? { ...f, useGlobal: value } : f))
    )
  }, [])

  return (
    <section>
      <div className="flex flex-wrap">
        {/* Sidebar */}
        <div className="relative w-[350px] h-screen-minus-header-section">
          <div className="fixed bottom-0 w-[350px] h-screen-minus-header-section bg-white pl-content py-content">
            <div className="bg-slate-50 rounded-md border border-line p-3 w-full h-full space-y-3">
              <h3 className="font-bold">Cấu hình chung</h3>
              <div>
                <label className="block text-sm font-semibold">Tiêu đề</label>
                <input
                  type="text"
                  value={globalConfig.title}
                  onChange={(e) =>
                    setGlobalConfig((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="w-full border rounded px-2 py-1 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold">Nội dung</label>
                <textarea
                  value={globalConfig.content}
                  onChange={(e) =>
                    setGlobalConfig((prev) => ({ ...prev, content: e.target.value }))
                  }
                  className="w-full border rounded px-2 py-1 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold">Thời gian chạy</label>
                <input
                  type="datetime-local"
                  value={globalConfig.timeRun}
                  onChange={(e) =>
                    setGlobalConfig((prev) => ({ ...prev, timeRun: e.target.value }))
                  }
                  className="w-full border rounded px-2 py-1 text-sm"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div className="p-content flex-1">
          <div className="w-full bg-slate-100 mb-3 py-3 px-4 flex items-center justify-between">
            <input
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleFileChange}
            />
            {files.length > 0 && (
              <button
                onClick={handleClearAll}
                className="ml-4 px-3 py-1 rounded bg-red-500 text-white text-sm hover:bg-red-600"
              >
                Clear All
              </button>
            )}
          </div>

          <p className="text-sm text-gray-600 mb-2">
            Đã chọn {files.length}/10 file
          </p>

          <div className="grid gap-3 md:grid-cols-3">
            {files.map((f, index) => (
              <FileCard
                key={index}
                fileData={f}
                index={index}
                onChange={handleInputChange}
                onRemove={handleRemoveFile}
                onToggleGlobal={handleToggleGlobal}
                globalConfig={globalConfig}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
