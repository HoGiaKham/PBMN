import SearchInput from "@/components/common/form/SearchInput"
import { useChannelsQuery } from "@/hooks/queries/useChannelsQuery"
import Image from "next/image"
import Link from "next/link"

export default function FacebookPageMenu() {
  const { data } = useChannelsQuery({ isActive: true })

  return (
    <div className="">
      <div className="mb-3 flex items-center gap-3">
        <SearchInput 
          className="w-[400px]"
        />
        <p className="text-sm font-semibold">{data?.length} trang đã được kết nối</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2">
        {data?.map((item) => (
          <Link
            key={item.id}
            href={`chat/${item.id}`}
            className="block bg-white rounded-df p-1.5 border border-line hover:border-primary"
          >
            <div className="flex gap-2">
              <Image
                src={`https://graph.facebook.com/v23.0/${item.providerId}/picture?type=large`}
                alt={`${item.accountId} avatar`}
                width={56}
                height={56}
                className="min-w-[56px] max-h-[56px] rounded-sm"
              />
              <div>
                <div className="font-semibold text-[0.85rem] text-slate-900 leading-normal mb-1 line-clamp-1">
                  {item.providerName}
                </div>
                <div className="text-[0.775rem] text-slate-700 font-medium mb-1">
                  ID: {item.providerId}
                </div>
                <p className="text-[0.775rem]">
                  Đồng bộ
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
