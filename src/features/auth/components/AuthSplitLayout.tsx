import { BrandMark } from '../../../components/common/BrandMark';
import type { PropsWithChildren, ReactNode } from 'react';

interface AuthSplitLayoutProps extends PropsWithChildren {
  heading: ReactNode;
  subtitle: string;
}

export function AuthSplitLayout({ heading, subtitle, children }: AuthSplitLayoutProps) {
  return (
    <div className='flex min-h-screen items-center justify-center bg-background p-3 sm:p-8'>
      <div className='flex w-full max-w-[940px] flex-col overflow-hidden rounded-3xl bg-white shadow-xl md:flex-row'>
        <aside className='relative flex min-h-[260px] shrink-0 flex-col overflow-hidden bg-[#143d33] text-white md:min-h-0 md:w-[44%]'>
          <div className='relative z-10 ml-6 mt-6 md:ml-8 md:mt-8'>
            <BrandMark />
          </div>
          <div className='relative z-10 px-6 pt-5 md:px-8 md:pr-14 md:pt-10'>
            <h2 className="font-['Playfair_Display',serif] text-2xl font-bold leading-tight md:text-4xl">
              {heading}
            </h2>
            <p className='mt-2 max-w-[260px] text-xs leading-5 text-white/80 md:mt-4 md:text-sm md:leading-6'>
              {subtitle}
            </p>
          </div>
          <div className='absolute inset-x-0 bottom-0'>
  <img
    alt=''
    aria-hidden
    className='aspect-[16/8] w-full object-cover object-bottom sm:aspect-[16/10]'
    src='/images/auth-house.jpg'
  />
  <div className='absolute inset-0 bg-gradient-to-b from-[#143d33] via-[#143d33]/30 to-transparent' />
</div>
          <div className='absolute inset-x-0 bottom-0 h-[50%] bg-gradient-to-b from-[#143d33] to-transparent' />
        </aside>

        <main className='relative z-10 -mt-6 min-w-0 flex-1 rounded-t-[2rem] bg-white px-5 py-8 sm:px-10 md:-ml-10 md:mt-0 md:rounded-l-[3rem] md:rounded-tr-none md:px-12 md:py-12'>
          {children}
        </main>
      </div>
    </div>
  );
}