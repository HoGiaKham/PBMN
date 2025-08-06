'use client'

import clsx from 'clsx'
import { toast } from 'sonner'

export type NotificationStatus = 'processing' | 'done' | 'failed' | 'success' | 'default'

interface ToastMessageProps {
	id: string | number
	status: NotificationStatus
	title?: string
	content?: string
}

export function ToastMessage({ id, status, title, content }: ToastMessageProps) {
	const getStatusStyle = () => {
		switch (status) {
			case 'success':
			case 'done':
				return 'border-green-500 bg-green-50 text-green-800'
			case 'failed':
				return 'border-red-500 bg-red-50 text-red-800'
			case 'processing':
				return 'border-yellow-500 bg-yellow-50 text-yellow-800'
			default:
				return 'border-gray-300 bg-white text-black'
		}
	}

	return (
		<div
			className={clsx(
				'shadow px-4 py-3 rounded border flex items-start justify-between gap-4 w-full max-w-sm',
				getStatusStyle()
			)}
		>
			<div className="flex-1">
				{title && <p className="font-semibold">{title}</p>}
				{content && <p className="text-sm">{content}</p>}
			</div>

			<button
				onClick={() => toast.dismiss(id)}
				className="text-gray-500 hover:text-black text-sm"
			>
				✕
			</button>
		</div>
	)
}
