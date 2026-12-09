export type AuthRole =
  | 'user'
  | 'buyer'
  | 'property-owner'
  | 'agent'
  | 'property-developer'
  | 'verified-property-owner'
  | 'corporate-client'
  | 'agent-applicant'
  | 'approved-agent'
  | 'property-manager'
  | 'verification-officer'
  | 'customer-support'
  | 'content-manager'
  | 'finance-officer'
  | 'moderator'
  | 'compliance-officer'
  | 'sales-manager'
  | 'marketing-manager'
  | 'inspection-officer'
  | 'legal-officer'
  | 'data-analyst'
  | 'operations-manager'
  | 'developer-manager'
  | 'auditor'
  | 'technical-admin'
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
  permissions: string[];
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
