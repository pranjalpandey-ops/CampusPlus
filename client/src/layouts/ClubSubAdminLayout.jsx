import React from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdminSidebar from './AdminSidebar';
import ClubSubAdminNavbar from '../components/admin-navbars/ClubSubAdminNavbar';
import Ambient3DBackground from '../components/Ambient3DBackground';
import {
  LayoutDashboard,
  Users,
  Radio,
  Info,
  User
} from 'lucide-react';

const ClubSubAdminLayout = () => {
  const { user } = useAuth();
  const clubTitle = user?.clubName || 'Robotics & Automation Society';

  const navItems = [
    { label: 'Sub-Admin Workspace', path: '/club-sub-admin', exact: true, icon: LayoutDashboard },
    { label: 'Delegated Members', path: '/club-sub-admin/members', icon: Users },
    { label: 'Delegated Bulletins', path: '/club-sub-admin/updates', icon: Radio },
    { label: 'Delegated Club Info', path: '/club-sub-admin/details', icon: Info },
    { label: 'Account Profile', path: '/club-sub-admin/profile', icon: User },
  ];

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans flex flex-col">
      <Ambient3DBackground accent="purple" />
      <ClubSubAdminNavbar />
      <div className="relative z-10 flex flex-1">
        <AdminSidebar
          title={clubTitle}
          subtitle="Club Coordinator"
          badge="SUB-ADMIN"
          badgeColor="pink"
          navItems={navItems}
          currentRole="club_sub_admin"
        />
        <main className="flex-1 overflow-y-auto min-h-[calc(100vh-56px)] bg-transparent p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default ClubSubAdminLayout;
