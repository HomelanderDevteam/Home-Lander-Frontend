import { BrandMark } from '../../../components/common/BrandMark';
import type { PropsWithChildren, ReactNode } from 'react';

interface AuthSplitLayoutProps extends PropsWithChildren {
  heading: ReactNode;
  subtitle: string;
}

export function AuthSplitLayout({ heading, subtitle, children }: AuthSplitLayoutProps) {
  return (
    <div className='flex min-h-screen items-center justify-center bg-background p-4 sm:p-8'>
      <div className='flex w-full max-w-[940px] overflow-hidden rounded-3xl bg-white shadow-xl'>
        <aside className='relative hidden w-[44%] shrink-0 flex-col overflow-hidden bg-[#143d33] text-white md:flex'>
        <div className='relative z-10 ml-8 mt-8'>
  <BrandMark />
</div>
          <div className='relative z-10 px-8 pr-14 pt-10'>
            <h2 className="font-['Playfair_Display',serif] text-4xl font-bold leading-tight">
              {heading}
            </h2>
            <p className='mt-4 max-w-[240px] text-sm leading-6 text-white/80'>{subtitle}</p>
          </div>
          <img
            alt=''
            aria-hidden
            className='absolute inset-x-0 bottom-0 h-[50%] w-full object-cover object-bottom'
            src='/images/auth-house.jpg'
          />
          <div className='absolute inset-x-0 bottom-0 h-[50%] bg-gradient-to-b from-[#143d33] to-transparent' />
        </aside>

        <main className='relative z-10 w-full bg-white px-6 py-8 sm:px-10 md:-ml-10 md:rounded-l-[3rem] md:px-12 md:py-12'>
          <img alt='HomeLander' className='mb-6 h-9 w-auto md:hidden' src='/images/logo.png' />
          {children}
        </main>
      </div>
    </div>
  );
}