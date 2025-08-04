'use client'

import React from 'react'

type Variant = 'active' | 'inactive'

interface StatusBadgeProps {
	variant: Variant
	label?: string
	className?: string
}

const variantStyles: Record<Variant, { bg: string; text: string; dot: string; label: string }> = {
	active: {
		bg: 'bg-green-700',
		text: 'text-white',
		dot: '#16a34a',
		label: 'Hoạt động',
	},
	inactive: {
		bg: 'bg-gray-100 border-gray-700',
		text: 'text-gray-700',
		dot: '#9ca3af',
		label: 'Không hoạt động',
	},
}

export default function StatusBadge({ variant, label, className = '' }: StatusBadgeProps) {
	const styles = variantStyles[variant]

	return (
		<span
			className={`leading-normal inline-flex items-center gap-1 px-3 py-0.5 rounded-full border text-[13px] font-medium ${styles.bg} ${styles.text} ${className}`}
		>
			{label || styles.label}
		</span>
	)
}
