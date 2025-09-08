"use client"

import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { Clock } from "lucide-react"
import Link from "next/link"
import { useEffect } from "react"

export default function WorkflowLogsPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()

  useEffect(() => {
    setHeaderSectionPage({
      title: "Workflow Batches",
      subTitle: "Các batch theo cửa sổ thời gian",
      icon: <Clock className="text-primary" />,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setHeaderSectionPage])

  return (
    <section>
      <Link href={"/workflow-logs/batches"}>Xem Batches</Link>
    </section>
  )
}
