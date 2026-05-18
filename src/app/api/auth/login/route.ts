import { NextRequest, NextResponse } from 'next/server';
import { findUserByUsername, verifyPassword, sanitizeUser, signToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({
        message: 'Username and password are required.',
        date: new Date().toLocaleString(),
        success: false,
        requiresTwoFA: 0,
      }, { status: 400 });
    }

    const user = await findUserByUsername(username);
    if (!user) {
      return NextResponse.json({
        message: 'Invalid credentials.',
        date: new Date().toLocaleString(),
        success: false,
        requiresTwoFA: 0,
      }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      return NextResponse.json({
        message: 'Invalid credentials.',
        date: new Date().toLocaleString(),
        success: false,
        requiresTwoFA: 0,
      }, { status: 401 });
    }

    if (user.status !== 'active') {
      return NextResponse.json({
        message: 'Account is inactive. Please contact support.',
        date: new Date().toLocaleString(),
        success: false,
        requiresTwoFA: 0,
      }, { status: 403 });
    }

    // 2FA required
    if (user.twofaEnabled === 1 && user.twofaSecret) {
      const tempToken = await signToken({ userId: user.id, step: 'verify-2fa' }, '10m');
      return NextResponse.json({
        message: 'Login successfully...!',
        date: new Date().toLocaleString(),
        success: true,
        requiresTwoFA: 1,
        tempToken,
        user: sanitizeUser(user),
      });
    }

    // Normal login
    const isFirstLogin = user.firstLoginYN === 'Y';
    const token = await signToken({ userId: user.id, role: user.role });

    const response = NextResponse.json({
      message: 'Login successfully...!',
      date: new Date().toLocaleString(),
      success: true,
      requiresTwoFA: 0,
      isFirstLogin,
      user: sanitizeUser(user),
      token,
    });

    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({
      message: 'Internal server error.',
      date: new Date().toLocaleString(),
      success: false,
      requiresTwoFA: 0,
    }, { status: 500 });
  }
}