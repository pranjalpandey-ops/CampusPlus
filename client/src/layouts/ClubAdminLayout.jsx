import React from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdminSidebar from './AdminSidebar';
import ClubAdminNavbar from '../components/admin-navbars/ClubAdminNavbar';
import Ambient3DBackground from '../components/Ambient3DBackground';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Radio,
  Info,
  Lock,
  Calendar,
  User
} from 'lucide-react';

const ClubAdminLayout = () => {
  const { user } = useAuth();
  const clubTitle = user?.clubName || 'Robotics & Automation Society';

  const navItems = [
    { label: 'Club HQ Dashboard', path: '/club', exact: true, icon: LayoutDashboard },
    { label: 'Members & Core Team', path: '/club/members', icon: Users },
    { label: 'Recruitment & Applicants', path: '/club/recruitment', icon: UserPlus },
    { label: 'Club Updates', path: '/club/updates', icon: Radio },
    { label: 'Events & Proposals', path: '/club/events', icon: Calendar },
    { label: 'Club Details', path: '/club/details', icon: Info },
    { label: 'Club Profile', path: '/club/profile', icon: User },
  ];

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans flex flex-col">
      <Ambient3DBackground accent="purple" />
      <ClubAdminNavbar />
      <div className="relative z-10 flex flex-1">
        <AdminSidebar
          title={clubTitle}
          badge="CLUB ADMIN"
          badgeColor="purple"
          navItems={navItems}
          currentRole="club_admin"
        />
        <main className="flex-1 overflow-y-auto min-h-[calc(100vh-56px)] bg-transparent p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default ClubAdminLayout;
