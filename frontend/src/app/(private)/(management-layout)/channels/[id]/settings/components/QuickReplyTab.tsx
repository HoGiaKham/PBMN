"use client"

import { Channel } from "@/features/channel/types"
import {
  QuickReplyTemplate,
  QuickReplyTemplateTopic,
  deleteQuickReplyTemplate,
  getQuickReplyTemplatesByChannelId,
  getTopicsByChannelId,
  createTopic,
  updateTopic,
  deleteTopic,
} from "@/features/conversation-quick-reply-template"
import { formatDate } from "@/lib/server"
import { showToast } from "@/components/common/ToastMessage"
import { useState, useCallback, useMemo, useRef } from "react"
import {
  LuCirclePlus as CirclePlus,
  LuPencilLine as PencilLine,
  LuTrash2 as Trash2,
  LuRotateCcw as RotateCcw,
  LuSave as Save,
  LuPlus as Plus,
} from "react-icons/lu"
import Modal from "@/components/common/modal/Modal"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import StatusBadge from "@/components/common/StatusBadge"
import SearchInput from "@/components/common/form/SearchInput"
import { useQuery } from "@tanstack/react-query"
import QuickReplyTemplateModalForm from "./QuickReplyTemplateModalForm"
import IconButton from "@/components/common/button/IconButton"
import Button from "@/components/common/button/Button"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import clsx from "clsx"

interface Props {
  channel: Channel
}

const TOPIC_COLORS = [
  { name: "Blue", hex: "#1E40AF" },
  { name: "Red", hex: "#B91C1C" },
  { name: "Green", hex: "#15803D" },
  { name: "Yellow", hex: "#A16207" },
  { name: "Purple", hex: "#6D28D9" },
  { name: "Pink", hex: "#BE185D" },
  { name: "Indigo", hex: "#4338CA" },
  { name: "Orange", hex: "#C2410C" },
  { name: "Teal", hex: "#0F766E" },
  { name: "Cyan", hex: "#0E7490" },
]

type TopicRow = QuickReplyTemplateTopic & { isNew?: boolean }

export default function QuickReplyTab({ channel }: Props) {
  const [selectedTemplate, setSelectedTemplate] = useState<QuickReplyTemplate | undefined>()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [searchName, setSearchName] = useState("")
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)

  // Topic management states
  const [topics, setTopics] = useState<TopicRow[]>([])
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null)
  const [editingTopicName, setEditingTopicName] = useState("")
  const [colorDropdownId, setColorDropdownId] = useState<string | null>(null)
  const editInputRef = useRef<HTMLInputElement>(null)

  const { data: templates = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["quick-reply-templates", channel.id],
    queryFn: () => getQuickReplyTemplatesByChannelId(channel.id),
  })

  const { data: topicsData = [], refetch: refetchTopics } = useQuery({
    queryKey: ["quick-reply-template-topics", channel.id],
    queryFn: () => getTopicsByChannelId(channel.id),
  })

  // Sync topics from query
  useMemo(() => {
    setTopics(topicsData)
  }, [topicsData])

  // Filter templates based on search
  const filteredTemplates = useMemo(() => {
    if (!searchName) return templates
    return templates.filter((t) =>
      t.topic?.name.toLowerCase().includes(searchName.toLowerCase()),
    )
  }, [templates, searchName])

  // Pagination
  const paginatedTemplates = useMemo(() => {
    const start = (page - 1) * limit
    const end = start + limit
    return filteredTemplates.slice(start, end)
  }, [filteredTemplates, page, limit])

  // Template handlers
  const handleCreate = useCallback(() => {
    setSelectedTemplate(undefined)
    setIsModalOpen(true)
  }, [])

  const handleUpdate = useCallback((template: QuickReplyTemplate) => {
    setSelectedTemplate(template)
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback(
    async (template: QuickReplyTemplate) => {
      if (!confirm(`Xóa template?`)) return

      try {
        const res = await deleteQuickReplyTemplate(template.id)
        if (res.success) {
          refetch()
          showToast({
            status: "success",
            title: "Xóa template",
            content: "Template đã được xóa thành công.",
          })
        }
      } catch (error) {
        console.error("Failed to delete template:", error)
        showToast({
          status: "failed",
          title: "Lỗi",
          content: "Không thể xóa template.",
        })
      }
    },
    [refetch],
  )

  const handleClose = useCallback(() => {
    setIsModalOpen(false)
    setSelectedTemplate(undefined)
  }, [])

  // Topic handlers
  const handleAddTopic = () => {
    const tempId = `temp-${Date.now()}`
    const newTopic: TopicRow = {
      id: tempId,
      name: "",
      color: TOPIC_COLORS[0].hex,
      channelId: channel.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isNew: true,
    }
    setTopics((prev) => [newTopic, ...prev])
    setEditingTopicId(tempId)
    setEditingTopicName("")
    setTimeout(() => editInputRef.current?.focus(), 0)
  }

  const handleSaveTopic = async (topic: TopicRow) => {
    if (!editingTopicName.trim()) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Tên topic không được để trống",
      })
      return
    }

    try {
      if (topic.isNew) {
        const created = await createTopic({
          name: editingTopicName.trim(),
          color: topic.color,
          channelId: channel.id,
        })
        setTopics((prev) => prev.map((t) => (t.id === topic.id ? created : t)))
        showToast({
          status: "success",
          title: "Thành công",
          content: `Topic "${created.name}" đã được tạo`,
        })
        refetchTopics()
      } else {
        const updated = await updateTopic(topic.id, {
          name: editingTopicName.trim(),
          color: topic.color,
        })
        setTopics((prev) => prev.map((t) => (t.id === topic.id ? updated : t)))
        showToast({
          status: "success",
          title: "Thành công",
          content: `Topic "${updated.name}" đã được cập nhật`,
        })
        refetchTopics()
      }
      setEditingTopicId(null)
      setEditingTopicName("")
    } catch (error: any) {
      console.error("Failed to save topic:", error)
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể lưu topic",
      })
    }
  }

  const handleDeleteTopic = async (topic: TopicRow) => {
    if (topic.isNew) {
      setTopics((prev) => prev.filter((t) => t.id !== topic.id))
      if (editingTopicId === topic.id) {
        setEditingTopicId(null)
        setEditingTopicName("")
      }
      return
    }

    if (!confirm(`Xóa topic "${topic.name}"? Các template thuộc topic này sẽ được chuyển về "Không có topic".`))
      return

    try {
      await deleteTopic(topic.id)
      setTopics((prev) => prev.filter((t) => t.id !== topic.id))
      showToast({
        status: "success",
        title: "Thành công",
        content: `Topic "${topic.name}" đã được xóa`,
      })
      refetchTopics()
      refetch() // Reload templates
    } catch (error) {
      console.error("Failed to delete topic:", error)
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Không thể xóa topic",
      })
    }
  }

  const startEditTopic = (topic: TopicRow) => {
    setEditingTopicId(topic.id)
    setEditingTopicName(topic.name)
    setTimeout(() => editInputRef.current?.focus(), 0)
  }

  const handleTopicColorChange = async (topic: TopicRow, newColor: string) => {
    try {
      if (topic.isNew) {
        setTopics((prev) => prev.map((t) => (t.id === topic.id ? { ...t, color: newColor } : t)))
      } else {
        const updated = await updateTopic(topic.id, {
          name: topic.name,
          color: newColor,
        })
        setTopics((prev) => prev.map((t) => (t.id === topic.id ? updated : t)))
        showToast({
          status: "success",
          title: "Thành công",
          content: "Đã cập nhật màu topic",
        })
        refetchTopics()
      }
      setColorDropdownId(null)
    } catch (error: any) {
      console.error("Failed to update color:", error)
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể cập nhật màu",
      })
    }
  }

  const columns: DataColumn<QuickReplyTemplate>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] text-center",
        render: (_: any, row: QuickReplyTemplate) => (
          <div className="flex justify-center items-center gap-2">
            <button
              onClick={() => handleUpdate(row)}
              tabIndex={-1}
              className="group p-2 rounded-full hover:bg-primary/10 transition"
              title="Chỉnh sửa"
            >
              <PencilLine
                size={15}
                className="text-primary group-hover:scale-110 transition-transform"
              />
            </button>
            <button
              onClick={() => handleDelete(row)}
              tabIndex={-1}
              className="group p-2 rounded-full hover:bg-red-100 transition"
              title="Xoá"
            >
              <Trash2
                size={15}
                className="text-red-600 group-hover:scale-110 transition-transform"
              />
            </button>
          </div>
        ),
      },
      {
        key: "topic",
        label: "Topic",
        render: (_: any, row: QuickReplyTemplate) =>
          row.topic ? (
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: row.topic.color }}
              />
              <span className="text-sm font-medium">{row.topic.name}</span>
            </div>
          ) : (
            <span className="text-sm text-slate-400 italic">Không có topic</span>
          ),
      },
      {
        key: "messages",
        label: "Số message",
        className: "w-[120px]",
        render: (_: any, row: QuickReplyTemplate) => (
          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
            {row.messages?.length || 0} message
          </span>
        ),
      },
      {
        key: "isActive",
        field: "isActive",
        label: "Trạng thái",
        className: "w-[100px]",
        render: (value: boolean) => <StatusBadge variant={value ? "active" : "inactive"} />,
      },
      {
        key: "order",
        field: "order",
        label: "Thứ tự",
        className: "w-[80px]",
        render: (value: number) => (
          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">{value}</span>
        ),
      },
      {
        key: "createdAt",
        field: "createdAt",
        label: "Ngày tạo",
        className: "w-[140px]",
        render: (_: any, row: QuickReplyTemplate) => (
          <div className="text-sm">{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
    ],
    [handleUpdate, handleDelete],
  )

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-base font-bold text-slate-800">Mẫu tin nhắn nhanh</h1>
        <p className="text-[0.8rem] text-slate-500 mt-1">
          Quản lý các template tin nhắn nhanh cho trang {channel.providerName}
        </p>
      </div>

      {/* Topics Management Section */}
      <div className="mb-6 bg-white rounded-lg border border-line p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-700">Quản lý Topics</h2>
          <Button onClick={handleAddTopic} variant="outline" size="sm">
            <Plus size={16} />
            Thêm topic
          </Button>
        </div>

        <div className="max-h-[200px] overflow-y-auto custom-scrollbar">
          {topics.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-sm text-slate-500">Chưa có topic nào</p>
            </div>
          ) : (
            <div className="space-y-2">
              {topics.map((topic) => (
                <div
                  key={topic.id}
                  className={clsx(
                    "flex items-center gap-3 p-2 rounded-lg border",
                    topic.isNew ? "border-blue-300 bg-blue-50" : "border-line hover:bg-slate-50",
                  )}
                >
                  {/* Color */}
                  <div className="relative">
                    <button
                      onClick={() => setColorDropdownId(colorDropdownId === topic.id ? null : topic.id)}
                      className="w-8 h-8 rounded-full border-2 border-white shadow-sm hover:scale-110 transition-transform"
                      style={{ backgroundColor: topic.color }}
                      title="Đổi màu"
                    />

                    {colorDropdownId === topic.id && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setColorDropdownId(null)} />
                        <div className="absolute left-0 top-full mt-1 z-20 bg-white border border-slate-300 rounded-lg shadow-lg p-2">
                          <div className="grid grid-cols-5 gap-1.5">
                            {TOPIC_COLORS.map((color) => (
                              <button
                                key={color.hex}
                                onClick={() => handleTopicColorChange(topic, color.hex)}
                                className={clsx(
                                  "w-6 h-6 rounded-full transition-all hover:scale-110",
                                  topic.color === color.hex && "ring-2 ring-offset-2 ring-primary",
                                )}
                                style={{ backgroundColor: color.hex }}
                                title={color.name}
                              />
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Name */}
                  <div className="flex-1">
                    {editingTopicId === topic.id ? (
                      <input
                        ref={editInputRef}
                        type="text"
                        value={editingTopicName}
                        onChange={(e) => setEditingTopicName(e.target.value)}
                        placeholder="Nhập tên topic..."
                        className="w-full px-3 py-1.5 text-sm border border-blue-300 rounded focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSaveTopic(topic)
                          if (e.key === "Escape") {
                            if (topic.isNew) {
                              handleDeleteTopic(topic)
                            } else {
                              setEditingTopicId(null)
                              setEditingTopicName("")
                            }
                          }
                        }}
                      />
                    ) : (
                      <button
                        onClick={() => startEditTopic(topic)}
                        className="text-sm font-medium text-slate-800 hover:text-primary text-left w-full transition-colors"
                      >
                        {topic.name}
                      </button>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <SingleIconButton
                      onClick={() => handleSaveTopic(topic)}
                      title="Lưu"
                      variant="primary"
                      disabled={!editingTopicName.trim() || editingTopicId !== topic.id}
                      icon={<Save size={16} />}
                    />
                    <SingleIconButton
                      onClick={() => handleDeleteTopic(topic)}
                      title="Xóa"
                      variant="danger"
                      icon={<Trash2 size={16} />}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Templates Section */}
      <div className="mb-3 flex items-center justify-between">
        <SearchInput
          className="w-[400px]"
          placeholder="Tìm kiếm theo topic..."
          onChange={(value) => {
            setSearchName(value)
            setPage(1)
          }}
          debounceDelay={300}
        />
        <div className="flex items-center gap-2">
          <IconButton tabIndex={-1} size="sm" type="button" variant="outline" onClick={() => refetch()}>
            <RotateCcw size={19} />
            Làm mới
          </IconButton>
          <IconButton tabIndex={-1} size="sm" type="button" variant="primary" onClick={handleCreate}>
            <CirclePlus size={19} />
            Tạo template
          </IconButton>
        </div>
      </div>

      {/* Table */}
      <DataTable
        data={paginatedTemplates}
        columns={columns}
        loading={isLoading || isRefetching}
        page={page}
        limit={limit}
        totalItems={filteredTemplates.length}
        onPageChange={setPage}
        setLimit={setLimit}
      />

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleClose}
        title={selectedTemplate ? "Cập nhật template" : "Thêm template mới"}
      >
        <QuickReplyTemplateModalForm
          template={selectedTemplate}
          onClose={handleClose}
          onSuccess={() => {
            refetch()
            handleClose()
          }}
          channelId={channel.id}
          topics={topics.filter((t) => !t.isNew)}
        />
      </Modal>
    </div>
  )
}
