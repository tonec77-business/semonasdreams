import type { Metadata } from 'next';
import { LoginForm } from './login-form';

export const metadata: Metadata = {
  title: "Sign In - Semona's Dreams",
  description: 'Sign in to your Semona\'s Dreams account to continue creating cinematic book experiences.',
};

export default function LoginPage() {
  return <LoginForm />;
}
