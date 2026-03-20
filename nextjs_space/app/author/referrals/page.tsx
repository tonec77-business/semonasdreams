import type { Metadata } from 'next';
import { ReferralDashboard } from './referral-dashboard';

export const metadata: Metadata = {
  title: "Referral Program | Semona's Dreams",
  description: 'Invite fellow authors to Semona\'s Dreams and earn rewards. Share your unique referral link and track your ambassador progress.',
};

export default function ReferralPage() {
  return <ReferralDashboard />;
}
