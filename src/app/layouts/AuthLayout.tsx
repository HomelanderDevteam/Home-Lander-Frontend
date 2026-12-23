import { Outlet } from 'react-router-dom';
import { Container } from '../../components/ui/Container';

export function AuthLayout() {
  return (
    <div className='flex min-h-screen items-center bg-background py-8 sm:py-12'>
      <Container className='flex flex-col items-center'>
        <main className='w-full max-w-[460px]'>
          <Outlet />
        </main>
      </Container>
    </div>
  );
}