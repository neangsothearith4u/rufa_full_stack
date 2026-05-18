import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, findUserById, updateUserField, sanitizeUser } from '@/lib/auth';

export async function PUT(req: NextRequest) {
  try {
    const token = req.cookies.get('auth-token')?.value;
    if (!token) return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });

    const payload = await verifyToken(token);
    if (!payload?.userId) return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });

    const body = await req.json();
    const allowed = ['fullName', 'phoneNumber', 'dob', 'address', 'gender', 'profilePicture'];
    const updates: Record<string, unknown> = {};
    for (const field of allowed) {
      if (body[field] !== undefined) updates[field] = body[field];
    }
    const updated = await updateUserField(payload.userId as number, updates as any);
    if (!updated) return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });

    return NextResponse.json({ success: true, user: sanitizeUser(updated) });
  } catch {
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
