export default function ChatHeader() {
  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-200 shrink-0">
      <div className="relative">
        <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 font-semibold text-sm select-none">
          A
        </div>
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 border-2 border-white rounded-full" />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900 leading-tight">Alex</p>
        <p className="text-xs text-green-500">Online</p>
      </div>
    </div>
  )
}
