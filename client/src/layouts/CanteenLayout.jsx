import React from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdminSidebar from './AdminSidebar';
import CanteenNavbar from '../components/admin-navbars/CanteenNavbar';
import Ambient3DBackground from '../components/Ambient3DBackground';
import {
  LayoutDashboard,
  ShoppingBag,
  CreditCard,
  Flame,
  CheckCircle,
  KeyRound,
  UtensilsCrossed,
  History,
  User
} from 'lucide-react';

const CanteenLayout = () => {
  const { user } = useAuth();
  const canteenTitle = user?.canteenName || 'Campus Canteen Dining Services';

  const navItems = [
    { label: 'Dashboard', path: '/canteen/dashboard', exact: true, icon: LayoutDashboard },
    { label: 'Live Orders', path: '/canteen/orders', icon: ShoppingBag },
    { label: 'Verify Code', path: '/canteen/verify', icon: KeyRound },
    { label: 'Menu Master', path: '/canteen/menu', icon: UtensilsCrossed },
    { label: "Today's Special", path: '/canteen/special', icon: Flame },
    { label: 'Stock & Items', path: '/canteen/availability', icon: CheckCircle },
    { label: 'Transactions', path: '/canteen/transactions', icon: CreditCard },
    { label: 'Order History', path: '/canteen/history', icon: History },
    { label: 'Canteen Profile', path: '/canteen/profile', icon: User },
  ];

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans flex flex-col">
      <Ambient3DBackground accent="amber" />
      <CanteenNavbar />
      <div className="relative z-10 flex flex-1">
        <AdminSidebar
          title={canteenTitle}
          subtitle="Kitchen & Orders"
          badge="CANTEEN OWNER"
          badgeColor="orange"
          navItems={navItems}
          currentRole="canteen_owner"
        />
        <main className="flex-1 overflow-y-auto min-h-[calc(100vh-56px)] bg-transparent p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default CanteenLayout;
