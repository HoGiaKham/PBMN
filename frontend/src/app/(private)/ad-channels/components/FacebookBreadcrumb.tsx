'use client';

import { TableConfigSource } from "@/features/table-config/types";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutGrid } from "lucide-react";
import { useAdChannels } from "../provider.ad-channels";

export default function FacebookBreadcrumb() {
	const { selectedTab, selectedCampaignId, selectedAdsetId } = useAdChannels();

	return (
		<div className="flex items-center gap-2">
			{/* Tab */}
			<AnimatePresence mode="popLayout" initial={false}>
				{selectedTab && (
					<motion.div
						key={selectedTab}
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.2, ease: "easeOut" }}
						className={clsx(
							"inline-flex items-center justify-start gap-3 rounded min-w-[230px] border border-primary bg-primary-bg text-primary px-3 text-sm font-bold"
						)}
					>
						<div className="pr-3 border-r border-primary py-2">
							<LayoutGrid size={18} />
						</div>
						<span className="flex-1 leading-none select-none">
							{selectedTab === TableConfigSource.CAMPAIGNS && "Quản lý chiến dịch"}
							{selectedTab === TableConfigSource.ADSETS && "Quản lý nhóm quảng cáo"}
							{selectedTab === TableConfigSource.ADS && "Quản lý quảng cáo"}
						</span>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Campaign */}
			<AnimatePresence mode="popLayout" initial={false}>
				{selectedCampaignId && (
					<motion.div
						key={selectedCampaignId}
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.2, ease: "easeOut" }}
						className={clsx(
							"inline-flex items-center gap-1.5 rounded font-medium border border-line bg-white px-3 py-2 text-sm hover:bg-gray-50"
						)}
					>
						<span className="font-medium text-slate-700">Chiến dịch:</span>
						<span className="truncate max-w-[220px]">{selectedCampaignId}</span>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Adset */}
			<AnimatePresence mode="popLayout" initial={false}>
				{selectedAdsetId && (
					<motion.div
						key={selectedAdsetId}
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.2, ease: "easeOut" }}
						className={clsx(
							"inline-flex items-center gap-1.5 rounded font-medium border border-line bg-white px-3 py-2 text-sm hover:bg-gray-50"
						)}
					>
						<span className="font-medium text-slate-700">Nhóm quảng cáo:</span>
						<span className="truncate max-w-[220px]">{selectedAdsetId}</span>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
