import { NextRequest, NextResponse } from 'next/server';
import { verifyPassword, createToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import { findUserByEmail } from '@/lib/repository';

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

    const trimmedEmail = email.trim().toLowerCase();
    const user = await findUserByEmail(trimmedEmail);

    if (!user) {
      return NextResponse.json(
        { message: 'Akun dengan email tersebut tidak ditemukan dalam database. Silakan daftar terlebih dahulu.' },
        { status: 404 }
      );
    }

    const isValid = verifyPassword(password, user.password_hash);
    if (!isValid) {
      return NextResponse.json(
        { message: 'Password salah. Silakan periksa kembali kata sandi Anda.' },
        { status: 401 }
      );
    }

    const userPayload = {
      id: user.id,
      email: user.email,
      name: user.name,
    };

    const token = createToken(userPayload);
    const response = NextResponse.json({
      message: 'Login berhasil! Mengalihkan ke dashboard...',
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
      { message: 'Terjadi kesalahan saat login: ' + err.message },
      { status: 500 }
    );
  }
}
