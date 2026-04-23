import { Metadata } from 'next';
import DeleteAccountContent from './delete-account-content';

export const metadata: Metadata = {
  title: 'Delete Account - Semona’s Dreams',
  description: 'Permanently delete your Semona’s Dreams account and all associated data.',
  robots: { index: false, follow: false },
};

export default function DeleteAccountPage() {
  return <DeleteAccountContent />;
}
