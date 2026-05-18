import * as OTPAuth from 'otpauth';
import QRCode from 'qrcode';

export function generateTOTPSecret(): string {
  const totp = new OTPAuth.TOTP({
    issuer: 'MyApp',
    label: 'user',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
  });
  return totp.secret.base32;
}

export function generateOTPAuthURL(secret: string, email: string, issuer = 'MyApp'): string {
  const totp = new OTPAuth.TOTP({
    issuer,
    label: email,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secret),
  });
  return totp.toString();
}

export async function generateQRCode(otpAuthUrl: string): Promise<string> {
  try {
    return await QRCode.toDataURL(otpAuthUrl, {
      width: 300,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
  } catch (err) {
    throw new Error('Failed to generate QR code');
  }
}

export function verifyTOTP(secret: string, token: string): boolean {
  try {
    const totp = new OTPAuth.TOTP({
      issuer: 'MyApp',
      label: 'user',
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(secret),
    });
    const delta = totp.validate({ token, window: 1 });
    return delta !== null;
  } catch {
    return false;
  }
}

export function generateCurrentOTP(secret: string): string {
  const totp = new OTPAuth.TOTP({
    issuer: 'MyApp',
    label: 'user',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secret),
  });
  return totp.generate();
}
