import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db/mongodb';
import Note from '@/models/Note';
import { validateKeyword } from '@/lib/keyword';
import { hashKeyword, KEYWORD_COOKIE_NAME } from '@/lib/keyword-server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawKeyword = typeof body.keyword === 'string' ? body.keyword : '';
    const check = validateKeyword(rawKeyword);

    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        { error: 'MONGODB_URI is not configured in environment variables.' },
        { status: 503 }
      );
    }

    const keywordHash = hashKeyword(check.normalized);
    await dbConnect();
    const noteCount = await Note.countDocuments({
      ownerType: 'keyword',
      keywordHash,
    });

    const response = NextResponse.json({
      ok: true,
      keyword: check.normalized,
      noteCount,
    });

    response.cookies.set(KEYWORD_COOKIE_NAME, encodeURIComponent(check.normalized), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (error) {
    console.error('POST /api/keyword/session error:', error);
    return NextResponse.json(
      { error: 'Database connection failed. Check MONGODB_URI and Atlas Network Access (0.0.0.0/0).' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(KEYWORD_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
