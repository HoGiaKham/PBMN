import { FacebookPageWithStatus } from '@/features/facebook/types'
import clsx from 'clsx'
import Image from 'next/image'
import React from 'react'

export interface FacebookPageItemProps {
  page: FacebookPageWithStatus
  selected: boolean
  setSelectedChannels?: (page: FacebookPageWithStatus, checked: boolean) => void
}

const FacebookPageItem: React.FC<FacebookPageItemProps> = ({
  page,
  selected,
  setSelectedChannels,
}) => {
  return (
    <div
      onClick={() => setSelectedChannels?.(page, !selected)}
      className={clsx(
        'flex gap-3 w-full relative p-2.5 border rounded-md bg-gray-50 hover:shadow-sm transition cursor-pointer',
        selected ? 'shadow border-primary' : 'border-line',
      )}
    >
      {/* (Hidden) Checkbox để giữ logic cũ nếu cần */}
      <input type="checkbox" checked={selected} readOnly className="hidden" />

      {/* Badge trạng thái */}

      {page.picture?.data?.url && (
        <Image
          src={page.picture.data.url}
          alt={`${page.name} avatar`}
          width={50}
          height={50}
          className="max-w-[50px] max-h-[50px] rounded-md object-cover"
        />
      )}
      <div className="flex-1">
        <div className="font-semibold text-base">{page.name}</div>
        <div className="flex gap-8 items-center">
          <div
            className={clsx(
              'flex items-center gap-1.5 min-w-max text-sm font-semibold mt-1',
              page.isActive ? 'text-green-900' : 'text-red-800',
            )}
          >
            <p
              className={clsx(
                'w-[6px] h-[6px] rounded-full relative top-[-1px]',
                page.isActive ? 'bg-green-900' : 'bg-red-800',
              )}
            ></p>
            <span>{page.isActive ? 'Đã kích hoạt' : 'Chưa kích hoạt'}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default React.memo(FacebookPageItem)
