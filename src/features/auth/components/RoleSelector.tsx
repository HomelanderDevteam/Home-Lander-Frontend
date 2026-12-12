import type { SignupRole } from '../types/auth';

export const SIGNUP_ROLES: { value: SignupRole; label: string }[] = [
  { value: 'buyer', label: 'Buyer' },
  { value: 'property-owner', label: 'Property Owner' },
  { value: 'agent-applicant', label: 'Agent' },
];

interface RoleSelectorProps {
  value: SignupRole;
  onChange: (role: SignupRole) => void;
  error?: string;
}

export function RoleSelector({ value, onChange, error }: RoleSelectorProps) {
  return (
    <fieldset>
      <legend className='text-xs font-semibold uppercase tracking-wide text-text-muted'>
        Select account role
      </legend>
      <div className='mt-2 grid grid-cols-3 gap-2' role='radiogroup'>
        {SIGNUP_ROLES.map((role) => {
          const active = value === role.value;
          return (
            <button
              aria-checked={active}
              className={`rounded-full border px-2 py-2 text-xs font-semibold transition ${
                active
                  ? 'border-brand-primary bg-brand-primary/10 text-brand-primary'
                  : 'border-gray-300 bg-gray-100 text-text-muted hover:bg-gray-200'
              }`}
              key={role.value}
              onClick={() => onChange(role.value)}
              role='radio'
              type='button'
            >
              {role.label}
            </button>
          );
        })}
      </div>
      {error ? (
        <p className='mt-1.5 text-xs text-red-700' role='alert'>
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
