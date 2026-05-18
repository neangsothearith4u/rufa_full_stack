import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { queryOne } from './db';
import type { User, UserSession } from '@/types/user';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'super-secret-jwt-key-change-in-production'
);

// ─── Map your exact public.users columns → app User type ─────────────────────
// Your table has no: secret, departmentId label as department name
// Your table has extra: otp_verified, otp_expire_at (kept in User via otpCode slot)

function rowToUser(row: Record<string, unknown>): User {
  return {
    id:             row.id as number,
    email:          (row.email as string) ?? '',
    username:       (row.username as string) ?? '',
    password:       (row.password as string) ?? '',
    fullName:       (row.full_name as string) ?? '',
    role:           (row.role as string) ?? '',
    gender:         (row.gender as string) ?? '',
    phoneNumber:    (row.phone_number as string) ?? '',
    dob:            (row.dob as string) ?? '',
    profilePicture: (row.profile_picture as string) ?? '',
    address:        (row.address as string) ?? '',
    status:         (row.status as string) ?? '',
    createdDate:    (row.created_date as string) ?? '',
    updatedDate:    (row.updated_date as string) ?? '',
    departmentId:   (row.department_id as number) ?? 0,
    department:     '',          // not in this table — join separately if needed
    firstLoginYN:   (row.first_login_yn as string)?.trim() as 'Y' | 'N' ?? 'N',
    otpCode:        (row.otp_code as string) ?? '',
    secret:         '',          // not in this table
    twofaSecret:    (row.twofa_secret as string) ?? '',
    twofaEnabled:   (row.twofa_enabled as number) as 0 | 1 ?? 0,
  };
}

// ─── Lookups ──────────────────────────────────────────────────────────────────

export async function findUserByEmail(email: string): Promise<User | null> {
  const row = await queryOne<Record<string, unknown>>(
    'SELECT * FROM public.users WHERE email = $1 LIMIT 1',
    [email]
  );
  return row ? rowToUser(row) : null;
}

export async function findUserByUsername(username: string): Promise<User | null> {
  const row = await queryOne<Record<string, unknown>>(
    'SELECT * FROM public.users WHERE username = $1 LIMIT 1',
    [username]
  );
  return row ? rowToUser(row) : null;
}

export async function findUserById(id: number): Promise<User | null> {
  const row = await queryOne<Record<string, unknown>>(
    'SELECT * FROM public.users WHERE id = $1 LIMIT 1',
    [id]
  );
  return row ? rowToUser(row) : null;
}

// ─── Password ─────────────────────────────────────────────────────────────────

export async function verifyPassword(plain: string, hashed: string): Promise<boolean> {
  return bcrypt.compare(plain, hashed);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

// ─── Strip secrets before sending to client ──────────────────────────────────

export function sanitizeUser(user: User): UserSession {
  const { password, secret, twofaSecret, otpCode, ...safe } = user;
  return safe as UserSession;
}

// ─── JWT ─────────────────────────────────────────────────────────────────────

export async function signToken(
  payload: Record<string, unknown>,
  expiresIn = '7d'
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<Record<string, unknown> | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

// ─── Updates — only columns that exist in your table ─────────────────────────

export async function updateUserField(
  id: number,
  fields: Partial<User>
): Promise<User | null> {
  // Exact mapping: app camelCase → your snake_case column names
  const columnMap: Record<string, string> = {
    fullName:       'full_name',
    gender:         'gender',
    phoneNumber:    'phone_number',
    dob:            'dob',
    profilePicture: 'profile_picture',
    address:        'address',
    status:         'status',
    role:           'role',
    departmentId:   'department_id',
    firstLoginYN:   'first_login_yn',
    otpCode:        'otp_code',
    twofaSecret:    'twofa_secret',
    twofaEnabled:   'twofa_enabled',
    password:       'password',
    updatedDate:    'updated_date',
  };

  const setClauses: string[] = [];
  const values: unknown[] = [];

  for (const [key, value] of Object.entries(fields)) {
    const col = columnMap[key];
    if (!col) continue;
    values.push(value);
    setClauses.push(`${col} = $${values.length}`);
  }

  if (setClauses.length === 0) return findUserById(id);

  values.push(id);
  const sql = `
    UPDATE public.users
    SET ${setClauses.join(', ')}
    WHERE id = $${values.length}
    RETURNING *
  `;

  const row = await queryOne<Record<string, unknown>>(sql, values);
  return row ? rowToUser(row) : null;
}