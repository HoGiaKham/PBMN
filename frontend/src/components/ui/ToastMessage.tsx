'use client'

import { NotificationStatus, NotificationType } from '@/features/notification/types'
import clsx from 'clsx'
import { Ban, CircleCheckBig, Info, Loader, X } from 'lucide-react'
import { toast } from 'sonner'

interface ToastMessageProps {
  id?: string | number
  status: NotificationStatus
  type: NotificationType
  title?: string
  content?: string
}

export function ToastMessage({ id, status, title, content }: ToastMessageProps) {
  const getStatusStyle = () => {
    switch (status) {
      case 'success':
        return 'border-green-900 bg-green-50 text-green-900'
      case 'failed':
        return 'border-red-900 bg-red-50 text-red-900'
      case 'processing':
        return 'border-blue-900 bg-blue-50 text-blue-900'
      default:
        return 'border-blue-900 bg-blue-50 text-blue-900'
    }
  }

  return (
    <div
      className={clsx(
        'px-3.5 py-3.5 rounded-md border flex items-start justify-between gap-4 w-full min-w-[450px] max-w-[450px]',
        getStatusStyle(),
      )}
    >
      <NotificationIcon status={status} />
      <div className="flex-1">
        {title && (
          <p className="-mt-[4px] leading-6 tracking-tight text-md font-bold select-none">
            {title}
          </p>
        )}
        {content && (
          <p className="mt-0.5 text-sm tracking-tight font-semibold text-gray-500 select-none">
            {content}
          </p>
        )}
      </div>

      <button
        onClick={() => toast.dismiss(id)}
        className={clsx(
          'p-1 rounded-full transition-all duration-200',
          status === 'success' && 'text-green-900 hover:bg-green-100',
          status === 'failed' && 'text-red-900 hover:bg-red-100',
          status === 'processing' && 'text-blue-900 hover:bg-blue-100',
          !['success', 'failed', 'processing'].includes(status) &&
            'text-blue-900 hover:bg-blue-100',
        )}
      >
        <X size={18} />
      </button>
    </div>
  )
}

type NotificationIconProps = { status: NotificationStatus }

const NotificationIcon = ({ status }: NotificationIconProps) => {
  const baseWrapper = 'w-[36px] h-[36px] rounded-df flex items-center justify-center'
  switch (status) {
    case 'success':
      return (
        <div className={clsx(baseWrapper, 'bg-green-900')}>
          <CircleCheckBig size={19} className="text-white" />
        </div>
      )
    case 'failed':
      return (
        <div className={clsx(baseWrapper, 'bg-red-900')}>
          <Ban size={19} className="text-white" />
        </div>
      )
    case 'processing':
      return (
        <div className={clsx(baseWrapper, 'bg-blue-900')}>
          <Loader
            size={19}
            className="text-white animate-spin"
            style={{ animationDuration: '4s' }}
          />
        </div>
      )
    default:
      return (
        <div className={clsx(baseWrapper, 'bg-blue-900')}>
          <Info size={19} className="text-white" />
        </div>
      )
  }
}
