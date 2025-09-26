"use client"

import Modal from "@/components/common/modal/Modal"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useFilesQuery } from "@/hooks/queries/useFilesQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { getRuntimeConfig } from "@/lib/server"
import { ClipboardList, PlayCircle, RotateCcw } from "lucide-react"
import Image from "next/image"
import { useEffect, useMemo, useState } from "react"
import { UploadFile } from "@/features/file-upload/types/upload-file"

export default function MyFilesPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const { page, limit, setPage, setLimit } = useTablePagination()
  const { data, refetch, isLoading, isRefetching } = useFilesQuery({ page, limit })
  const { MINIO_PUBLIC_URL } = getRuntimeConfig()

  const [previewFile, setPreviewFile] = useState<(UploadFile & { url?: string }) | null>(null)

  // Header config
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
          onClick: () => void refetch(),
        },
      ],
    })
  }, [setHeaderSectionPage, refetch])

  // Định nghĩa cột cho DataTable
  const columns: DataColumn<UploadFile>[] = useMemo(
    () => [
      {
        key: "preview",
        label: "File",
        render: (_: any, row: UploadFile) => {
          const fileUrl =
            MINIO_PUBLIC_URL && row.bucket && row.relativePath
              ? `${MINIO_PUBLIC_URL}/${row.bucket}/${row.relativePath}`
              : undefined

          return (
            <div className="flex items-center gap-3">
              <div className="w-[50px] h-[50px]">
                {row.mimeType?.startsWith("image/") && fileUrl ? (
                  <div
                    className="w-full h-full overflow-hidden rounded cursor-pointer relative"
                    onClick={() => setPreviewFile({ ...row, url: fileUrl })}
                  >
                    <Image
                      src={fileUrl}
                      alt={row.originalName}
                      fill
                      sizes="50px"
                      className="object-cover"
                    />
                  </div>
                ) : row.mimeType?.startsWith("video/") && fileUrl ? (
                  <button
                    onClick={() => setPreviewFile({ ...row, url: fileUrl })}
                    className="flex items-center justify-center w-full h-full bg-gray-200 rounded hover:bg-gray-300"
                  >
                    <PlayCircle size={24} className="text-blue-600" />
                  </button>
                ) : (
                  <span className="text-gray-500 text-xs">Không preview</span>
                )}
              </div>
              {row.originalName}
            </div>
          )
        },
      },
      {
        key: "size",
        label: "Kích thước",
        render: (_: any, row: UploadFile) => `${(row.size / 1024).toFixed(1)} KB`,
      },
      { key: "mimeType", field: "mimeType", label: "Loại" },
      {
        key: "createdAt",
        label: "Ngày tải lên",
        render: (_: any, row: UploadFile) => new Date(row.createdAt).toLocaleString("vi-VN"),
      },
    ],
    [MINIO_PUBLIC_URL],
  )

  return (
    <section>
      <div className="p-content">
        <DataTable
          data={data?.data || []}
          columns={columns}
          loading={isLoading || isRefetching}
          page={data?.page ?? page}
          limit={data?.limit ?? limit}
          totalItems={data?.total ?? 0}
          onPageChange={setPage}
          setLimit={setLimit}
        />
      </div>

      {/* Modal preview */}
      <Modal isOpen={!!previewFile} title="Preview" onClose={() => setPreviewFile(null)}>
        {previewFile && (
          <div className="min-w-[50vw] h-[80vh] p-4">
            {previewFile.mimeType.startsWith("image/") ? (
              <div className="relative h-full w-full flex justify-center">
                <Image
                  src={previewFile.url!}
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
    </section>
  )
}
