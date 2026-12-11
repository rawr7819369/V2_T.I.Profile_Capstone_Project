
import { Navigate, Route, Routes } from 'react-router-dom'

import ProtectedRoute from './components/auth/ProtectedRoute'

import { AuditLogProvider } from './context/AuditLogContext'
import { SuperAdminProvider } from './context/SuperAdminContext'

import SuperAdminLayout from './layouts/SuperAdminLayout'

/*
 * ============================================================
 * AUTHENTICATION
 * ============================================================
 */
import LoginPage from './pages/auth/Login'

/*
 * ============================================================
 * SUPER ADMIN
 * ============================================================
 */
import SuperAdminDashboardPage from './pages/super-admin/Dashboard'
import SuperAdminUserManagementPage from './pages/super-admin/UserManagement'
import SuperAdminDepartmentManagementPage from './pages/super-admin/DepartmentManagement'
import SuperAdminSystemSettingsPage from './pages/super-admin/SystemSettings'
import SuperAdminAuditLogPage from './pages/super-admin/AuditLog'

/*
 * ============================================================
 * DEPARTMENT ADMIN
 * ============================================================
 */
import AdminDashboardPage from './pages/admin/Dashboard'
import AdminUploadPage from './pages/admin/Upload'
import AdminDocumentsPage from './pages/admin/DocumentManagement'
import AdminUserManagementPage from './pages/admin/UserManagement'
import AdminDepartmentSettingsPage from './pages/admin/DepartmentSettings'
import AdminFileManagementPage from './pages/admin/FileManagement'
import AdminOCRCenterPage from './pages/admin/OCRCenter'
import AdminOCRUploadPage from './pages/admin/ocr/OCRUploadPage'
import AdminPendingDocumentVerificationPage from './pages/admin/PendingDocumentVerification'
import AdminProfilePage from './pages/admin/Profile'
import AdminSearchSettingsPage from './pages/admin/SearchSettingsPage'
import AdminSharedWithMePage from './pages/admin/SharedWithMe'
import AdminSmartSearchPage from './pages/admin/SmartSearch'
import AdminSpamPage from './pages/admin/Spam'
import AdminStarredPage from './pages/admin/Starred'
import AdminTrashPage from './pages/admin/Trash'
import AdminAuditLogPage from './pages/admin/AuditLog'
import AdminFolderManagementPage from './pages/admin/FolderManagement'

/*
 * ============================================================
 * STAFF
 * ============================================================
 */
import StaffDashboardPage from './pages/staff/Dashboard'
import StaffUploadPage from './pages/staff/Upload'
import StaffScanPage from './pages/staff/Scan'
import StaffOCRReviewPage from './pages/staff/OCRReview'
import StaffSearchPage from './pages/staff/Search'
import StaffSubmittedPage from './pages/staff/Submitted'
import StaffUploadHistoryPage from './pages/staff/UploadHistory'
import StaffFilteredDocumentsPage from './pages/staff/FilteredDocuments'
import StaffDocumentsPage from './pages/staff/DocumentManagement'
import StaffAuditLogPage from './pages/staff/AuditLog'
import StaffProfilePage from './pages/staff/Profile'
import StaffFolderManagementPage from './pages/staff/FolderManagement'
import StaffTrashPage from './pages/staff/Trash'

export default function App() {
  return (
    <Routes>
      {/* ====================================================== */}
      {/* AUTHENTICATION                                         */}
      {/* ====================================================== */}

      <Route
        path="/login"
        element={<LoginPage />}
      />

      {/* ====================================================== */}
      {/* DEFAULT / FALLBACK                                     */}
      {/* ====================================================== */}

      <Route
        path="/"
        element={
          <Navigate
            to="/super-admin"
            replace
          />
        }
      />

      {/* ====================================================== */}
      {/* SUPER ADMIN                                            */}
      {/* ====================================================== */}

      <Route
        path="/super-admin"
        element={
          <ProtectedRoute
            allowedRoles={['super-admin']}
          >
            <AuditLogProvider>
              <SuperAdminProvider>
                <SuperAdminLayout />
              </SuperAdminProvider>
            </AuditLogProvider>
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={<SuperAdminDashboardPage />}
        />

        <Route
          path="users"
          element={<SuperAdminUserManagementPage />}
        />

        <Route
          path="departments"
          element={<SuperAdminDepartmentManagementPage />}
        />

        <Route
          path="settings"
          element={<SuperAdminSystemSettingsPage />}
        />

        <Route
          path="audit"
          element={<SuperAdminAuditLogPage />}
        />
      </Route>

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — DASHBOARD                           */}
      {/* ====================================================== */}

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminDashboardPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — UPLOAD DOCUMENT                     */}
      {/* ====================================================== */}

      <Route
        path="/admin/upload"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminUploadPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — DOCUMENT MANAGEMENT                 */}
      {/* ====================================================== */}

      <Route
        path="/admin/documents"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminDocumentsPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — FILE MANAGEMENT                     */}
      {/* ====================================================== */}

      <Route
        path="/admin/files"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminFileManagementPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — FOLDER MANAGEMENT                   */}
      {/* ====================================================== */}

      <Route
        path="/admin/folders"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminFolderManagementPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — PENDING VERIFICATION                */}
      {/* ====================================================== */}

      <Route
        path="/admin/pending-verification"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminPendingDocumentVerificationPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — OCR CENTER                          */}
      {/* ====================================================== */}

      <Route
        path="/admin/ocr"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminOCRCenterPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/scanned"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminOCRUploadPage enablePageCapture />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — SEARCH                              */}
      {/* ====================================================== */}

      <Route
        path="/admin/search"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminSmartSearchPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — SHARED WITH ME                      */}
      {/* ====================================================== */}

      <Route
        path="/admin/shared-with-me"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminSharedWithMePage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — STARRED                             */}
      {/* ====================================================== */}

      <Route
        path="/admin/starred"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminStarredPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — TRASH                               */}
      {/* ====================================================== */}

      <Route
        path="/admin/trash"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminTrashPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — SPAM                                */}
      {/* ====================================================== */}

      <Route
        path="/admin/spam"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminSpamPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — USER MANAGEMENT                     */}
      {/* ====================================================== */}

      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminUserManagementPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — DEPARTMENT SETTINGS                 */}
      {/* ====================================================== */}

      <Route
        path="/admin/department-settings"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminDepartmentSettingsPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — SEARCH SETTINGS                     */}
      {/* ====================================================== */}

      <Route
        path="/admin/search-settings"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminSearchSettingsPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — PROFILE                             */}
      {/* ====================================================== */}

      <Route
        path="/admin/profile"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminProfilePage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* DEPARTMENT ADMIN — AUDIT LOG                           */}
      {/* ====================================================== */}

      <Route
        path="/admin/audit"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogProvider>
              <AdminAuditLogPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — DASHBOARD                                      */}
      {/* ====================================================== */}

      <Route
        path="/staff"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffDashboardPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — UPLOAD DOCUMENT                                */}
      {/* ====================================================== */}

      <Route
        path="/staff/upload"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffUploadPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — SCAN DOCUMENT                                  */}
      {/* ====================================================== */}

      <Route
        path="/staff/scan"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffScanPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — OCR REVIEW                                     */}
      {/* ====================================================== */}

      <Route
        path="/staff/ocr-review"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffOCRReviewPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — SEARCH                                         */}
      {/* ====================================================== */}

      <Route
        path="/staff/search"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffSearchPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — SUBMITTED DOCUMENTS                            */}
      {/* ====================================================== */}

      <Route
        path="/staff/submitted"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffSubmittedPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — UPLOAD HISTORY                                 */}
      {/* ====================================================== */}

      <Route
        path="/staff/upload-history"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffUploadHistoryPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — FILTERED DOCUMENTS                             */}
      {/* ====================================================== */}

      <Route
        path="/staff/filtered"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffFilteredDocumentsPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — DOCUMENT MANAGEMENT                            */}
      {/* ====================================================== */}

      <Route
        path="/staff/documents"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffDocumentsPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — FOLDER MANAGEMENT                              */}
      {/* ====================================================== */}

      <Route
        path="/staff/folders"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffFolderManagementPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — TRASH (NEW)                                    */}
      {/* ====================================================== */}

      <Route
        path="/staff/trash"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffTrashPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — AUDIT LOG                                      */}
      {/* ====================================================== */}

      <Route
        path="/staff/audit-log"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffAuditLogPage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* STAFF — PROFILE                                        */}
      {/* ====================================================== */}

      <Route
        path="/staff/profile"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <AuditLogProvider>
              <StaffProfilePage />
            </AuditLogProvider>
          </ProtectedRoute>
        }
      />

      {/* ====================================================== */}
      {/* UNKNOWN ROUTES                                        */}
      {/* ====================================================== */}

      <Route
        path="*"
        element={
          <Navigate
            to="/login"
            replace
          />
        }
      />
    </Routes>
  )
}
