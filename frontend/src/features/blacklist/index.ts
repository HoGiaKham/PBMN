// Types
export type {
  BlacklistPhone,
  CreateBlacklistPhoneDto,
  UpdateBlacklistPhoneDto,
  GetBlacklistPhonesParams,
} from "./types/blacklist-phone.types"

// Services
export {
  getAllBlacklistPhones,
  createBlacklistPhone,
  updateBlacklistPhone,
  deleteBlacklistPhone,
} from "./services/blacklist-phone.service"

