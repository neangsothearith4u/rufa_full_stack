export interface User {
  id: number;
  password: string;
  email: string;
  username: string;
  fullName: string;
  role: string;
  gender: string;
  phoneNumber: string;
  dob: string;
  profilePicture: string;
  address: string;
  status: string;
  updatedDate: string;
  createdDate: string;
  departmentId: number;
  department: string;
  firstLoginYN: 'Y' | 'N';
  otpCode: string;
  secret: string;
  twofaSecret: string;
  twofaEnabled: 0 | 1;
}

export type UserSession = Omit<User, 'password' | 'secret' | 'twofaSecret' | 'otpCode'>;

export interface AuthState {
  user: UserSession | null;
  token: string | null;
  isAuthenticated: boolean;
  requires2FA: boolean;
  tempToken: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface TwoFASetupResponse {
  secret: string;
  qrCode: string;
  otpAuthUrl: string;
}

export interface TwoFAVerifyRequest {
  code: string;
  tempToken?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
