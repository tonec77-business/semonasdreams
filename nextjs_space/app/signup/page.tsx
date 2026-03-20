import type { Metadata } from 'next';
import { SignupForm } from './signup-form';

export const metadata: Metadata = {
  title: "Create Account - Semona's Dreams",
  description: 'Join Semona\'s Dreams and start transforming books into cinematic movie experiences with AI.',
  openGraph: {
    title: "Join Semona's Dreams",
    description: 'Create your free account and start turning books into movies with AI.',
    images: ['/og-image.png'],
  },
};

export default function SignupPage() {
  return <SignupForm />;
}
