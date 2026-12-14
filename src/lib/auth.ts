import crypto from 'crypto';
import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import { MongoDBAdapter } from '@auth/mongodb-adapter';
import bcrypt from 'bcryptjs';

let _authOptions: NextAuthOptions | null = null;
let _ephemeralSecret: string | null = null;

function resolveAuthSecret(): string {
  const configured = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (configured) return configured;
  if (!_ephemeralSecret) {
    _ephemeralSecret = crypto.randomBytes(32).toString('hex');
  }
  return _ephemeralSecret;
}

export function isGoogleAuthEnabled(): boolean {
  return Boolean(process.env.GOOGLE_ID && process.env.GOOGLE_SECRET);
}

export async function getAuthOptions(): Promise<NextAuthOptions> {
  if (_authOptions) return _authOptions;

  let adapter: NextAuthOptions['adapter'] = undefined;

  try {
    const mod = await import('@/lib/db/mongodbClient');
    const getClientPromise = mod.default;
    adapter = MongoDBAdapter(getClientPromise()) as NextAuthOptions['adapter'];
  } catch {
    // MongoDB URI not configured yet; handle gracefully until configured at runtime
  }

  const providers: NextAuthOptions['providers'] = [
    CredentialsProvider({
      name: 'Email',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password) return null;

        try {
          const mod = await import('@/lib/db/mongodbClient');
          const getClientPromise = mod.default;
          const db = (await getClientPromise()).db();
          const user = await db.collection('users').findOne({ email });
          if (!user || typeof user.password !== 'string') return null;

          const isValid = await bcrypt.compare(password, user.password);
          if (!isValid) return null;

          return {
            id: String(user._id),
            email: String(user.email),
            name: typeof user.name === 'string' ? user.name : email.split('@')[0],
          };
        } catch {
          return null;
        }
      },
    }),
  ];

  if (isGoogleAuthEnabled()) {
    providers.unshift(
      GoogleProvider({
        clientId: process.env.GOOGLE_ID as string,
        clientSecret: process.env.GOOGLE_SECRET as string,
      })
    );
  }

  _authOptions = {
    adapter,
    secret: resolveAuthSecret(),
    providers,
    session: {
      strategy: 'jwt',
    },
    callbacks: {
      async session({ session, token }) {
        if (session.user && token.sub) {
          session.user.id = token.sub;
        }
        return session;
      },
    },
  };

  return _authOptions;
}
