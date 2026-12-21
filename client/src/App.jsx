import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { NotificationProvider } from './context/NotificationContext';
import { SocketProvider } from './context/SocketContext';
import { DrawerProvider } from './context/DrawerContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import Ambient3DBackground from './components/Ambient3DBackground';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ControlDrawer from './components/ControlDrawer';
import CartDrawer from './components/CartDrawer';
import StudyPodModal from './components/StudyPodModal';
import Toast from './components/Toast';
import ProtectedRoute from './components/ProtectedRoute';

// Lazy-loaded pages & role layouts for route-level code splitting
const UnauthorizedPage = lazy(() => import('./pages/UnauthorizedPage'));
const HomeDashboard = lazy(() => import('./pages/HomeDashboard'));
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const TeacherDashboard = lazy(() => import('./pages/teacher/TeacherDashboard'));
const TeacherNotesPage = lazy(() => import('./pages/teacher/TeacherNotesPage'));
const StudyNotesPage = lazy(() => import('./pages/StudyNotesPage'));
const LibraryPage = lazy(() => import('./pages/LibraryPage'));
const CanteenPage = lazy(() => import('./pages/CanteenPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const PaymentSuccessPage = lazy(() => import('./pages/PaymentSuccessPage'));
const UpdatesPage = lazy(() => import('./pages/UpdatesPage'));
const EventsPage = lazy(() => import('./pages/EventsPage'));
const ClubsPage = lazy(() => import('./pages/ClubsPage'));
const ClubDetailPage = lazy(() => import('./pages/ClubDetailPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));

// Dedicated Isolated Admin & Member Layouts
const MemberSidebarLayout = lazy(() => import('./layouts/MemberSidebarLayout'));
const LibrarianLayout = lazy(() => import('./layouts/LibrarianLayout'));
const CanteenLayout = lazy(() => import('./layouts/CanteenLayout'));
const ClubAdminLayout = lazy(() => import('./layouts/ClubAdminLayout'));
const ClubSubAdminLayout = lazy(() => import('./layouts/ClubSubAdminLayout'));
const SuperAdminLayout = lazy(() => import('./layouts/SuperAdminLayout'));

// Librarian Pages
const LibrarianDashboard = lazy(() => import('./pages/librarian/LibrarianDashboard'));
const IssuedBooksPage = lazy(() => import('./pages/librarian/IssuedBooksPage'));
const OverdueRecordsPage = lazy(() => import('./pages/librarian/OverdueRecordsPage'));
const BookInventoryPage = lazy(() => import('./pages/librarian/BookInventoryPage'));
const SectionsShelvesPage = lazy(() => import('./pages/librarian/SectionsShelvesPage'));
const JournalsPage = lazy(() => import('./pages/librarian/JournalsPage'));
const LibraryRecordsPage = lazy(() => import('./pages/librarian/LibraryRecordsPage'));
const LibraryTimingsPage = lazy(() => import('./pages/librarian/LibraryTimingsPage'));
const IssueReturnBookPage = lazy(() => import('./pages/librarian/IssueReturnBookPage'));

// Canteen Vendor Pages
const CanteenDashboard = lazy(() => import('./pages/canteen/CanteenDashboard'));
const CanteenOrdersPage = lazy(() => import('./pages/canteen/CanteenOrdersPage'));
const CanteenTransactionsPage = lazy(() => import('./pages/canteen/CanteenTransactionsPage'));
const TodaySpecialPage = lazy(() => import('./pages/canteen/TodaySpecialPage'));
const ItemAvailabilityPage = lazy(() => import('./pages/canteen/ItemAvailabilityPage'));
const OrderVerificationPage = lazy(() => import('./pages/canteen/OrderVerificationPage'));
const CanteenMenuPage = lazy(() => import('./pages/canteen/CanteenMenuPage'));
const CanteenHistoryPage = lazy(() => import('./pages/canteen/CanteenHistoryPage'));

// Club Admin Pages
const ClubDashboard = lazy(() => import('./pages/club/ClubDashboard'));
const ClubMembersPage = lazy(() => import('./pages/club/ClubMembersPage'));
const ClubEventsPage = lazy(() => import('./pages/club/ClubEventsPage'));
const ClubUpdatesPage = lazy(() => import('./pages/club/ClubUpdatesPage'));
const ClubDetailsPage = lazy(() => import('./pages/club/ClubDetailsPage'));
const ClubSettingsPage = lazy(() => import('./pages/club/ClubSettingsPage'));
const ClubRecruitmentPage = lazy(() => import('./pages/club/ClubRecruitmentPage'));
const ClubSubAdminDashboard = lazy(() => import('./pages/club/ClubSubAdminDashboard'));

// Super Admin Pages
const SuperAdminDashboard = lazy(() => import('./pages/superadmin/SuperAdminDashboard'));
const SuperAdminUsersPage = lazy(() => import('./pages/superadmin/SuperAdminUsersPage'));
const SuperAdminLibrariansPage = lazy(() => import('./pages/superadmin/SuperAdminLibrariansPage'));
const SuperAdminCanteensPage = lazy(() => import('./pages/superadmin/SuperAdminCanteensPage'));
const SuperAdminClubsPage = lazy(() => import('./pages/superadmin/SuperAdminClubsPage'));
const SuperAdminAlumniPage = lazy(() => import('./pages/superadmin/SuperAdminAlumniPage'));
const SuperAdminUpdatesPage = lazy(() => import('./pages/superadmin/SuperAdminUpdatesPage'));
const SuperAdminNotificationsPage = lazy(() => import('./pages/superadmin/SuperAdminNotificationsPage'));
const SuperAdminAuditLogsPage = lazy(() => import('./pages/superadmin/SuperAdminAuditLogsPage'));
const SuperAdminSettingsPage = lazy(() => import('./pages/superadmin/SuperAdminSettingsPage'));

const PageLoaderFallback = () => (
  <div className="min-h-[60vh] flex items-center justify-center p-8">
    <div className="w-full max-w-4xl space-y-4 animate-pulse">
      <div className="h-24 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="h-28 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
        <div className="h-28 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
        <div className="h-28 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
      </div>
    </div>
  </div>
);

const CanteenRootResolver = () => {
  const { user } = useAuth();
  if (user?.role === 'canteen_owner' || user?.role === 'super_admin') {
    return <Navigate to="/canteen/dashboard" replace />;
  }
  return <CanteenPage />;
};

const RoleDashboardRedirect = () => {
  const { user } = useAuth();
  switch (user?.role) {
    case 'student':
      return <Navigate to="/student/dashboard" replace />;
    case 'teacher':
      return <Navigate to="/teacher/dashboard" replace />;
    case 'canteen_owner':
      return <Navigate to="/canteen/dashboard" replace />;
    case 'librarian':
      return <Navigate to="/librarian/dashboard" replace />;
    case 'club_admin':
      return <Navigate to="/club/dashboard" replace />;
    case 'club_sub_admin':
      return <Navigate to="/club-sub-admin" replace />;
    case 'super_admin':
    case 'admin':
      return <Navigate to="/super-admin/dashboard" replace />;
    default:
      return <Navigate to="/" replace />;
  }
};

function AppContent() {
  const location = useLocation();
  const { user } = useAuth();

  const isCanteenVendorPath =
    location.pathname.startsWith('/canteen/') ||
    (location.pathname === '/canteen' && (user?.role === 'canteen_owner' || user?.role === 'super_admin'));

  const adminPrefixes = ['/librarian', '/club', '/club-sub-admin', '/super-admin'];

  const isAdminRoute =
    isCanteenVendorPath ||
    adminPrefixes.some((prefix) => location.pathname === prefix || location.pathname.startsWith(prefix + '/'));

  const isAuthStandalone = ['/login', '/register', '/forgot-password'].includes(location.pathname);
  const isMemberSidebarRole =
    Boolean(user) &&
    ['student', 'teacher'].includes(user.role) &&
    !isAdminRoute &&
    !isAuthStandalone &&
    location.pathname !== '/unauthorized';

  const routesTree = (
    <Suspense fallback={<PageLoaderFallback />}>
      <Routes>
        <Route path="/" element={<HomeDashboard />} />
        <Route path="/dashboard" element={<RoleDashboardRedirect />} />
        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRoles={['student', 'super_admin']}>
              <Navigate to="/student/dashboard" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute allowedRoles={['student', 'super_admin']}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher"
          element={
            <ProtectedRoute allowedRoles={['teacher', 'super_admin']}>
              <Navigate to="/teacher/dashboard" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/dashboard"
          element={
            <ProtectedRoute allowedRoles={['teacher', 'super_admin']}>
              <TeacherDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/notes"
          element={
            <ProtectedRoute allowedRoles={['teacher', 'super_admin']}>
              <TeacherNotesPage />
            </ProtectedRoute>
          }
        />
        <Route path="/teacher/lectures" element={<Navigate to="/teacher/notes" replace />} />
        <Route
          path="/notes"
          element={
            <ProtectedRoute allowedRoles={['student', 'teacher', 'super_admin']}>
              <StudyNotesPage />
            </ProtectedRoute>
          }
        />
        <Route path="/updates" element={<UpdatesPage />} />
        <Route path="/clubs" element={<ClubsPage />} />
        <Route path="/clubs/:id" element={<ClubDetailPage />} />

        <Route
          path="/library"
          element={
            <ProtectedRoute allowedRoles={['student', 'teacher', 'librarian', 'super_admin']}>
              <LibraryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute allowedRoles={['student', 'teacher']}>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment-success/:orderId"
          element={
            <ProtectedRoute allowedRoles={['student', 'teacher']}>
              <PaymentSuccessPage />
            </ProtectedRoute>
          }
        />
        <Route path="/alumni" element={<Navigate to="/dashboard" replace />} />
        <Route path="/alumni/:id" element={<Navigate to="/dashboard" replace />} />

        <Route
          path="/events"
          element={
            <ProtectedRoute allowedRoles={['student', 'teacher']}>
              <EventsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <CalendarPage />
            </ProtectedRoute>
          }
        />

        {/* CANTEEN UNIFIED ROUTE HIERARCHY */}
        <Route path="/canteen">
          <Route
            index
            element={
              <ProtectedRoute allowedRoles={['student', 'teacher', 'canteen_owner', 'super_admin']}>
                <CanteenRootResolver />
              </ProtectedRoute>
            }
          />
          <Route
            element={
              <ProtectedRoute allowedRoles={['canteen_owner', 'super_admin']}>
                <CanteenLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<CanteenDashboard />} />
            <Route path="orders" element={<CanteenOrdersPage />} />
            <Route path="transactions" element={<CanteenTransactionsPage />} />
            <Route path="special" element={<TodaySpecialPage />} />
            <Route path="availability" element={<ItemAvailabilityPage />} />
            <Route path="verify" element={<OrderVerificationPage />} />
            <Route path="menu" element={<CanteenMenuPage />} />
            <Route path="history" element={<CanteenHistoryPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* LIBRARIAN DEDICATED SUITE */}
        <Route
          path="/librarian"
          element={
            <ProtectedRoute allowedRoles={['librarian', 'super_admin']}>
              <LibrarianLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<LibrarianDashboard />} />
          <Route path="dashboard" element={<LibrarianDashboard />} />
          <Route path="issue-return" element={<IssueReturnBookPage />} />
          <Route path="issued" element={<IssuedBooksPage />} />
          <Route path="overdue" element={<OverdueRecordsPage />} />
          <Route path="inventory" element={<BookInventoryPage />} />
          <Route path="sections" element={<SectionsShelvesPage />} />
          <Route path="journals" element={<JournalsPage />} />
          <Route path="records" element={<LibraryRecordsPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="timings" element={<LibraryTimingsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* CLUB ADMIN SUITE */}
        <Route
          path="/club"
          element={
            <ProtectedRoute allowedRoles={['club_admin', 'super_admin']}>
              <ClubAdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ClubDashboard />} />
          <Route path="dashboard" element={<ClubDashboard />} />
          <Route path="members" element={<ClubMembersPage />} />
          <Route path="recruitment" element={<ClubRecruitmentPage />} />
          <Route path="sub-admins" element={<Navigate to="/club/dashboard" replace />} />
          <Route path="events" element={<ClubEventsPage />} />
          <Route path="updates" element={<ClubUpdatesPage />} />
          <Route path="details" element={<ClubDetailsPage />} />
          <Route path="settings" element={<ClubSettingsPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* CLUB SUB-ADMIN WORKSPACE */}
        <Route
          path="/club-sub-admin"
          element={
            <ProtectedRoute allowedRoles={['club_sub_admin', 'club_admin', 'super_admin']}>
              <ClubSubAdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ClubSubAdminDashboard />} />
          <Route path="dashboard" element={<ClubSubAdminDashboard />} />
          <Route path="members" element={<ClubMembersPage />} />
          <Route path="updates" element={<ClubUpdatesPage />} />
          <Route path="details" element={<ClubDetailsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* SUPER ADMIN HQ */}
        <Route
          path="/super-admin"
          element={
            <ProtectedRoute allowedRoles={['super_admin']}>
              <SuperAdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<SuperAdminDashboard />} />
          <Route path="dashboard" element={<SuperAdminDashboard />} />
          <Route path="users" element={<SuperAdminUsersPage />} />
          <Route path="librarians" element={<SuperAdminLibrariansPage />} />
          <Route path="canteens" element={<SuperAdminCanteensPage />} />
          <Route path="clubs" element={<SuperAdminClubsPage />} />
          <Route path="alumni" element={<SuperAdminAlumniPage />} />
          <Route path="updates" element={<SuperAdminUpdatesPage />} />
          <Route path="notifications" element={<SuperAdminNotificationsPage />} />
          <Route path="audit-logs" element={<SuperAdminAuditLogsPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="settings" element={<SuperAdminSettingsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* Authentication Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );

  return (
    <div
      className={`relative min-h-screen flex flex-col font-sans bg-[var(--bg-canvas)] text-[var(--text-primary)] ${
        isAdminRoute ? 'admin-shell' : 'consumer-shell'
      }`}
    >
      {!isAdminRoute && !isAuthStandalone && location.pathname !== '/' && (
        <Ambient3DBackground accent={user?.role === 'teacher' ? 'cyan' : 'indigo'} />
      )}
      {!isAdminRoute && !isAuthStandalone && !isMemberSidebarRole && <Navbar />}

      {isMemberSidebarRole ? (
        <div className="relative z-10 flex-1 flex flex-col">
          <MemberSidebarLayout>{routesTree}</MemberSidebarLayout>
        </div>
      ) : (
        <main className="relative z-10 flex-1">{routesTree}</main>
      )}

      {!isAdminRoute && !isAuthStandalone && (
        <>
          {!isMemberSidebarRole && <Footer />}
          <ControlDrawer />
          <CartDrawer />
          <StudyPodModal />
        </>
      )}

      <Toast />
    </div>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Router>
        <AuthProvider>
          <ThemeProvider>
            <LanguageProvider>
              <SocketProvider>
                <CartProvider>
                  <NotificationProvider>
                    <DrawerProvider>
                      <AppContent />
                    </DrawerProvider>
                  </NotificationProvider>
                </CartProvider>
              </SocketProvider>
            </LanguageProvider>
          </ThemeProvider>
        </AuthProvider>
      </Router>
    </MotionConfig>
  );
}

export default App;
