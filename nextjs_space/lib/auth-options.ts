import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const user = await prisma.user.findUnique({ where: { email: credentials.email } });
        if (!user) return null;
        const valid = await bcrypt.compare(credentials.password, user.password);
        if (!valid) return null;
        return { id: user.id, email: user.email, name: user.name, role: user.role, isVIP: user.isVIP, vipType: user.vipType, subscriptionPlan: user.subscriptionPlan };
      },
    }),
  ],
  session: { strategy: 'jwt' },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        // Initial login — populate from the user object
        token.id = user.id;
        token.role = (user as { role?: string })?.role ?? 'user';
        token.isVIP = (user as { isVIP?: boolean })?.isVIP ?? false;
        token.vipType = (user as { vipType?: string | null })?.vipType ?? null;
        token.subscriptionPlan = (user as { subscriptionPlan?: string })?.subscriptionPlan ?? 'dreamer';
        token.lastRefresh = Date.now();
      } else if (token.id) {
        // Subsequent requests — refresh from DB every 2 minutes so admin changes propagate
        const now = Date.now();
        const lastRefresh = (token.lastRefresh as number) || 0;
        if (now - lastRefresh > 2 * 60 * 1000) {
          try {
            const freshUser = await prisma.user.findUnique({
              where: { id: token.id as string },
              select: { role: true, isVIP: true, vipType: true, subscriptionPlan: true },
            });
            if (freshUser) {
              token.role = freshUser.role;
              token.isVIP = freshUser.isVIP;
              token.vipType = freshUser.vipType;
              token.subscriptionPlan = freshUser.subscriptionPlan;
            }
          } catch (e) {
            console.error('JWT refresh error:', e);
          }
          token.lastRefresh = now;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session?.user) {
        (session.user as { id?: string }).id = token.id as string;
        (session.user as { role?: string }).role = token.role as string;
        (session.user as { isVIP?: boolean }).isVIP = token.isVIP as boolean;
        (session.user as { vipType?: string | null }).vipType = token.vipType as string | null;
        (session.user as { subscriptionPlan?: string }).subscriptionPlan = token.subscriptionPlan as string;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};
