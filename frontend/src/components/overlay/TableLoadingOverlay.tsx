'use client'

import { motion, AnimatePresence } from 'framer-motion'
import React from 'react'

interface LoadingOverlayProps {
	show: boolean
	text?: string
	className?: string
}

export default function TableLoadingOverlay({
	show,
	text = 'Đang tải dữ liệu...',
	className = '',
}: LoadingOverlayProps) {
	return (
		<AnimatePresence>
			{show && (
				<motion.div
					key="loading-overlay"
					className={`border border-line rounded-md absolute inset-0 bg-white/80 z-[9999] flex items-center justify-center ${className}`}
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					transition={{ duration: 0.4, ease: 'easeInOut' }}
				>
					<div className="flex items-center gap-2 text-gray-600 text-sm font-medium">
						<span className="animate-spin w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full"></span>
						{text}
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	)
}
