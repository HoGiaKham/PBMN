"use client"

import { type GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import { createContext, useContext } from "react"

export const GroupChannelChatContext = createContext<GroupChannelChat[]>([])

export const useGroupChannelChats = () => useContext(GroupChannelChatContext)
