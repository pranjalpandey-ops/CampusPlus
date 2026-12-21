import React from 'react';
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
import UnauthorizedPage from './pages/UnauthorizedPage';

// Public / Student / Faculty Pages
import HomeDashboard from './pages/HomeDashboard';
import StudentDashboard from './pages/student/StudentDashboard';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherNotesPage from './pages/teacher/TeacherNotesPage';
import StudyNotesPage from './pages/StudyNotesPage';
import LibraryPage from './pages/LibraryPage';
import CanteenPage from './pages/CanteenPage';
import CheckoutPage from './pages/CheckoutPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import UpdatesPage from './pages/UpdatesPage';
import EventsPage from './pages/EventsPage';
import ClubsPage from './pages/ClubsPage';
import ClubDetailPage from './pages/ClubDetailPage';
import CalendarPage from './pages/CalendarPage';
import ProfilePage from './pages/ProfilePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';

// Dedicated Isolated Admin & Member Layouts
import MemberSidebarLayout from './layouts/MemberSidebarLayout';
import LibrarianLayout from './layouts/LibrarianLayout';
import CanteenLayout from './layouts/CanteenLayout';
import ClubAdminLayout from './layouts/ClubAdminLayout';
import ClubSubAdminLayout from './layouts/ClubSubAdminLayout';
import SuperAdminLayout from './layouts/SuperAdminLayout';

// Librarian Pages
import LibrarianDashboard from './pages/librarian/LibrarianDashboard';
import IssuedBooksPage from './pages/librarian/IssuedBooksPage';
import OverdueRecordsPage from './pages/librarian/OverdueRecordsPage';
import BookInventoryPage from './pages/librarian/BookInventoryPage';
import SectionsShelvesPage from './pages/librarian/SectionsShelvesPage';
import JournalsPage from './pages/librarian/JournalsPage';
import LibraryRecordsPage from './pages/librarian/LibraryRecordsPage';
import LibraryTimingsPage from './pages/librarian/LibraryTimingsPage';
import IssueReturnBookPage from './pages/librarian/IssueReturnBookPage';

// Canteen Vendor Pages
import CanteenDashboard from './pages/canteen/CanteenDashboard';
import CanteenOrdersPage from './pages/canteen/CanteenOrdersPage';
import CanteenTransactionsPage from './pages/canteen/CanteenTransactionsPage';
import TodaySpecialPage from './pages/canteen/TodaySpecialPage';
import ItemAvailabilityPage from './pages/canteen/ItemAvailabilityPage';
import OrderVerificationPage from './pages/canteen/OrderVerificationPage';
import CanteenMenuPage from './pages/canteen/CanteenMenuPage';
import CanteenHistoryPage from './pages/canteen/CanteenHistoryPage';

// Club Admin Pages
import ClubDashboard from './pages/club/ClubDashboard';
import ClubMembersPage from './pages/club/ClubMembersPage';
import ClubSubAdminsPage from './pages/club/ClubSubAdminsPage';
import ClubEventsPage from './pages/club/ClubEventsPage';
import ClubUpdatesPage from './pages/club/ClubUpdatesPage';
import ClubDetailsPage from './pages/club/ClubDetailsPage';
import ClubSettingsPage from './pages/club/ClubSettingsPage';
import ClubRecruitmentPage from './pages/club/ClubRecruitmentPage';
import ClubSubAdminDashboard from './pages/club/ClubSubAdminDashboard';

// Super Admin Pages
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard';
import SuperAdminUsersPage from './pages/superadmin/SuperAdminUsersPage';
import SuperAdminLibrariansPage from './pages/superadmin/SuperAdminLibrariansPage';
import SuperAdminCanteensPage from './pages/superadmin/SuperAdminCanteensPage';
import SuperAdminClubsPage from './pages/superadmin/SuperAdminClubsPage';
import SuperAdminAlumniPage from './pages/superadmin/SuperAdminAlumniPage';
import SuperAdminUpdatesPage from './pages/superadmin/SuperAdminUpdatesPage';
import SuperAdminNotificationsPage from './pages/superadmin/SuperAdminNotificationsPage';
import SuperAdminAuditLogsPage from './pages/superadmin/SuperAdminAuditLogsPage';
import SuperAdminSettingsPage from './pages/superadmin/SuperAdminSettingsPage';

// Resolver for /canteen root path
const CanteenRootResolver = () => {
  const { user } = useAuth();
  if (user?.role === 'canteen_owner' || user?.role === 'super_admin') {
    return <Navigate to="/canteen/dashboard" replace />;
  }
  return <CanteenPage />;
};

// Resolver for /dashboard based on the 6 roles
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

  const isCanteenVendorPath = location.pathname.startsWith('/canteen/') || 
    (location.pathname === '/canteen' && (user?.role === 'canteen_owner' || user?.role === 'super_admin'));

  const adminPrefixes = [
    '/librarian',
    '/club',
    '/club-sub-admin',
    '/super-admin'
  ];

  const isAdminRoute = isCanteenVendorPath || adminPrefixes.some(prefix => 
    location.pathname === prefix || location.pathname.startsWith(prefix + '/')
  );

  const isAuthStandalone = location.pathname === '/login';
  const isMemberSidebarRole =
    Boolean(user) &&
    ['student', 'teacher'].includes(user.role) &&
    !isAdminRoute &&
    !isAuthStandalone &&
    !['/register', '/forgot-password', '/unauthorized'].includes(location.pathname);

  const routesTree = (
        <Routes>
          {/* ========================================================
              PUBLIC ROUTES (Home, Updates, Clubs) + LOCKED DASHBOARDS
              ======================================================== */}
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
          <Route
            path="/teacher/lectures"
            element={<Navigate to="/teacher/notes" replace />}
          />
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

          {/* Locked Student & Member Dashboards */}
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

          {/* Events strictly isolated for Student and Teacher */}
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

          {/* ========================================================
              CANTEEN UNIFIED ROUTE HIERARCHY (Locked)
              ======================================================== */}
          <Route path="/canteen">
            <Route
              index
              element={
                <ProtectedRoute allowedRoles={['student', 'teacher', 'canteen_owner', 'super_admin']}>
                  <CanteenRootResolver />
                </ProtectedRoute>
              }
            />

            {/* Nested Vendor Management Suite */}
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

          {/* ========================================================
              1. LIBRARIAN DEDICATED SUITE (/librarian/*)
              ======================================================== */}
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

          {/* ========================================================
              2. CLUB ADMIN SUITE (/club/*)
              ======================================================== */}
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

          {/* ========================================================
              3. CLUB SUB-ADMIN WORKSPACE (/club-sub-admin/*)
              ======================================================== */}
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

          {/* ========================================================
              4. SUPER ADMIN HQ (/super-admin/*)
              ======================================================== */}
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

          {/* Authentication & Security Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
  );

  return (
    <div className={`relative min-h-screen flex flex-col font-sans bg-[var(--bg-canvas)] text-[var(--text-primary)] ${
      isAdminRoute ? 'admin-shell' : 'consumer-shell'
    }`}>
      {!isAdminRoute && !isAuthStandalone && location.pathname !== '/' && (
        <Ambient3DBackground accent={user?.role === 'teacher' ? 'cyan' : 'indigo'} />
      )}
      {/* Public Navbar shown ONLY when NOT in an admin shell, standalone auth, or Student/Teacher sidebar shell */}
      {!isAdminRoute && !isAuthStandalone && !isMemberSidebarRole && <Navbar />}

      {isMemberSidebarRole ? (
        <div className="relative z-10 flex-1 flex flex-col">
          <MemberSidebarLayout>{routesTree}</MemberSidebarLayout>
        </div>
      ) : (
        <main className="relative z-10 flex-1">{routesTree}</main>
      )}

      {/* Consumer Footer & Overlays */}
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
      <ThemeProvider>
        <LanguageProvider>
          <Router>
            <AuthProvider>
              <SocketProvider>
                <CartProvider>
                  <NotificationProvider>
                    <DrawerProvider>
                      <AppContent />
                    </DrawerProvider>
                  </NotificationProvider>
                </CartProvider>
              </SocketProvider>
            </AuthProvider>
          </Router>
        </LanguageProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
