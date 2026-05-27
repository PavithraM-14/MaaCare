import React from 'react';
import type { ReactNode } from 'react';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import MothersPage from './pages/MothersPage';
import MotherDetailsPage from './pages/MotherDetailsPage';
import AlertsPage from './pages/AlertsPage';
import ChatDemoPage from './pages/ChatDemoPage';
import { DashboardLayout } from './components/layouts/DashboardLayout';

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
  public?: boolean;
  children?: RouteConfig[];
}

export const routes: RouteConfig[] = [
  {
    name: 'Home',
    path: '/',
    element: <LandingPage />,
    public: true,
  },
  {
    name: 'Login',
    path: '/login',
    element: <LoginPage />,
    public: true,
  },
  {
    name: 'Dashboard Shell',
    path: '/',
    element: <DashboardLayout />,
    public: false,
    children: [
      { name: 'Dashboard', path: '/dashboard', element: <DashboardPage /> },
      { name: 'Mothers', path: '/mothers', element: <MothersPage /> },
      { name: 'Mother Details', path: '/mothers/:id', element: <MotherDetailsPage /> },
      { name: 'Alerts', path: '/alerts', element: <AlertsPage /> },
      { name: 'Chat Demo', path: '/chat', element: <ChatDemoPage /> },
    ],
  },
];
