"use client"

import PageHeader from "@/components/common/PageHeader"
import { LuHistory as History } from "react-icons/lu"
import Navigation from "./components/Navigation"

export default function ManagementLayout({ children }: { children: React.ReactNode }) {

  return (
    <div className="w-full">
      <PageHeader
        title= "Lịch sử xử lý"
        subTitle= "Theo dõi các hoạt động tự động và kết quả thực thi"
        icon= {<History className="text-primary" />}
     />
      <Navigation />
      {children}
    </div>
  )
}
