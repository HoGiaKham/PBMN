export interface FacebookVideo {
  id: string
  title?: string
  description?: string
  created_time?: string
  length?: number
  status?: string | { processing_progress?: number; video_status?: string }
  picture?: string
  source?: string
  permalink_url?: string
}
