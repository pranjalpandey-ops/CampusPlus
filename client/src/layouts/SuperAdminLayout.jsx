import React from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import SuperAdminNavbar from '../components/admin-navbars/SuperAdminNavbar';
import Ambient3DBackground from '../components/Ambient3DBackground';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  UtensilsCrossed,
  Award,
  Radio,
  Bell,
  Activity,
  Calendar as CalendarIcon
} from 'lucide-react';

const SuperAdminLayout = () => {
  const navItems = [
    { label: 'Dashboard', path: '/super-admin', exact: true, icon: LayoutDashboard },
    { label: 'Users & Staff', path: '/super-admin/users', icon: Users },
    { label: 'Librarians', path: '/super-admin/librarians', icon: BookOpen },
    { label: 'Canteens', path: '/super-admin/canteens', icon: UtensilsCrossed },
    { label: 'Clubs & Proposals', path: '/super-admin/clubs', icon: Award },
    { label: 'Calendar', path: '/super-admin/calendar', icon: CalendarIcon },
    { label: 'Campus Updates', path: '/super-admin/updates', icon: Radio },
    { label: 'Notifications', path: '/super-admin/notifications', icon: Bell },
    { label: 'Activity Log', path: '/super-admin/audit-logs', icon: Activity },
  ];

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans flex flex-col">
      <Ambient3DBackground accent="rose" />
      <SuperAdminNavbar />
      <div className="relative z-10 flex flex-1">
        <AdminSidebar
          title="Campus Administration"
          subtitle="Super Admin Workspace"
          badge="SUPER ADMIN"
          badgeColor="rose"
          navItems={navItems}
          currentRole="super_admin"
        />
        <main className="flex-1 overflow-y-auto min-h-[calc(100vh-56px)] bg-transparent p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default SuperAdminLayout;
