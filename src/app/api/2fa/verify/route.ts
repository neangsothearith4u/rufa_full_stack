import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, findUserById, sanitizeUser, signToken } from '@/lib/auth';
import { verifyTOTP } from '@/lib/totp';

export async function POST(req: NextRequest) {
  try {
    const { code, tempToken } = await req.json();
    if (!code || !tempToken) return NextResponse.json({ success: false, error: 'Code and temp token are required' }, { status: 400 });

    const payload = await verifyToken(tempToken);
    if (!payload?.userId || payload.step !== 'verify-2fa') {
      return NextResponse.json({ success: false, error: 'Invalid or expired temp token' }, { status: 401 });
    }

    const user = await findUserById(payload.userId as number);
    if (!user?.twofaSecret) return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });

    if (!verifyTOTP(user.twofaSecret, code)) {
      return NextResponse.json({ success: false, error: 'Invalid verification code' }, { status: 400 });
    }

    const token = await signToken({ userId: user.id, role: user.role });
    const response = NextResponse.json({ success: true, user: sanitizeUser(user), token });
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (err) {
    console.error('2FA verify error:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
