import { FacebookPageWithStatus } from '@/features/facebook/types'
import clsx from 'clsx'
import Image from 'next/image'
import React from 'react'

export interface FacebookPageItemProps {
  page: FacebookPageWithStatus
  selected: boolean
  setSelectedChannels?: (page: FacebookPageWithStatus, checked: boolean) => void
}

const TASK_INFO: Record<string, { label: string; color: string }> = {
  MANAGE: {
    label: "Quản lý trang",
    color: "bg-blue-100 text-blue-800"
  },
  CREATE_CONTENT: {
    label: "Tạo nội dung",
    color: "bg-purple-100 text-purple-800"
  },
  MODERATE: {
    label: "Kiểm duyệt",
    color: "bg-yellow-100 text-yellow-800"
  },
  ADVERTISE: {
    label: "Quảng cáo",
    color: "bg-green-100 text-green-800"
  },
  ANALYZE: {
    label: "Phân tích",
    color: "bg-pink-100 text-pink-800"
  },
  MESSAGING: {
    label: "Nhắn tin",
    color: "bg-teal-100 text-teal-800"
  },
};

const FacebookPageItem: React.FC<FacebookPageItemProps> = ({
  page,
  selected,
  setSelectedChannels,
}) => {
  return (
    <tr
      onClick={() => setSelectedChannels?.(page, !selected)}
      className="font-medium border-t border-line hover:bg-gray-50"
    // className={clsx(
    //   selected ? 'shadow border-primary' : 'border-line',
    // )}
    >
      <td className="px-2 py-3">
        <div className="flex items-center justify-center">
          <input type='checkbox' checked={selected} readOnly />
          {/* <label className="relative inline-flex items-center cursor-pointer mt-1">
            <input
              type="checkbox"
              checked={page.isConnected}
              onChange={() => setSelectedChannels?.(page, !selected)}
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
          </label> */}
        </div>
      </td>
      <td className="px-2 py-3 min-w-[300px]">
        <div className="flex items-start gap-4">
          <Image
            src={page.picture?.data?.url || '/images/small-logo.png'}
            alt={`${page.name} avatar`}
            width={42}
            height={42}
            className="min-w-[42px] min-h-[42px] rounded-df object-cover"
          />
          <div className='flex-1'>
            <p className="font-semibold text-[0.95rem] -mt-px">{page.name}</p>
            <p className="mt-1 font-medium text-xs">
              ID: {page.id}
            </p>
          </div>
        </div>
      </td>
      <td className="px-2 py-3 min-w-[200px]">
        <div
          className={clsx(
            'flex items-center min-w-max text-sm font-semibold',
            page.isActive ? 'text-green-900' : 'text-red-800',
          )}
        >
          <span>{page.isActive ? 'Đã kích hoạt' : 'Chưa kích hoạt'}</span>
        </div>
      </td>
      <td className='px-2 py-3 w-full'>
        {!page.tasks || page.tasks?.length > 0 && (
          <div className="flex items-center flex-wrap gap-1">
            {page.tasks.map(task => {
              const info = TASK_INFO[task] || { label: task, color: "bg-gray-100 text-gray-600" };
              return (
                <span
                  key={task}
                  className={`px-2 py-0.5 rounded text-[0.8rem] font-medium ${info.color}`}
                >
                  {info.label}
                </span>
              );
            })}
          </div>
        )}
      </td>
    </tr>
  )
}

export default React.memo(FacebookPageItem)
