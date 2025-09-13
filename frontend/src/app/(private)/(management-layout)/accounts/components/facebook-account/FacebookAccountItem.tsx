import Button from "@/components/common/button/Button"
import { Account } from "@/features/account/types"
import { formatDate } from "@/lib/server"
import { Clock, Mail, SquarePen } from "lucide-react"
import Image from "next/image"
import { memo } from "react"

type FacebookAccountItemProps = {
  account: Account
  onView?: (account: Account) => void
}
const FacebookAccountItem = memo(({ account, onView }: FacebookAccountItemProps) => {
  return (
    <div
      key={account.id}
      className="relative overflow-hidden bg-white rounded-lg border border-line hover:border-primary transition-all h-full"
    >
      {/* Teal Glow Right */}
      {/* Cool Blue Glow Top */}
      <div
        className="absolute inset-0 z-0"
        style={{
          background: "#ffffff",
          backgroundImage: `radial-gradient(circle at top center,rgba(70, 130, 180, 0.5),transparent 70%)`,
          filter: "blur(80px)",
          backgroundRepeat: "no-repeat",
        }}
      />

      <div className="relative z-1 flex-1 p-4">
        <div className="flex items-start justify-between">
          <div className="flex gap-3">
            <div className="flex-shrink-0">
              <Image
                src={`https://graph.facebook.com/v23.0/${account.providerAccountId}/picture?type=large&access_token=${account.accountUsers[0].accessToken}`}
                alt="User avatar"
                width={50}
                height={50}
                className="rounded-md border border-line"
              />
            </div>
            <div className="flex-1">
              <h3 className="mt-1 mb-2 leading-none text-lg font-semibold text-gray-800">
                {account.providerAccountName}
              </h3>
              <p className="text-sm font-medium text-gray-500 truncate max-w-[180px]">
                ID: {account.providerAccountId}
              </p>
            </div>
          </div>
          <span className="text-sm px-2.5 py-0.5 flex items-center justify-center bg-primary-bg text-primary rounded-full font-semibold capitalize">
            {account.provider}
          </span>
        </div>

        {account.providerAccountEmail && (
          <p className="mt-4 mb-3.5 text-sm font-medium leading-none text-gray-500 flex items-center gap-2">
            <Mail size={16} />
            {account.providerAccountEmail}
          </p>
        )}

        {account.updatedAt && (
          <p className="mb-3.5 text-sm font-medium leading-none text-gray-500 flex items-center gap-2">
            <Clock size={16} />
            Cập nhật lần cuối {formatDate(account.updatedAt)}
          </p>
        )}

        {account.accountUsers[0]?.expiresAt && (
          <p className="italic mb-1 text-sm font-medium leading-none text-red-800 flex items-center gap-2">
            <Clock size={16} />
            Hết hạn lúc {formatDate(account.accountUsers[0]?.expiresAt)}
          </p>
        )}
      </div>

      <div className="relative z-1 flex items-center gap-2 border-t border-line px-2 py-2.5 bg-white/15 backdrop-blur-md rounded-b-md">
        <Button
          type="button"
          onClick={() => onView?.(account)}
          className="pl-2 pr-4 flex gap-2 items-center text-[0.9rem]"
        >
          <SquarePen size={18} />
          Xem chi tiết
        </Button>
      </div>
    </div>
  )
})

FacebookAccountItem.displayName = "FacebookAccountItem"

export default FacebookAccountItem
