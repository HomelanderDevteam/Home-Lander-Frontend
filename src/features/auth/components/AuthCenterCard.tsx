import type { PropsWithChildren } from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../../../components/common/BrandMark';

export function AuthCenterCard({ children }: PropsWithChildren) {
  return (
    <div className='rounded-3xl bg-white px-6 py-8 shadow-xl sm:px-10 sm:py-10'>
      <Link aria-label='HomeLander home' className='inline-block' to='/'>
        <BrandMark />
      </Link>
      <div className='mt-6'>{children}</div>
    </div>
  );
}