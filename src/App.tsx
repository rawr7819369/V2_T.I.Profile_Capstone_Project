import { Route, Routes } from 'react-router-dom'
import Login from './pages/auth/Login'
import ProtectedRoute from './components/auth/ProtectedRoute'
import { AuditLogProvider } from './context/AuditLogContext'

// Admin
import Dashboard from './pages/admin/Dashboard'
import AdminProfile from './pages/admin/Profile'
import AdminUserManagement from './pages/admin/UserManagement'
import FileManagement from './pages/admin/FileManagement'
import DocumentManagement from './pages/admin/DocumentManagement'
import OCRCenter from './pages/admin/OCRCenter'
import OCRHistoryPage from './pages/admin/ocr/OCRHistoryPage'
import OCROverviewPage from './pages/admin/ocr/OCROverviewPage'
import OCRQueuePage from './pages/admin/ocr/OCRQueuePage'
import OCRSearchPage from './pages/admin/ocr/OCRSearchPage'
import OCRUploadPage from './pages/admin/ocr/OCRUploadPage'
import SmartSearch from './pages/admin/SmartSearch'
import SharedWithMe from './pages/admin/SharedWithMe'
import Recent from './pages/admin/Recent'
import Starred from './pages/admin/Starred'
import Spam from './pages/admin/Spam'
import Trash from './pages/admin/Trash'
import DepartmentSettings from './pages/admin/DepartmentSettings'
import StoragePage from './pages/admin/Storage'

// Super Admin
import SuperAdminDashboardPage from './pages/super-admin/Dashboard'
import SuperAdminUserManagementPage from './pages/super-admin/UserManagement'
import SuperAdminDepartmentManagementPage from './pages/super-admin/DepartmentManagement'
import SuperAdminSystemSettingsPage from './pages/super-admin/SystemSettings'
import SuperAdminAuditLogPage from './pages/super-admin/AuditLog'
import { SuperAdminProvider } from './context/SuperAdminContext'

// Staff
import StaffDashboard from './pages/staff/Dashboard'
import StaffDocumentManagement from './pages/staff/DocumentManagement'
import StaffUpload from './pages/staff/Upload'
import StaffScan from './pages/staff/Scan'
import StaffOCRReview from './pages/staff/OCRReview'
import StaffSearch from './pages/staff/Search'
import StaffSubmitted from './pages/staff/Submitted'
import StaffUploadHistory from './pages/staff/UploadHistory'
import StaffFilteredDocuments from './pages/staff/FilteredDocuments'
import StaffRecent from './pages/staff/Recent'
import StaffStorage from './pages/staff/Storage'
import StaffProfile from './pages/staff/Profile'

// Landing
import LandingPage from './pages/landing/LandingPage'

function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />

      {/* ── Admin Routes ─────────────────────────────────────── */}
      <Route path="/dashboard" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <Dashboard />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/profile" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <AdminProfile />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/admin/users" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <AdminUserManagement />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/file-management" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <FileManagement />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/document-management" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <DocumentManagement />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/ocr-center" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <OCRCenter />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/ocr-center/overview" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <OCROverviewPage />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/ocr-center/upload" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <OCRUploadPage />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/ocr-center/queue" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <OCRQueuePage />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/ocr-center/search" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <OCRSearchPage />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/ocr-center/history" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <OCRHistoryPage />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/smart-search" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <SmartSearch />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/library/shared" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <SharedWithMe />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/library/recent" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <Recent />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/library/starred" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <Starred />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/library/spam" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <Spam />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/library/trash" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <Trash />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/department-settings" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <DepartmentSettings />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/storage" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AuditLogProvider>
            <StoragePage />
          </AuditLogProvider>
        </ProtectedRoute>
      } />

      {/* ── Staff Routes ──────────────────────────────────────── */}
      <Route path="/staff" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffDashboard />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff/dashboard" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffDashboard />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff/documents" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffDocumentManagement />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff/profile" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffProfile />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff/upload" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffUpload />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff/scan" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffScan />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff/ocr-review" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffOCRReview />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff/search" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffSearch />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff/submitted" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffSubmitted />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff/upload-history" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffUploadHistory />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff/filtered" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffFilteredDocuments />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff/recent" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffRecent />
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/staff/storage" element={
        <ProtectedRoute allowedRoles={['staff']}>
          <AuditLogProvider>
            <StaffStorage />
          </AuditLogProvider>
        </ProtectedRoute>
      } />

      {/* ── Super Admin Routes ────────────────────────────────── */}
      <Route path="/super-admin" element={
        <ProtectedRoute allowedRoles={['super-admin']}>
          <AuditLogProvider>
            <SuperAdminProvider>
              <SuperAdminDashboardPage />
            </SuperAdminProvider>
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/super-admin/users" element={
        <ProtectedRoute allowedRoles={['super-admin']}>
          <AuditLogProvider>
            <SuperAdminProvider>
              <SuperAdminUserManagementPage />
            </SuperAdminProvider>
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/super-admin/departments" element={
        <ProtectedRoute allowedRoles={['super-admin']}>
          <AuditLogProvider>
            <SuperAdminProvider>
              <SuperAdminDepartmentManagementPage />
            </SuperAdminProvider>
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/super-admin/settings" element={
        <ProtectedRoute allowedRoles={['super-admin']}>
          <AuditLogProvider>
            <SuperAdminProvider>
              <SuperAdminSystemSettingsPage />
            </SuperAdminProvider>
          </AuditLogProvider>
        </ProtectedRoute>
      } />
      <Route path="/super-admin/audit" element={
        <ProtectedRoute allowedRoles={['super-admin']}>
          <AuditLogProvider>
            <SuperAdminProvider>
              <SuperAdminAuditLogPage />
            </SuperAdminProvider>
          </AuditLogProvider>
        </ProtectedRoute>
      } />
    </Routes>
  )
}

export default App
