export interface TelesalesTaskStatisticRequest {
  fromDate: Date
  toDate: Date
  groupId?: string
  flowId?: string
}

export interface TelesalesTaskStatisticUser {
  userId: string
  fullName: string
  taskCount: number
  percentage: number
}

export interface TelesalesTaskStatisticFlow {
  flowId: string
  flowName: string
  totalTasks: number
  users: TelesalesTaskStatisticUser[]
}

export interface TelesalesTaskStatisticGroup {
  groupId: string
  groupName: string
  totalTasks: number
  flows: TelesalesTaskStatisticFlow[]
}

export interface TelesalesTaskStatisticResponse {
  range: {
    fromDate: string
    toDate: string
  }
  groups: TelesalesTaskStatisticGroup[]
}

