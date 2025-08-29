type AccordionBodyProps = {
  isOpen: boolean
  children: React.ReactNode
}

type AccordionTriggerProps = {
  isOpen: boolean
  toggle: () => void
  children: React.ReactNode
}

export function AccordionContent({ isOpen, children }: AccordionBodyProps) {
  return (
    <div
      className={`transition-all duration-300 overflow-hidden ${isOpen ? "max-h-[500px]" : "max-h-0"}`}
    >
      {children}
    </div>
  )
}

export function AccordionTrigger({ isOpen, toggle, children }: AccordionTriggerProps) {
  return (
    <button
      onClick={toggle}
      className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-md transition"
    >
      {children}
      <span className={`transform transition-transform ${isOpen ? "rotate-180" : ""}`}>▼</span>
    </button>
  )
}
