import React from 'react'

export default function ReportLayout({ children }: { children: React.ReactNode }) {
	return (
		<div className='p-content bg-slate-50'>
			{children}
		</div>
	)
}
