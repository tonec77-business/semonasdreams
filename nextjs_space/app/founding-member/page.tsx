import type { Metadata } from 'next';
import { FoundingMemberContent } from './founding-member-content';

export const metadata: Metadata = {
  title: "Founding Member Lifetime Deal | Semona's Dreams",
  description: 'Lock in lifetime access to Semona\'s Dreams for a one-time payment of $199. Only 50 spots available. Transform your books into cinematic AI movies — forever.',
  openGraph: {
    title: "Founding Member Lifetime Deal | Semona's Dreams",
    description: 'Lock in lifetime access for $199. Only 50 spots. Transform books into AI movies — forever.',
    type: 'website',
  },
};

export default function FoundingMemberPage() {
  return <FoundingMemberContent />;
}
