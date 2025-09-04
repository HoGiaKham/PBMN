export interface Workflow {
  id: number
  name: string
  nodes: any[]
  edges: any[]
  metadata?: any
  createdBy?: number
  updatedBy?: number
  createdAt?: string
  updatedAt?: string
}
