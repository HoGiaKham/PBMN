"use client"

import Modal from "@/components/common/modal/Modal"
import type { Channel } from "@/features/channel/types"
import {
  getQuickReplyTemplatesByChannelId,
  getTopicsByChannelId,
} from "@/features/conversation-quick-reply-template"
import type {
  QuickReplyTemplate,
  QuickReplyTemplateTopic,
} from "@/features/conversation-quick-reply-template"
import { useQuery } from "@tanstack/react-query"
import { useCallback, useState } from "react"
import TemplateList from "./QuickReplyTemplateList"
import QuickReplyTemplateModalForm from "./QuickReplyTemplateModalForm"
import QuickReplyTopicList from "./QuickReplyTopicList"
import QuickReplyTopicModalForm from "./QuickReplyTopicModalForm"
import { queryClientParams } from "@/lib/server"

interface Props {
  channel: Channel
}

export default function QuickReplyTab({ channel }: Props) {
  const [selectedTemplate, setSelectedTemplate] = useState<QuickReplyTemplate | undefined>()
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false)
  const [selectedTopic, setSelectedTopic] = useState<QuickReplyTemplateTopic | undefined>()
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false)

  const {
    data: templates = [],
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["quick-reply-templates", channel.id],
    queryFn: () => getQuickReplyTemplatesByChannelId(channel.id),
    ...queryClientParams,
  })

  const { data: topics = [], refetch: refetchTopics } = useQuery({
    queryKey: ["quick-reply-template-topics", channel.id],
    queryFn: () => getTopicsByChannelId(channel.id),
    ...queryClientParams,
  })

  // Template handlers
  const handleCreateTemplate = useCallback(() => {
    setSelectedTemplate(undefined)
    setIsTemplateModalOpen(true)
  }, [])

  const handleUpdateTemplate = useCallback((template: QuickReplyTemplate) => {
    setSelectedTemplate(template)
    setIsTemplateModalOpen(true)
  }, [])

  const handleCloseTemplate = useCallback(() => {
    setIsTemplateModalOpen(false)
    setSelectedTemplate(undefined)
  }, [])

  // Topic handlers
  const handleCreateTopic = useCallback(() => {
    setSelectedTopic(undefined)
    setIsTopicModalOpen(true)
  }, [])

  const handleUpdateTopic = useCallback((topic: QuickReplyTemplateTopic) => {
    setSelectedTopic(topic)
    setIsTopicModalOpen(true)
  }, [])

  const handleCloseTopic = useCallback(() => {
    setIsTopicModalOpen(false)
    setSelectedTopic(undefined)
  }, [])

  const handleTopicsChange = useCallback(() => {
    refetchTopics()
    refetch() // Also reload templates as they may reference topics
  }, [refetchTopics, refetch])

  return (
    <div className="p-3 space-y-3">
      {/* Header */}
      <div>
        <h1 className="text-base font-bold text-slate-800">Mẫu tin nhắn nhanh</h1>
        <p className="text-[0.8rem] text-slate-500 mt-1">
          Quản lý các template tin nhắn nhanh cho trang {channel.providerName}
        </p>
      </div>

      {/* Topics Management Section */}
      <QuickReplyTopicList
        topics={topics}
        onTopicsChange={handleTopicsChange}
        onCreate={handleCreateTopic}
        onEdit={handleUpdateTopic}
      />

      {/* Templates Section */}
      <TemplateList
        templates={templates}
        loading={isLoading || isRefetching}
        onRefresh={refetch}
        onEdit={handleUpdateTemplate}
        onCreate={handleCreateTemplate}
      />

      {/* Template Modal */}
      <Modal
        isOpen={isTemplateModalOpen}
        onClose={handleCloseTemplate}
        title={selectedTemplate ? "Cập nhật template" : "Thêm template mới"}
      >
        <QuickReplyTemplateModalForm
          template={selectedTemplate}
          onClose={handleCloseTemplate}
          onSuccess={() => {
            refetch()
            handleCloseTemplate()
          }}
          channelId={channel.id}
          topics={topics}
        />
      </Modal>

      {/* Topic Modal */}
      <Modal
        isOpen={isTopicModalOpen}
        onClose={handleCloseTopic}
        title={selectedTopic ? "Cập nhật chủ đề" : "Thêm chủ đề mới"}
      >
        <QuickReplyTopicModalForm
          topic={selectedTopic}
          onClose={handleCloseTopic}
          onSuccess={() => {
            handleTopicsChange()
            handleCloseTopic()
          }}
          channelId={channel.id}
        />
      </Modal>
    </div>
  )
}
