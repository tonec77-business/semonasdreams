'use client';

import { RefreshCw } from 'lucide-react';

export default function OfflineActions() {
  return (
    <div className="space-y-4">
      <button
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-amber-600 to-yellow-500 text-black font-semibold rounded-lg hover:from-amber-500 hover:to-yellow-400 transition-all"
      >
        <RefreshCw className="w-4 h-4" />
        Try Again
      </button>
      <p className="text-gray-500 text-sm">
        Your projects are safely stored and will be waiting when you reconnect.
      </p>
    </div>
  );
}
