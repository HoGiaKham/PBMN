"use client"

import { createContext, useContext, useEffect, useMemo, useCallback, ReactNode, useState } from "react"
import { getChannelSettingsBatch } from "@/features/channel/services/channel-service"
import { ChannelSettingsDto } from "@/features/channel/types"
import { Tag } from "@/features/conversation-tags/types/tag.types"
import { QuickReplyTemplate } from "@/features/conversation-quick-reply-template"

interface ChannelSettingsContextValue {
  settings: Record<number, ChannelSettingsDto>
  allTags: Tag[]
  allUsers: Array<{ id: number; fullName: string }> // Users từ tất cả channels
  loading: boolean
  
  getSettings: (channelId: number) => ChannelSettingsDto | undefined
  refreshSettings: () => Promise<void>
}

const ChannelSettingsContext = createContext<ChannelSettingsContextValue | null>(null)

export function ChannelSettingsProvider({
  children,
  channelIds,
}: {
  children: ReactNode
  channelIds: number[]
}) {
  const [settings, setSettings] = useState<Record<number, ChannelSettingsDto>>({})
  const [loading, setLoading] = useState(false)

  const channelIdsStr = useMemo(() => channelIds.join(","), [channelIds])

  useEffect(() => {
    const loadSettings = async () => {
      if (channelIds.length === 0) {
        setSettings({})
        return
      }

      setLoading(true)
      try {
        const settingsData = await getChannelSettingsBatch(channelIds)
        setSettings(settingsData)
      } catch (error) {
        console.error("Failed to load channel settings:", error)
      } finally {
        setLoading(false)
      }
    }

    loadSettings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelIdsStr])

  const allTags = useMemo(() => {
    const tagsMap = new Map<string, Tag>()
    
    Object.values(settings).forEach((setting: ChannelSettingsDto) => {
      if (setting.tags) {
        setting.tags.forEach((tag: Tag) => {
          if (!tagsMap.has(tag.globalKey)) {
            tagsMap.set(tag.globalKey, tag)
          }
        })
      }
    })
    
    return Array.from(tagsMap.values())
  }, [settings])

  const allUsers = useMemo(() => {
    const usersMap = new Map<number, { id: number; fullName: string }>()
    
    Object.values(settings).forEach((setting: ChannelSettingsDto) => {
      if (setting.users) {
        setting.users.forEach((user: { id: number; fullName: string }) => {
          if (!usersMap.has(user.id)) {
            usersMap.set(user.id, user)
          }
        })
      }
    })
    
    return Array.from(usersMap.values())
  }, [settings])

  const getSettings = useMemo(
    () => (channelId: number): ChannelSettingsDto | undefined => {
      return settings[channelId]
    },
    [settings],
  )

  const refreshSettings = useCallback(async () => {
    if (channelIds.length === 0) {
      setSettings({})
      return
    }

    setLoading(true)
    try {
      const settingsData = await getChannelSettingsBatch(channelIds)
      setSettings(settingsData)
    } catch (error) {
      console.error("Failed to load channel settings:", error)
    } finally {
      setLoading(false)
    }
  }, [channelIds])

  const value: ChannelSettingsContextValue = useMemo(
    () => ({
      settings,
      allTags,
      allUsers,
      loading,
      getSettings,
      refreshSettings,
    }),
    [settings, allTags, allUsers, loading, getSettings, refreshSettings],
  )

  return (
    <ChannelSettingsContext.Provider value={value}>
      {children}
    </ChannelSettingsContext.Provider>
  )
}

export function useChannelSettingsContext() {
  const context = useContext(ChannelSettingsContext)
  if (!context) {
    throw new Error("useChannelSettingsContext must be used within ChannelSettingsProvider")
  }
  return context
}

