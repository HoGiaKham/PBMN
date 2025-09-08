export interface Workflow {
  id: number
  name: string
  isRunning: boolean
  nodes: any[]
  edges: any[]
  metadata?: any
  createdBy?: number
  updatedBy?: number
  createdAt?: string
  updatedAt?: string
}
