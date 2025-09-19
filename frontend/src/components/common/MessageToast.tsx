import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { SquareX } from "lucide-react"
import { usePathname } from "next/navigation"
import { useEffect } from "react"

const typeClassMap = {
  success: "bg-green-100 text-green-800 border border-green-400",
  error: "bg-red-100 text-red-800 border border-red-400",
  info: "bg-blue-100 text-blue-800 border border-blue-400",
  warning: "bg-yellow-100 text-yellow-800 border border-yellow-400",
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
          <div className="flex flex-col gap-3 flex-1">
            {message.map((msg, index) => (
              <div
                key={index}
                className={`w-full py-3 pl-5 pr-3 rounded-df shadow-md flex items-center justify-between gap-4 ${typeClassMap[msg.type]}`}
              >
                <p className="text-[15px] font-semibold leading-normal">{msg.content}</p>
                <button
                  type="button"
                  onClick={clearMessage}
                  className="text-inherit !outline-none opacity-55"
                >
                  <SquareX size={26} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
