import { Option } from "@/components/common/form"
import { AdCreationMode } from "../enums"

export const creationOptions: Option<AdCreationMode>[] = [
  { value: AdCreationMode.CREATE_NEW, label: "Tạo quảng cáo" },
  { value: AdCreationMode.USE_EXISTING_POST, label: "Sử dụng bài viết có sẵn" },
]
