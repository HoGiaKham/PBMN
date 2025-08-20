import { X } from 'lucide-react'
import React from 'react'
import { clsx } from 'clsx'

interface OffCanvasProps {
  isOpen: boolean
  onClose: () => void
  children: React.ReactNode
}

const OffCanvas: React.FC<OffCanvasProps> = ({ isOpen, onClose, children }) => {
  return (
    <>
      <div
        className={clsx(
          'fixed inset-0 bg-black/60 transition-opacity duration-500 z-[1000]',
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none',
        )}
        onClick={onClose}
      />

      <div
        className={clsx(
          'fixed top-0 right-0 flex gap-4 h-full z-[1001] transform transition-transform duration-500 ease-in-out',
          isOpen ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="py-4">
          <button onClick={onClose}>
            <X className="w-5 h-5 text-gray-600 bg-white" />
          </button>
        </div>

        <div className="bg-white shadow-lg p-4 overflow-y-auto h-full min-w-max overflow-x-hidden">
          {children}
        </div>
      </div>
    </>
  )
}

export default OffCanvas
