import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import getClientPromise from '@/lib/db/mongodbClient';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
    }

    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'MONGODB_URI is not configured in environment variables.' },
        { status: 503 }
      );
    }

    const db = (await getClientPromise()).db();
    const existing = await db.collection('users').findOne({ email });
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const now = new Date();
    const result = await db.collection('users').insertOne({
      email,
      password: hashedPassword,
      name: name || email.split('@')[0],
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({ success: true, userId: String(result.insertedId) }, { status: 201 });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { error: 'Database connection failed. Check MONGODB_URI and Atlas Network Access (0.0.0.0/0).' },
      { status: 500 }
    );
  }
}
