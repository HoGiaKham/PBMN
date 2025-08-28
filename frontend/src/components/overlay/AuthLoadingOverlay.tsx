"use client"

export default function AuthLoadingOverlay({ message = "" }) {
  return (
    <div className="flex items-center justify-center h-screen bg-white">
      <div className="text-center flex flex-col items-center justify-center">
        <div className="w-10 h-10 mb-4 border-4 border-line border-t-blue-500 rounded-full animate-spin" />
        <p className="text-gray-500">{message}</p>
      </div>
    </div>
  )
}
