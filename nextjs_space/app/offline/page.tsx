import { Metadata } from 'next';
import Image from 'next/image';
import { WifiOff } from 'lucide-react';
import OfflineActions from './offline-actions';

export const metadata: Metadata = {
  title: 'Offline - Semona\'s Dreams',
  description: 'You appear to be offline. Please check your internet connection.',
};

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-8">
        {/* Logo */}
        <div className="flex justify-center">
          <Image
            src="/hummingbird-logo.png"
            alt="Semona's Dreams hummingbird logo"
            width={80}
            height={80}
            className="opacity-60"
          />
        </div>

        {/* Icon */}
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-full bg-amber-900/30 flex items-center justify-center">
            <WifiOff className="w-10 h-10 text-amber-400" />
          </div>
        </div>

        {/* Message */}
        <div className="space-y-3">
          <h1 className="text-2xl font-bold text-white">You&apos;re Offline</h1>
          <p className="text-gray-400 leading-relaxed">
            It looks like you&apos;ve lost your internet connection. 
            Some features may be unavailable until you&apos;re back online.
          </p>
        </div>

        {/* Action */}
        <OfflineActions />

        {/* Brand */}
        <p className="text-gray-600 text-xs">
          Semona&apos;s Dreams — Where books become movies
        </p>
      </div>
    </div>
  );
}
