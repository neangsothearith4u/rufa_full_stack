import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, findUserById, updateUserField } from '@/lib/auth';
import { generateTOTPSecret, generateOTPAuthURL, generateQRCode } from '@/lib/totp';

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get('auth-token')?.value;
    if (!token) return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });

    const payload = await verifyToken(token);
    if (!payload?.userId) return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });

    const user = await findUserById(payload.userId as number);
    if (!user) return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });

    const secret = generateTOTPSecret();
    const otpAuthUrl = generateOTPAuthURL(secret, user.email, 'MyApp');
    const qrCode = await generateQRCode(otpAuthUrl);

    await updateUserField(user.id, { twofaSecret: secret });

    return NextResponse.json({ success: true, data: { secret, qrCode, otpAuthUrl } });
  } catch (err) {
    console.error('2FA setup error:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
