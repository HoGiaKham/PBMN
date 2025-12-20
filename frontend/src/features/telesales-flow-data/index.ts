// Types
export type {
  TelesalesFlowData,
  CreateTelesalesFlowDataDto,
  UpdateTelesalesFlowDataDto,
  GetTelesalesFlowDataParams,
} from "./types/telesales-flow-data.types"
export { TelesalesFlowDataType, ApproveStatus } from "./types/telesales-flow-data.types"

// Services
export {
  getAllTelesalesFlowData,
  getAllTelesalesFlowDataAdmin,
  getTelesalesFlowDataById,
  createTelesalesFlowData,
  updateTelesalesFlowData,
  deleteTelesalesFlowData,
  updateApproveStatusTelesalesFlowData,
} from "./services/telesales-flow-data.service"


