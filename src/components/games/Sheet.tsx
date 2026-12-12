import type { ReactNode } from 'react'
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'

/** Modal that slides up from the bottom on phones and sits centered on desktop. */
export default function Sheet({
  title,
  onClose,
  done = 'Close',
  children,
}: {
  title: string
  onClose: () => void
  done?: string
  children: ReactNode
}) {
  return (
    <Dialog open onClose={onClose} className="relative z-[80]">
      <div className="fixed inset-0 bg-black/40" aria-hidden="true" />
      <div className="fixed inset-0 flex items-end sm:items-center justify-center sm:p-4">
        <DialogPanel className="w-full sm:max-w-md max-h-[85vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl shadow-lg p-5 animate-slide-up">
          <div className="flex items-center justify-between mb-3">
            <DialogTitle className="text-xl font-semibold text-gray-900">
              {title}
            </DialogTitle>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-2 -mr-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              ✕
            </button>
          </div>
          <div className="text-sm text-gray-700 space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1">
            {children}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mt-5 w-full py-2.5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors"
          >
            {done}
          </button>
        </DialogPanel>
      </div>
    </Dialog>
  )
}
