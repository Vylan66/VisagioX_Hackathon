export default function SDKLoadingScreen() {
  return (
    <div className="fixed inset-0 bg-white flex flex-col items-center justify-center z-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-600 text-sm font-medium">Loading Seraph SDK...</p>
        <p className="text-gray-400 text-xs">This may take a moment on first load</p>
      </div>
    </div>
  )
}
