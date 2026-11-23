import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, createToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import { findUserByEmail, createUser } from '@/lib/repository';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { message: 'Email dan password wajib diisi.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { message: 'Password minimal 6 karakter.' },
        { status: 400 }
      );
    }

    const trimmedEmail = email.trim().toLowerCase();

    const existing = await findUserByEmail(trimmedEmail);
    if (existing) {
      return NextResponse.json(
        { message: 'Email sudah terdaftar. Silakan gunakan menu Login.' },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const newUser = await createUser(trimmedEmail, passwordHash);

    const userPayload = {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
    };

    const token = createToken(userPayload);
    const response = NextResponse.json({
      message: 'Registrasi berhasil! Selamat datang di Joblist.',
      user: userPayload,
      token,
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: req.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { message: 'Gagal mendaftar: ' + err.message },
      { status: 500 }
    );
  }
}
