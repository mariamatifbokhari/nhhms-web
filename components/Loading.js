export default function Loading({ text = "Loading..." }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-blue-50 to-white">
      <div className="relative h-20 w-20">
        <div className="absolute inset-0 rounded-full border-4 border-blue-100" />
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-blue-600" />
        <div className="absolute inset-0 flex animate-pulse items-center justify-center text-3xl font-bold text-blue-600">
          ✚
        </div>
      </div>
      <p className="mt-5 text-sm font-medium text-blue-700">{text}</p>
      <p className="text-xs text-gray-400">NHHMS</p>
    </div>
  );
}