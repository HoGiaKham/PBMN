import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { LuX as X } from "react-icons/lu"
import { usePathname } from "next/navigation"
import { useEffect } from "react"

const typeClassMap = {
  success: "bg-success-bg text-success border border-success",
  error: "bg-danger-bg text-danger border border-danger",
  info: "bg-info-bg text-info border border-info",
  warning: "bg-warning-bg text-warning border border-warning",
}

export default function MessageToast() {
  const { message, clearMessage } = useMessageToastStore()
  const pathname = usePathname()

  useEffect(() => {
    clearMessage()
  }, [pathname, clearMessage])

  return (
    <>
      {message && (
        <div className="w-full p-content pb-0 flex gap-1">
          <div className="flex flex-col gap-2 flex-1">
            {message.map((msg, index) => (
              <div
                key={index}
                className={`w-full py-2.5 px-3.5 rounded-sm flex items-center justify-between gap-4 ${typeClassMap[msg.type]}`}
              >
                <p className="text-[0.8rem] font-semibold leading-normal">{msg.content}</p>
                <button type="button" onClick={clearMessage} className="text-inherit !outline-none">
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
