import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, findUserById, updateUserField } from '@/lib/auth';
import { verifyTOTP } from '@/lib/totp';

export async function POST(req: NextRequest) {
  try {
    const { code } = await req.json();
    const token = req.cookies.get('auth-token')?.value;
    if (!token) return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });

    const payload = await verifyToken(token);
    if (!payload?.userId) return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });

    const user = await findUserById(payload.userId as number);
    if (!user?.twofaSecret) return NextResponse.json({ success: false, error: 'No pending 2FA setup' }, { status: 400 });

    if (!verifyTOTP(user.twofaSecret, code)) {
      return NextResponse.json({ success: false, error: 'Invalid verification code.' }, { status: 400 });
    }

    await updateUserField(user.id, { twofaEnabled: 1, firstLoginYN: 'N' });
    return NextResponse.json({ success: true, message: 'Two-factor authentication enabled!' });
  } catch (err) {
    console.error('2FA enable error:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
