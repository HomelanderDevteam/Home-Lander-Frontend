import type { ApiClient } from '../../../lib/api/client';
import { ApiHttpError } from '../../../lib/api/client';
import {
  authEmailVerifyCreate,
  authLoginCreate,
  authLogoutCreate,
  authMeRetrieve,
  authPasswordResetCreate,
  authPasswordResetRequestCreate,
  authRegisterCreate,
  authTokenRefreshCreate,
} from '../../../lib/api/generated/orval/endpoints';
import type { User as BackendUser } from '../../../lib/api/generated/orval/models';
import { createAuthRoleMapper } from './authRoleMapping';
import type {
  AccountRole,
  AuthUser,
  EmailVerificationInput,
  LoginInput,
  PasswordResetInput,
  PasswordResetRequestInput,
  RegistrationInput,
} from '../types/auth';

export interface AuthService {
  readonly isConfigured: boolean;
  getSession(): Promise<AuthUser | null>;
  login(input: LoginInput): Promise<AuthUser>;
  register(input: RegistrationInput): Promise<void>;
  requestPasswordReset(input: PasswordResetRequestInput): Promise<void>;
  resetPassword(input: PasswordResetInput): Promise<void>;
  verifyEmail(input: EmailVerificationInput): Promise<void>;
  logout(): Promise<void>;
}

export interface AuthApiContract {
  getSession(client: ApiClient): Promise<AuthUser | null>;
  login(client: ApiClient, input: LoginInput): Promise<AuthUser>;
  register(client: ApiClient, input: RegistrationInput): Promise<void>;
  requestPasswordReset(client: ApiClient, input: PasswordResetRequestInput): Promise<void>;
  resetPassword(client: ApiClient, input: PasswordResetInput): Promise<void>;
  verifyEmail(client: ApiClient, input: EmailVerificationInput): Promise<void>;
  logout(client: ApiClient): Promise<void>;
}

const mapRoles = createAuthRoleMapper({
  USER: ['user'],
  ADMIN: ['admin'],
  SUPER_ADMIN: ['super-admin'],
});

const permissionsByAccountRole: Record<AccountRole, string[]> = {
  USER: [],
  ADMIN: ['users.view', 'users.manage_status'],
  SUPER_ADMIN: ['users.view', 'users.manage_status', 'admins.manage', 'roles.manage', 'audit.view'],
};

const authRolesByCustomRole: Record<string, AuthUser['roles'][number]> = {
  buyer: 'buyer',
  'property-owner': 'property-owner',
  agent: 'agent',
  'property-developer': 'property-developer',
  'verified-property-owner': 'verified-property-owner',
  'corporate-client': 'corporate-client',
  'property-manager': 'property-manager',
  'verification-officer': 'verification-officer',
  'customer-support': 'customer-support',
  'content-manager': 'content-manager',
  'finance-officer': 'finance-officer',
  moderator: 'moderator',
  'compliance-officer': 'compliance-officer',
  'sales-manager': 'sales-manager',
  'marketing-manager': 'marketing-manager',
  'inspection-officer': 'inspection-officer',
  'legal-officer': 'legal-officer',
  'data-analyst': 'data-analyst',
  'operations-manager': 'operations-manager',
  'developer-manager': 'developer-manager',
  auditor: 'auditor',
  'technical-admin': 'technical-admin',
};

function mapUser(user: BackendUser): AuthUser {
  const activeCustomRoles = user.custom_roles.filter((role) => role.is_active);
  const hasOperationalRole = activeCustomRoles.some((role) => role.category === 'OPERATIONAL');
  const builtInPermissions =
    user.role === 'ADMIN' && hasOperationalRole ? [] : permissionsByAccountRole[user.role];
  return {
    id: user.id,
    userId: user.user_id,
    email: user.email,
    displayName: user.full_name || `${user.first_name} ${user.last_name}`.trim(),
    accountRole: user.role,
    roles: [
      ...new Set([
        ...mapRoles([user.role]),
        ...activeCustomRoles.flatMap((role) => {
          const mappedRole = authRolesByCustomRole[role.key];
          return mappedRole ? [mappedRole] : [];
        }),
      ]),
    ],
    permissions: [
      ...new Set([...builtInPermissions, ...activeCustomRoles.flatMap((role) => role.permissions)]),
    ],
  };
}

async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    return mapUser((await authMeRetrieve()).data);
  } catch (error) {
    if (!(error instanceof ApiHttpError) || error.status !== 401) {
      throw error;
    }
  }

  try {
    await authTokenRefreshCreate({});
  } catch (error) {
    if (error instanceof ApiHttpError && [400, 401].includes(error.status)) {
      return null;
    }
    throw error;
  }

  try {
    return mapUser((await authMeRetrieve()).data);
  } catch (error) {
    if (error instanceof ApiHttpError && error.status === 401) {
      return null;
    }
    throw error;
  }
}

export const authApiContract: AuthApiContract = {
  getSession: getCurrentUser,
  login: async (_client, input) => {
    const request = {
      identifier: input.identifier,
      password: input.password,
    };
    const response = await authLoginCreate(request);
    return mapUser(response.data.user);
  },
  register: async (_client, input) => {
    await authRegisterCreate({
      first_name: input.firstName,
      last_name: input.lastName,
      email: input.email,
      phone_number: input.phoneNumber,
      password: input.password,
      password_confirm: input.confirmPassword,
    });
  },
  requestPasswordReset: async (_client, input) => {
    await authPasswordResetRequestCreate({ email: input.email });
  },
  resetPassword: async (_client, input) => {
    await authPasswordResetCreate({
      uid: input.uid,
      token: input.token,
      password: input.password,
      password_confirm: input.confirmPassword,
    });
  },
  verifyEmail: async (_client, input) => {
    await authEmailVerifyCreate({ uid: input.uid, token: input.token });
  },
  logout: async () => {
    await authLogoutCreate({});
  },
};

export class AuthNotConfiguredError extends Error {
  constructor() {
    super('Authentication is not connected yet. Please try again after setup is complete.');
    this.name = 'AuthNotConfiguredError';
  }
}

export function createAuthService(client: ApiClient, contract?: AuthApiContract): AuthService {
  if (!contract) {
    const unavailable = async (): Promise<never> => {
      throw new AuthNotConfiguredError();
    };

    return {
      isConfigured: false,
      getSession: unavailable,
      login: unavailable,
      register: unavailable,
      requestPasswordReset: unavailable,
      resetPassword: unavailable,
      verifyEmail: unavailable,
      logout: unavailable,
    };
  }

  return {
    isConfigured: true,
    getSession: () => contract.getSession(client),
    login: (input) => contract.login(client, input),
    register: (input) => contract.register(client, input),
    requestPasswordReset: (input) => contract.requestPasswordReset(client, input),
    resetPassword: (input) => contract.resetPassword(client, input),
    verifyEmail: (input) => contract.verifyEmail(client, input),
    logout: () => contract.logout(client),
  };
}
