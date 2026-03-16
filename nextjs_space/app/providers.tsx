"use client";
import { SessionProvider, useSession } from 'next-auth/react';
import React from 'react';
import { HelpGuide } from './components/help-guide';
import { InstallPrompt } from './components/install-prompt';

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
    </SessionProvider>
  );
}
