export function EnvelopeIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden
      className={className}
      fill='none'
      viewBox='0 0 120 100'
      xmlns='http://www.w3.org/2000/svg'
    >
      <rect fill='#ffffff' height='48' rx='4' stroke='#1f5a45' strokeWidth='3' width='56' x='32' y='12' />
      <text fill='#d4a24c' fontFamily='Arial, sans-serif' fontSize='26' fontWeight='700' textAnchor='middle' x='60' y='44'>
        @
      </text>
      <path
        d='M14 44 L60 74 L106 44 V86 a8 8 0 0 1 -8 8 H22 a8 8 0 0 1 -8 -8 Z'
        fill='#1f5a45'
      />
      <path d='M20 52 L60 78 L100 52' stroke='#2f7a5f' strokeLinecap='round' strokeWidth='3' />
      <path
        d='M100 20 l8 -8 M106 30 h10 M94 10 v-8'
        stroke='#d4a24c'
        strokeLinecap='round'
        strokeWidth='3'
      />
    </svg>
  );
}