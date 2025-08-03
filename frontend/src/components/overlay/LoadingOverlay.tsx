'use client';

import { Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type LoadingOverlayProps = {
	isVisible: boolean;
};

export default function LoadingOverlay({ isVisible }: LoadingOverlayProps) {
	return (
		<AnimatePresence>
			{isVisible && (
				<motion.div
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					transition={{ duration: 0.3 }}
					className="fixed inset-0 z-[1000] bg-white/60 backdrop-blur-sm flex items-center justify-center"
				>
					<Loader2 className="h-8 w-8 animate-spin text-primary" />
				</motion.div>
			)}
		</AnimatePresence>
	);
}
