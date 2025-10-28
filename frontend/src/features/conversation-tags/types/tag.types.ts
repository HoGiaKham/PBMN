export interface Tag {
  id: number
  name: string
  color: string
  globalKey: string
  channelId: number
  createdBy?: number
  creator?: {
    id: number
    username: string
    fullName?: string
  }
  createdAt: string
  updatedAt: string
}

export interface CreateTagDto {
  name: string
  color?: string
  channelId: number
}

export interface UpdateTagDto {
  name?: string
  color?: string
}

export interface AssignTagDto {
  conversationId: number
  tagId: number
}
