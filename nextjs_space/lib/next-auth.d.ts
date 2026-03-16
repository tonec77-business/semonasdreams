import NextAuth from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id?: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role?: string;
      isVIP?: boolean;
      vipType?: string | null;
    };
  }

  interface User {
    role?: string;
    isVIP?: boolean;
    vipType?: string | null;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    role?: string;
    isVIP?: boolean;
    vipType?: string | null;
  }
}
