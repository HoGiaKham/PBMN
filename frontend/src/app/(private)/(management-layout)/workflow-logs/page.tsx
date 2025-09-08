"use client"

import { redirect } from "next/navigation";

export default function WorkflowLogsPage() {
  redirect("/workflow-logs/batches");
}
