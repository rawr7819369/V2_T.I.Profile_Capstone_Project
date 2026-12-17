# Functional Test Plan

Use this checklist against a local/mock build first. Mark each row `Pass` or
`Fail` and record a defect link or reproduction notes when it fails. These
checks do not require live Supabase credentials.

## Functional checklist

| Feature | Steps | Expected result | Role | Department | Pass/Fail |
|---|---|---|---|---|---|
| Login and role routing | Sign in with a Super Admin account; visit an Admin and Staff URL. | Super Admin routes load; unauthorized role routes are denied or redirected. | Super Admin | System | Not run |
| Login and role routing | Sign in as Department Admin; open Admin, Staff, and Super Admin routes. | Only Department Admin routes load. | Department Admin | Dept A | Not run |
| Login and role routing | Repeat with Staff; open Staff, Admin, and Super Admin routes. | Only Staff routes load. | Staff | Dept A | Not run |
| Department context | Repeat login and route checks with users assigned to Dept B. | The role guard and department context remain correct for Dept B. | Admin and Staff | Dept B | Not run |
| Super Admin dashboard | Open the dashboard and inspect the displayed system metrics. | Metrics load without exposing controls belonging to another role. | Super Admin | System | Not run |
| Account management | Create/edit/deactivate test accounts; assign and remove department membership. | Changes persist and the account receives only its assigned role and department scope. | Super Admin | Dept A and Dept B | Not run |
| System settings | Edit a reversible test setting and restore it. | Setting saves, is visible after reload, and unrelated settings remain unchanged. | Super Admin | System | Not run |
| Super Admin audit log and reports | Generate/open reports and inspect an audit entry for a test action. | Report content is readable and the audit actor/action/time are correct. | Super Admin | Dept A and Dept B data | Not run |
| Department dashboard | Open dashboard and compare counts with seeded Dept A records. | Only the department’s permitted documents and activity are represented. | Department Admin | Dept A | Not run |
| Admin upload and OCR | Upload a supported PDF, JPEG, or PNG and inspect OCR results. | OCR completes; classification reasoning is present; editable metadata can be saved. | Department Admin | Dept A | Not run |
| Staff upload and OCR | Repeat the same fixture and edits through Staff Upload. | OCR/classification behavior matches Admin; department comes from the signed-in profile. | Staff | Dept A | Not run |
| OCR metadata review | Edit title, document type, date, reference, category, and access level; save and reopen. | Edited values persist; unedited OCR fields and classification reasoning remain intact. | Admin and Staff | Dept A and Dept B | Not run |
| Category display and search | Seed or upload memo, manual, and policy samples; search each type. | Each type is searchable and visibly labeled; OCR title remains secondary to original filename. | Admin and Staff | Dept A and Dept B | Not run |
| Duplicate: same file | Upload one file, then upload the same bytes again. | Second upload is identified as a same-department content duplicate with the standard warning/options. | Admin and Staff | Dept A | Not run |
| Duplicate: renamed copy | Upload identical bytes with a different filename. | Duplicate is identified by SHA-256, not filename. | Admin and Staff | Dept A | Not run |
| Duplicate: similar name | Upload a different document with a similar/normalized filename. | It is not blocked unless its content or OCR identity also matches. | Admin and Staff | Dept A | Not run |
| Duplicate: rescanned/OCR identity | Upload a different scan with matching title, reference, and date metadata. | Matching OCR identity is flagged within the same department. | Admin and Staff | Dept A | Not run |
| Duplicate: another department | Upload identical bytes in Dept A, then Dept B. | Dept B is not blocked by Dept A’s document; duplicate scope is department-local. | Admin and Staff | Dept A and Dept B | Not run |
| Naming and display | Compare upload queue, search, archive, detail, download, audit/export names. | The original `file_name` is the primary display/download name; OCR title is secondary. | Super Admin, Admin, and Staff | Dept A and Dept B | Not run |
| Document viewer: older record | Open an older document from search, archive, detail, submitted/history, verification, and bin views. | A fresh storage access is used; the file opens or a clear retryable error is shown. | Admin and Staff | Dept A and Dept B | Not run |
| Document viewer: expired session | Expire the test session, open a document, then use Retry after signing in again. | The viewer refreshes/retries once or clearly requests sign-in; raw auth JSON is not shown. | Admin and Staff | Dept A | Not run |
| Viewer department boundary | Try another department’s document by list, search, direct ID, and guessed storage path. | The document and file are denied; no content or signed URL is returned. | Admin and Staff | Dept A against Dept B | Not run |
| Scan Hardcopy | On `/staff/scan` and `/admin/scanned`, verify the page title, one-line intro, and scanned-document breadcrumb. Confirm the card has one short description and a distinct “Document composer” title. With the agent disconnected, inspect setup guidance; with it connected and no pages, inspect the connected empty state. Check that the top-right label is “Input method” with Scanner (local agent) and Add file options. While Scanner is selected, add a JPG, PNG, or PDF using the adjacent Add file button. Pair the agent and expand Scan settings. Test a flatbed-only device and a duplex-capable flatbed/feeder device. | Both pages behave identically. Agent setup guidance appears only when disconnected; connected empty state says “No pages yet. Click Scan pages to start.” The 300-DPI/grayscale-or-BW/flat-page/PDF tip remains visible. After devices load, status reads “Connected - N scanner(s) available”; list failures show a clear “Unable to load scanner list” message. Settings are collapsed by default; defaults are flatbed, 300 DPI, grayscale, and Auto paper size when supported or A4 otherwise. The setting is labeled “Scan from” with Flatbed and Document feeder options. Duplex appears for a supported duplex feeder and is hidden when Flatbed is selected. The populated composer shows “1 document - N pages”, “Page X of N”, and “Create PDF and run OCR”; the combined document enters shared OCR, progress, and duplicate checking. | Admin and Staff | Dept A and Dept B | Not run |
| Large PDF limits | Upload a PDF under and over the configured size/page limits. | Under-limit file processes; over-limit file receives a friendly message before OCR starts. | Admin and Staff | Dept A | Not run |
| Search, filters, pagination | Search by filename, OCR text, reference, title, category/type; use format/date/status filters and next/previous pages. | Results are department-scoped, wildcards are literal, selected columns are narrow, and page totals/navigation are consistent. | Admin and Staff | Dept A and Dept B | Not run |
| Archive and document details | Open archive, inspect metadata/raw extracted text, and view/download an allowed document. | Correct metadata/text and file are shown; other department records are absent. | Admin and Staff | Dept A and Dept B | Not run |
| Pending verification | Approve a pending document; reject another with a reason; open each file first. | Admin can view before action; status/reason and audit event are saved. | Department Admin | Dept A and Dept B | Not run |
| Submitted, filtered, and upload history | Open each Staff module and use its available filters/actions. | Only visible records appear; original filenames and document type are consistent. | Staff | Dept A and Dept B | Not run |
| Shared-with-me, starred, and spam | Open each Admin module; view and act on seeded records. | Each list uses the shared viewer and respects department/access policy. | Department Admin | Dept A and Dept B | Not run |
| Trash/bin | Move a test document to trash, view it, restore it, then repeat with a deletable fixture. | Trash state, restore/delete actions, viewer, and audit records are consistent. | Admin and Staff | Dept A and Dept B | Not run |
| Access rules and category settings | Change a reversible access rule/category setting and test with Staff. | The changed rule is applied only to its intended department and can be restored. | Department Admin | Dept A and Dept B | Not run |
| Audit trail | Perform upload, edit, approve/reject, archive, restore, and download actions. | Each supported action records the correct actor, department, target, and time. | Super Admin, Admin, and Staff | Dept A and Dept B | Not run |
| Department reports | Export PDF and CSV reports for seeded department records. | Exports open, respect filters and access scope, and use the original file name. | Department Admin | Dept A and Dept B | Not run |
| Notifications | Trigger an upload/verification notification and open it. | Notification is visible to the intended user only and links to an authorized record. | Admin and Staff | Dept A and Dept B | Not run |
| Document validity without expiry monitoring | Inspect upload/review forms, details, lists, filters, badges, notifications, reports, and settings. | Issue/effectivity information remains where applicable; no document-expiry fields, expired/expiring document labels, jobs, or behavior remain. Session and temporary-link expiration are separate controls. | Super Admin, Admin, and Staff | Dept A and Dept B | Not run |

## Manual tests in a TEST Supabase project

**Prerequisite:** create and configure a separate TEST Supabase project first.
These steps are a test plan only: no project was queried, seeded, migrated, or
changed while authoring this file.

### Setup steps

1. Create a dedicated TEST project and keep its URL/keys out of production
   configuration. Use only a local test build and test-only credentials.
2. Create two departments, Dept A and Dept B, with distinct identifiers.
3. Seed one Super Admin, one Department Admin and one Staff account for each
   department (five accounts total). Assign the Admin/Staff profiles only to
   their corresponding department.
4. Create the required documents bucket as **private**. Configure table and
   Storage policies in the TEST project only, after reviewing the approved
   access design. Do not apply a draft migration as part of this test plan.
5. Seed at least one verified, one pending, and one trashed document per
   department. Store files under department-specific paths and record their
   document IDs and paths for controlled negative tests.
6. Seed one identical file in each department, plus a renamed copy,
   similar-named different content, and a rescanned copy with matching OCR
   title/reference/date. Add representative memo, manual, and policy records.
7. Record expected roles, departments, statuses, paths, and file hashes in a
   test-only worksheet. Do not use real personal or production documents.

### Role/department matrix

| Role session | Dataset exercised | Required checks | Expected result | Pass/Fail |
|---|---|---|---|---|
| Super Admin | Dept A and Dept B | Login, account/department administration, system settings, audit and reports; try a document ID/path not assigned to the session. | Admin functions work; unassigned document access is denied by the stated department policy. | Not run |
| Department Admin A | Dept A, then Dept B | Upload, OCR review, approve/reject, archive, trash, reports; attempt Dept B document by direct ID and path. | Dept A actions work; Dept B document and file are denied. | Not run |
| Staff A | Dept A, then Dept B | Upload, OCR edit, search/view/download, scan, submitted/history; attempt Dept B document by direct ID and path. | Dept A actions work; Dept B document and file are denied. | Not run |
| Department Admin B | Dept B, then Dept A | Repeat Admin workflows; attempt Dept A document by direct ID and path. | Dept B actions work; Dept A document and file are denied. | Not run |
| Staff B | Dept B, then Dept A | Repeat Staff workflows; attempt Dept A document by direct ID and path. | Dept B actions work; Dept A document and file are denied. | Not run |

### Storage and department isolation checks

- For each Admin/Staff account, verify another department’s document is absent
  from lists and search, then attempt its direct document ID and storage path.
  Both must be denied without exposing file bytes or a usable URL.
- Upload identical bytes in Dept A and Dept B. The second department’s upload
  must not be blocked by a duplicate in the first department.
- In the Supabase dashboard, verify the `documents` bucket is private and
  inspect the `storage.objects` policies. Confirm reads/downloads require the
  matching department and role and cannot be granted by guessing a path.
- Verify document-table RLS and Storage authorization together: a permitted
  row lookup must not allow access to a file outside the caller’s department.
- Record policy names, test account, document ID/path, observed result, and
  timestamp for each pass/fail. Do not paste credentials or signed URLs into
  the report.
