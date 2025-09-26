"use client"

import Modal from "@/components/common/modal/Modal"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useFilesQuery } from "@/hooks/queries/useFilesQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { getRuntimeConfig } from "@/lib/server"
import { ClipboardList, PlayCircle, RotateCcw } from "lucide-react"
import Image from "next/image"
import { useEffect, useState } from "react"

export default function MyFilesPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const { page, setPage } = useTablePagination(1)
  const { data, refetch } = useFilesQuery({ page, limit: 30 })
  const { MINIO_PUBLIC_URL } = getRuntimeConfig()

  const [previewFile, setPreviewFile] = useState<any | null>(null)

  useEffect(() => {
    setHeaderSectionPage({
      title: "File của tôi",
      subTitle: "Theo dõi và quản lý file hệ thống của bạn",
      icon: <ClipboardList className="text-primary" />,
      actions: [
        {
          icon: <RotateCcw size={16} />,
          variant: "outline",
          type: "reset",
          onClick: () => {
            refetch()
          },
        },
      ],
    })
  }, [setHeaderSectionPage, refetch])

  return (
    <div className="p-content space-y-6">
      <div className="overflow-x-auto border rounded-md">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left font-medium text-gray-700">File</th>
              <th className="px-4 py-2 text-left font-medium text-gray-700">Kích thước</th>
              <th className="px-4 py-2 text-left font-medium text-gray-700">Loại</th>
              <th className="px-4 py-2 text-left font-medium text-gray-700">Ngày tải lên</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data?.data.map((file) => {
              const fileUrl =
                MINIO_PUBLIC_URL && file.bucket && file.relativePath
                  ? `${MINIO_PUBLIC_URL}/${file.bucket}/${file.relativePath}`
                  : undefined

              return (
                <tr key={file.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-3">
                      <div className="w-[50px] h-[50px]">
                        {file.mimeType?.startsWith("image/") && fileUrl ? (
                          <div
                            className="w-full h-full overflow-hidden rounded cursor-pointer relative"
                            onClick={() => setPreviewFile({ ...file, url: fileUrl })}
                          >
                            <Image
                              src={fileUrl}
                              alt={file.originalName}
                              fill
                              sizes="50px"
                              className="object-cover"
                            />
                          </div>
                        ) : file.mimeType?.startsWith("video/") && fileUrl ? (
                          <button
                            onClick={() => setPreviewFile({ ...file, url: fileUrl })}
                            className="flex items-center justify-center w-full h-full bg-gray-200 rounded hover:bg-gray-300"
                          >
                            <PlayCircle size={24} className="text-blue-600" />
                          </button>
                        ) : (
                          <span className="text-gray-500 text-xs">Không preview</span>
                        )}
                      </div>

                      {file.originalName}
                    </div>
                  </td>
                  <td className="px-4 py-2">{(file.size / 1024).toFixed(1)} KB</td>
                  <td className="px-4 py-2">{file.mimeType}</td>
                  <td className="px-4 py-2">
                    {new Date(file.createdAt).toLocaleString("vi-VN")}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && (
        <div className="flex justify-between items-center">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            className="px-3 py-1 text-sm rounded border bg-white hover:bg-gray-100 disabled:opacity-50"
          >
            Trang trước
          </button>
          <span className="text-sm text-gray-600">
            Trang {data.page} / {Math.ceil(data.total / data.limit)}
          </span>
          <button
            disabled={data.page * data.limit >= data.total}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1 text-sm rounded border bg-white hover:bg-gray-100 disabled:opacity-50"
          >
            Trang sau
          </button>
        </div>
      )}
      <Modal isOpen={!!previewFile} title="Preview" onClose={() => setPreviewFile(null)}>
        {previewFile && (
          <div className="min-w-[50vw] h-[80vh] p-4">
            {previewFile.mimeType.startsWith("image/") ? (
              <div className="relative h-full w-full flex justify-center">
                <Image
                  src={previewFile.url}
                  alt={previewFile.originalName}
                  fill
                  sizes="100vw"
                  className="object-contain"
                />
              </div>
            ) : previewFile.mimeType.startsWith("video/") ? (
              <video controls className="h-full mx-auto">
                <source src={previewFile.url} type={previewFile.mimeType} />
                Trình duyệt không hỗ trợ video.
              </video>
            ) : (
              <p>Không thể preview loại file này</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
