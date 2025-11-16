"use client"

import { BsDiagram3 } from "react-icons/bs"

export default function WorkflowTab() {
  return (
    <div className="h-full flex flex-col">
    

      {/* Content */}
      <div className="flex-1 overflow-auto bg-slate-50 p-6">
        <div className="bg-white rounded-lg border border-line p-8 text-center">
          <BsDiagram3 className="mx-auto text-gray-400 mb-4" size={48} />
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Quy trình xử lý</h2>
          <p className="text-gray-500">Nội dung quy trình xử lý sẽ được hiển thị tại đây</p>
        </div>
      </div>
    </div>
  )
}

