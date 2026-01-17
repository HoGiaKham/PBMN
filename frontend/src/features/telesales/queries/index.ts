// Telesales Data Queries
export {
  useTelesalesUserSettingsQuery,
  useTaskStatisticsQuery,
  useUserChannelsAndFlowDataQuery,
} from "./useTelesalesDataQuery"

// Telesales Flow Assignment Queries
export {
  useTelesalesFlowAssignmentsQuery,
  useTelesalesFlowAssignmentQuery,
  useAssignableChannelsQuery,
  useResolveTelesalesFlowUsersQuery,
  useLeadFlowAssignmentMatrixQuery,
  ASSIGNMENT_FLOW_KEY,
} from "./useTelesalesFlowAssignmentQuery"

// Telesales Flow Data Queries
export { useTelesalesFlowDataQuery } from "./useTelesalesFlowDataQuery"

// Telesales Marketing Tasks Queries
export { useTelesalesMarketingTasksQuery } from "./useTelesalesMarketingTasksQuery"

// Telesales Tasks Queries
export { useTelesalesTasksQuery, useTelesalesTaskQuery } from "./useTelesalesTasksQuery"

// Telesales Task Status Queries
export {
  useTelesalesTaskStatusesQuery,
  useTelesalesTaskStatusQuery,
  useTelesalesTaskStatusByCodeQuery,
  useAllTelesalesTaskStatusesQuery,
} from "./useTelesalesTaskStatusQuery"
