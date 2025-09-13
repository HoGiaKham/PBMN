import { useChannelsQuery } from "@/hooks/queries/useChannelsQuery"
import Image from "next/image"
import Link from "next/link"

export default function FacebookPageMenu() {
  const { data } = useChannelsQuery({ isActive: true })

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {data?.map((item) => (
        <Link
          key={item.id}
          href={`chat/${item.id}`}
          className="block bg-white rounded-md p-4 border border-line hover:border-primary"
        >
          <div className="flex gap-4">
            <Image
              src={`https://graph.facebook.com/v23.0/${item.providerId}/picture?type=large`}
              alt={`${item.accountId} avatar`}
              width={50}
              height={50}
              className="min-w-[50px] max-h-[50px] rounded-df border border-line"
            />
            <div>
              <div className="font-semibold text-[1.05rem] text-primary mb-2">
                {item.providerName}
              </div>
              <div className="text-sm text-gray-500 font-medium">ID: {item.providerId}</div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}
