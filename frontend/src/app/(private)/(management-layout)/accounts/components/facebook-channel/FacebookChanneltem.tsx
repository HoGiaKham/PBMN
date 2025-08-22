import { FacebookPageWithStatus } from '@/features/facebook/types'
import clsx from 'clsx'
import Image from 'next/image'
import React, { useState } from 'react'
import { TASK_INFO } from './FacebookChannelList'
import { CircleCheckBig, CircleX } from 'lucide-react'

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
  const [imgSrc, setImgSrc] = useState(page.picture?.data?.url);

  return (
    <tr
      onClick={() => setSelectedChannels?.(page, !selected)}
      className="font-medium border-t border-line hover:bg-gray-50"
    >
      <td className="py-2.5 border-r border-b border-line">
        <div className="flex items-center justify-center">
          <label className="relative inline-flex items-center cursor-pointer mt-1">
            <input
              type="checkbox"
              checked={selected}
              readOnly
              className="sr-only peer"
            />
            <div
              className={clsx(
                'w-9 h-5 bg-gray-300 rounded-full peer',
                'peer-checked:bg-primary transition-colors duration-300',
                'peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/50',
              )}
            />
            <div
              className="absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full transition-all duration-300 peer-checked:translate-x-4 shadow"
            />
          </label>
        </div>
      </td>
      <td className="px-4 py-2.5 border-r border-b border-line">
        <div className="flex items-start gap-4">
          <Image
            src={imgSrc || "/images/small-logo.png"}
            alt={`${page.name} avatar`}
            width={36}
            height={36}
            className="min-w-[36px] min-h-[36px] rounded-df object-cover"
            onError={() => setImgSrc("/images/small-logo.png")}
          />
          <div className='flex-1'>
            <p className="font-semibold text-[0.85rem] tracking-tight -mt-px">{page.name}</p>
            <p className="mt-1 font-medium text-xs">
              ID: {page.id}
            </p>

          </div>
        </div>
      </td>
      <td className="px-4 py-2.5 border-r border-b border-line">
        <div className='flex items-center justify-start'>
          <div className={clsx(
            'min-w-max max-w-max text-xs font-semibold border px-3 py-0.5 rounded-full',
            page.isActive ? 'text-green-900 border-green-700 bg-green-100' : 'text-red-800 bg-red-100 border-red-700',
          )}>
            <span>{page.isActive ? 'Kích hoạt' : 'Ngừng hoạt động'}</span>
          </div>
        </div>
      </td>
      <td className="px-4 py-2.5 border-r border-b border-line">
        {page.business?.name && (
          <div className="w-full">
            <p className='font-semibold text-[0.85rem] tracking-tight -mt-px'>
              {page.business?.name}
            </p>
            <p className='mt-1 font-medium text-xs'>
              ID: {page.business?.id}
            </p>
          </div>
        )}
      </td>
      {(Object.keys(TASK_INFO) as Array<keyof typeof TASK_INFO>).map((taskKey) => {
        const has = page?.tasks?.includes(taskKey);
        const label = TASK_INFO[taskKey].label;

        return (
          <td
            key={taskKey}
            className={`border-b border-r border-line px-4 py-2.5`}
            title={`${label}: ${has ? 'Đã cấp' : 'Chưa cấp'}`}
          >
            <div className="flex items-center justify-center">
              {has ? (
                <CircleCheckBig
                  className="h-[18px] w-[18px] text-green-800"
                  aria-hidden="true"
                />
              ) : (
                <CircleX
                  className="h-[20px] w-[20px] text-red-600"
                  aria-hidden="true"
                />
              )}
            </div>
          </td>
        );
      })}



    </tr>
  )
}

export default React.memo(FacebookPageItem)
