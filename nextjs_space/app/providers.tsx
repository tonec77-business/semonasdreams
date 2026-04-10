"use client";
import { SessionProvider, useSession } from 'next-auth/react';
import React, { useEffect } from 'react';
import { HelpGuide } from './components/help-guide';
import { InstallPrompt } from './components/install-prompt';

function ServiceWorkerRegistration() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // SW registration failed silently
      });
    }
  }, []);
  return null;
}

function AuthenticatedExtras() {
  const { status } = useSession() || {};
  if (status !== 'authenticated') return null;
  return (
    <>
      <HelpGuide />
      <InstallPrompt />
    </>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      {children}
      <AuthenticatedExtras />
      <ServiceWorkerRegistration />
    </SessionProvider>
  );
}
