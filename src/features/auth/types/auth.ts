export type AuthRole =
  | 'buyer'
  | 'property-owner'
  | 'agent-applicant'
  | 'approved-agent'
  | 'admin'
  | 'super-admin';

export type AccountRole = 'USER' | 'ADMIN' | 'SUPER_ADMIN';

export interface AuthUser {
  id: string;
  userId: string;
  email: string;
  displayName?: string;
  accountRole: AccountRole;
  roles: AuthRole[];
}

export interface LoginInput {
  identifier: string;
  password: string;
}

export interface RegistrationInput {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
  termsAccepted: boolean;
}

export interface PasswordResetRequestInput {
  email: string;
}

export interface PasswordResetInput {
  uid: string;
  token: string;
  password: string;
  confirmPassword: string;
}

export interface EmailVerificationInput {
  uid: string;
  token: string;
}

export type AuthStatus = 'unconfigured' | 'loading' | 'anonymous' | 'authenticated' | 'error';

export type SignupRole = AuthRole;
