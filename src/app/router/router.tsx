import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { RoleBasedRoute } from '../../features/auth/components/ProtectedRoute';
import { AgentDashboardLayout } from '../../features/agents/components/AgentDashboardLayout';

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      {
        index: true,
        lazy: async () => {
          const { HomePage } = await import('../../routes/HomePage');
          return { Component: HomePage };
        },
      },
      {
        path: 'properties',
        lazy: async () => {
          const { PropertiesPage } = await import('../../features/properties/pages/PropertiesPage');
          return { Component: PropertiesPage };
        },
      },
      {
        path: 'properties/:id',
        lazy: async () => {
          const { PropertyDetailsPage } =
            await import('../../features/properties/pages/PropertyDetailsPage');
          return { Component: PropertyDetailsPage };
        },
      },
      {
        path: 'waitlist',
        lazy: async () => {
          const { WaitlistPage } = await import('../../features/waitlist/pages/waitlistpage');
          return { Component: WaitlistPage };
        },
      },
      {
        path: '*',
        lazy: async () => {
          const { NotFoundPage } = await import('../../routes/NotFoundPage');
          return { Component: NotFoundPage };
        },
      },
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      {
        path: 'login',
        lazy: async () => {
          const { LoginPage } = await import('../../features/auth/pages/LoginPage');
          return { Component: LoginPage };
        },
      },
      {
        path: 'signup',
        lazy: async () => {
          const { RegisterPage } = await import('../../features/auth/pages/RegisterPage');
          return { Component: RegisterPage };
        },
      },
      {
        path: 'register',
        element: <Navigate replace to='/signup' />,
      },
      {
        path: 'admin/login',
        element: <Navigate replace to='/login' />,
      },
      {
        path: 'super-admin/login',
        element: <Navigate replace to='/login' />,
      },
      {
        path: 'forgot-password',
        lazy: async () => {
          const { ForgotPasswordPage } =
            await import('../../features/auth/pages/ForgotPasswordPage');
          return { Component: ForgotPasswordPage };
        },
      },
      {
        path: 'reset-password',
        lazy: async () => {
          const { ResetPasswordPage } = await import('../../features/auth/pages/ResetPasswordPage');
          return { Component: ResetPasswordPage };
        },
      },
      {
        path: 'verify-email',
        lazy: async () => {
          const { EmailVerificationPage } =
            await import('../../features/auth/pages/EmailVerificationPage');
          return { Component: EmailVerificationPage };
        },
      },
    ],
  },
  {
    path: 'dashboard',
    element: (
      <RoleBasedRoute
        roles={[
          'user',
          'buyer',
          'property-owner',
          'agent-applicant',
          'approved-agent',
          'admin',
          'super-admin',
        ]}
      >
        <DashboardLayout />
      </RoleBasedRoute>
    ),
    children: [
      {
        index: true,
        lazy: async () => {
          const { DashboardHomePage } =
            await import('../../features/dashboard/pages/DashboardHomePage');
          return { Component: DashboardHomePage };
        },
      },
      {
        path: 'properties',
        lazy: async () => {
          const { DashboardPropertiesPage } =
            await import('../../features/dashboard/pages/DashboardPropertiesPage');
          return { Component: DashboardPropertiesPage };
        },
      },
      {
        path: 'properties/new',
        lazy: async () => {
          const { PropertySubmissionPage } =
            await import('../../features/dashboard/pages/PropertySubmissionPage');
          return { Component: PropertySubmissionPage };
        },
      },
      {
        path: 'properties/:propertyId/edit',
        lazy: async () => {
          const { PropertySubmissionPage } =
            await import('../../features/dashboard/pages/PropertySubmissionPage');
          return { Component: PropertySubmissionPage };
        },
      },
      {
        path: 'properties/:propertyId',
        lazy: async () => {
          const { DashboardPropertyDetailsPage } =
            await import('../../features/dashboard/pages/DashboardPropertyDetailsPage');
          return { Component: DashboardPropertyDetailsPage };
        },
      },
      {
        path: 'messages',
        lazy: async () => {
          const { MessagingPage } = await import('../../features/messaging/pages/MessagingPage');
          return { Component: MessagingPage };
        },
      },
      {
        path: 'kyc',
        lazy: async () => {
          const { KycDashboardPage } = await import('../../features/kyc/pages/KycDashboardPage');
          return { Component: KycDashboardPage };
        },
      },
      {
        path: 'kyc/submit',
        lazy: async () => {
          const { KycSubmissionPage } = await import('../../features/kyc/pages/KycSubmissionPage');
          return { Component: KycSubmissionPage };
        },
      },
      {
        path: 'agent-application',
        lazy: async () => {
          const { AgentApplicationPage } =
            await import('../../features/agents/pages/AgentApplicationPage');
          return { Component: AgentApplicationPage };
        },
      },
      {
        path: 'profile',
        lazy: async () => {
          const { DashboardProfilePage } =
            await import('../../features/dashboard/pages/DashboardProfilePage');
          return { Component: DashboardProfilePage };
        },
      },
    ],
  },
  {
    path: 'admin/dashboard',
    element: (
      <RoleBasedRoute roles={['super-admin']} permissions={['users.view', 'users.manage_status']}>
        <DashboardLayout />
      </RoleBasedRoute>
    ),
    children: [
      {
        index: true,
        lazy: async () => {
          const { AdminDashboardPage } =
            await import('../../features/auth/pages/AdminDashboardPage');
          return { Component: AdminDashboardPage };
        },
      },
    ],
  },
  {
    path: 'super-admin/dashboard',
    element: (
      <RoleBasedRoute roles={['super-admin']}>
        <DashboardLayout />
      </RoleBasedRoute>
    ),
    children: [
      {
        index: true,
        lazy: async () => {
          const { SuperAdminDashboardPage } =
            await import('../../features/auth/pages/SuperAdminDashboardPage');
          return { Component: SuperAdminDashboardPage };
        },
      },
    ],
  },
  {
    path: 'agent/dashboard',
    element: (
      <RoleBasedRoute roles={['approved-agent']}>
        <AgentDashboardLayout />
      </RoleBasedRoute>
    ),
    children: [
      {
        index: true,
        lazy: async () => {
          const { AgentDashboardPage } =
            await import('../../features/agents/pages/AgentDashboardPage');
          return { Component: AgentDashboardPage };
        },
      },
      {
        path: 'properties',
        lazy: async () => {
          const { AgentTasksPage } = await import('../../features/agents/pages/AgentTasksPage');
          return { Component: () => <AgentTasksPage view='all' /> };
        },
      },
      {
        path: 'tasks',
        lazy: async () => {
          const { AgentTasksPage } = await import('../../features/agents/pages/AgentTasksPage');
          return { Component: () => <AgentTasksPage view='open' /> };
        },
      },
      {
        path: 'completed',
        lazy: async () => {
          const { AgentTasksPage } = await import('../../features/agents/pages/AgentTasksPage');
          return { Component: () => <AgentTasksPage view='completed' /> };
        },
      },
      {
        path: 'commissions',
        lazy: async () => {
          const { AgentCommissionsPage } =
            await import('../../features/agents/pages/AgentTasksPage');
          return { Component: AgentCommissionsPage };
        },
      },
      {
        path: 'properties/:taskId',
        lazy: async () => {
          const { AgentPropertyTaskPage } =
            await import('../../features/agents/pages/AgentPropertyTaskPage');
          return { Component: AgentPropertyTaskPage };
        },
      },
      {
        path: 'tasks/:taskId/inspection',
        lazy: async () => {
          const { InspectionReportPage } =
            await import('../../features/agents/pages/InspectionReportPage');
          return { Component: InspectionReportPage };
        },
      },
      {
        path: 'verification/:taskId',
        lazy: async () => {
          const { VerificationDetailsPage } =
            await import('../../features/verification/pages/VerificationDetailsPage');
          return { Component: VerificationDetailsPage };
        },
      },
    ],
  },
]);
