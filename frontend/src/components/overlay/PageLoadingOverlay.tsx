import { AnimatePresence, motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

export default function PageLoadingOverlay() {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed inset-0 z-[9999] bg-white/70 backdrop-blur-sm flex items-center justify-center"
      >
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </motion.div>
    </AnimatePresence>
  );
}
