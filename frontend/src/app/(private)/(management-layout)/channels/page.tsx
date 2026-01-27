"use client"

import PageHeader from "@/components/common/PageHeader"
import { LuFolder as Folder } from "react-icons/lu"
import FacebookPageMenu from "./components/FacebookPageMenu"

export default function ChannelPage() {

  return (
    <div className="p-content">
      <PageHeader
        title= "Quản lý trang Facebook"
        subTitle= "Theo dõi và quản lý các trang Facebook của bạn"
        icon= {<Folder className="text-primary" />}
         actions= {[]}
        />
      <FacebookPageMenu />
    </div>
  )
}
