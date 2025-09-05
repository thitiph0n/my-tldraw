export default function NewNotebookLoading() {
  return (
    <div className="max-w-2xl mx-auto animate-pulse">
      <div className="h-4 w-48 bg-gray-200 rounded mb-6" />
      <div className="h-8 w-80 bg-gray-200 rounded mb-3" />
      <div className="h-4 w-64 bg-gray-100 rounded mb-8" />
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="h-4 w-32 bg-gray-200 rounded" />
          <div className="h-10 w-full bg-gray-100 rounded" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-40 bg-gray-200 rounded" />
          <div className="h-24 w-full bg-gray-100 rounded" />
        </div>
        <div className="flex justify-end space-x-3">
          <div className="h-9 w-24 bg-gray-200 rounded" />
          <div className="h-9 w-36 bg-gray-200 rounded" />
        </div>
      </div>
    </div>
  );
}
