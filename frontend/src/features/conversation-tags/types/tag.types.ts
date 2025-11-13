export interface Tag {
  id: string
  name: string
  color: string
  globalKey: string
  channelId: string
  createdBy?: string
  creator?: {
    id: string
    username: string
    fullName?: string
  }
  createdAt: string
  updatedAt: string
}

export interface CreateTagDto {
  name: string
  color?: string
  channelId: string
}

export interface UpdateTagDto {
  name?: string
  color?: string
}

export interface AssignTagDto {
  conversationId: string
  tagId: string
}
