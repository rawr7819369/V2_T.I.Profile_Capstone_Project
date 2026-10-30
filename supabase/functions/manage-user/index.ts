import { createClient } from '@supabase/supabase-js'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods':
    'POST, OPTIONS',
}

interface UpdateUserPayload {
  action: 'update' | 'delete'

  userId: string

  name?: string
  email?: string
  role?: 'admin' | 'staff'
  department?: string
  status?: 'active' | 'locked' | 'deactivated'
  employeeId?: string
  phone?: string
  position?: string
}

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
) {
  return new Response(
    JSON.stringify(body),
    {
      status,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
      },
    },
  )
}

async function writeAuditLog(
  supabaseAdmin: ReturnType<typeof createClient>,
  action: string,
  target: string,
  category: string,
) {
  const { error } = await supabaseAdmin
    .from('audit_logs')
    .insert({
      action,
      actor: 'Super Admin',
      target,
      category,
    })

  if (error) {
    /*
     * Audit failure must NOT make the actual
     * user-management operation fail.
     */
    console.error(
      'Audit log insert failed:',
      error,
    )
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    })
  }

  if (req.method !== 'POST') {
    return jsonResponse(
      {
        error: 'Method not allowed.',
      },
      405,
    )
  }

  try {
    const supabaseUrl =
      Deno.env.get('SUPABASE_URL')

    const serviceRoleKey =
      Deno.env.get(
        'SUPABASE_SERVICE_ROLE_KEY',
      )

    const anonKey =
      Deno.env.get(
        'SUPABASE_ANON_KEY',
      )

    if (
      !supabaseUrl ||
      !serviceRoleKey ||
      !anonKey
    ) {
      return jsonResponse(
        {
          error:
            'Supabase environment variables are not configured.',
        },
        500,
      )
    }

    const authorization =
      req.headers.get(
        'Authorization',
      )

    if (!authorization) {
      return jsonResponse(
        {
          error:
            'Authorization header is missing.',
        },
        401,
      )
    }

    /*
     * Client using the caller's JWT.
     */
    const supabaseUserClient =
      createClient(
        supabaseUrl,
        anonKey,
        {
          global: {
            headers: {
              Authorization:
                authorization,
            },
          },
        },
      )

    const {
      data: {
        user: caller,
      },
      error: callerError,
    } =
      await supabaseUserClient.auth.getUser()

    if (
      callerError ||
      !caller
    ) {
      return jsonResponse(
        {
          error:
            'Authentication failed. Please sign in again.',
        },
        401,
      )
    }

    /*
     * Service-role client.
     *
     * This key NEVER reaches the browser.
     */
    const supabaseAdmin =
      createClient(
        supabaseUrl,
        serviceRoleKey,
        {
          auth: {
            autoRefreshToken:
              false,
            persistSession:
              false,
          },
        },
      )

    /*
     * Verify that the caller is an active
     * Super Admin.
     */
    const {
      data: callerProfile,
      error:
        callerProfileError,
    } =
      await supabaseAdmin
        .from('profiles')
        .select(
          'id, role, status',
        )
        .eq(
          'id',
          caller.id,
        )
        .maybeSingle()

    if (
      callerProfileError
    ) {
      console.error(
        'Caller profile lookup failed:',
        callerProfileError,
      )

      return jsonResponse(
        {
          error:
            'Unable to verify administrator permissions.',
        },
        500,
      )
    }

    if (
      !callerProfile ||
      callerProfile.role !==
        'super-admin' ||
      callerProfile.status !==
        'active'
    ) {
      return jsonResponse(
        {
          error:
            'You are not authorized to manage users.',
        },
        403,
      )
    }

    const body =
      (await req.json()) as UpdateUserPayload

    if (
      !body.userId ||
      typeof body.userId !==
        'string'
    ) {
      return jsonResponse(
        {
          error:
            'User ID is required.',
        },
        400,
      )
    }

    if (
      body.userId ===
      caller.id
    ) {
      return jsonResponse(
        {
          error:
            'The Super Admin account cannot be modified or deleted from this screen.',
        },
        400,
      )
    }

    /*
     * Get the target profile first.
     *
     * We need this information for audit logs
     * and also to make sure the target exists.
     */
    const {
      data: targetProfile,
      error:
        targetProfileError,
    } =
      await supabaseAdmin
        .from('profiles')
        .select(
          `
            id,
            email,
            full_name,
            role,
            department,
            status
          `,
        )
        .eq(
          'id',
          body.userId,
        )
        .maybeSingle()

    if (
      targetProfileError
    ) {
      console.error(
        'Target profile lookup failed:',
        targetProfileError,
      )

      return jsonResponse(
        {
          error:
            'Unable to find the selected user.',
        },
        404,
      )
    }

    if (!targetProfile) {
      return jsonResponse(
        {
          error:
            'The selected user could not be found.',
        },
        404,
      )
    }

    const targetName =
      targetProfile.full_name ||
      targetProfile.email ||
      body.userId

    const targetEmail =
      targetProfile.email ||
      ''

    /*
     * ============================================================
     * DELETE USER
     * ============================================================
     *
     * Complete cleanup:
     *
     * 1. Find documents uploaded by the user.
     * 2. Delete their Storage files.
     * 3. Delete their document database records.
     * 4. Delete department assignments created by the user.
     * 5. Delete the profile.
     * 6. Delete the Supabase Auth account.
     *
     * The Auth account is deleted last so that we still have
     * the user's profile and related information available
     * during cleanup.
     */
    if (
      body.action ===
      'delete'
    ) {
      /*
       * ------------------------------------------------------------
       * 1. Find all documents belonging to this user.
       * ------------------------------------------------------------
       *
       * uploaded_by_uid stores the Supabase/Auth UUID as text.
       */
      const {
        data: userDocuments,
        error:
          documentsLookupError,
      } =
        await supabaseAdmin
          .from('documents')
          .select(
            `
              id,
              storage_path,
              staff_file_url,
              admin_file_url,
              uploaded_by,
              uploaded_by_uid
            `,
          )
          .eq(
            'uploaded_by_uid',
            body.userId,
          )

      if (
        documentsLookupError
      ) {
        console.error(
          'User documents lookup failed:',
          documentsLookupError,
        )

        return jsonResponse(
          {
            error:
              'Unable to find the documents belonging to this user.',
          },
          500,
        )
      }

      const documents =
        userDocuments || []

      console.log(
        `[delete] Found ${documents.length} document(s) belonging to ${body.userId}.`,
      )

      /*
       * ------------------------------------------------------------
       * 2. Delete Storage files.
       * ------------------------------------------------------------
       *
       * The documents table stores storage_path.
       *
       * We also check staff_file_url/admin_file_url for paths
       * because older records may have used those fields.
       */
      const storagePaths =
        new Set<string>()

      for (
        const document
        of documents
      ) {
        if (
          document.storage_path &&
          typeof document.storage_path ===
            'string'
        ) {
          storagePaths.add(
            document.storage_path,
          )
        }

        /*
         * Some older document records may have the storage
         * location inside staff_file_url/admin_file_url.
         *
         * Only use these as fallback paths when they actually
         * look like a Storage path.
         */
        const possibleUrls = [
          document.staff_file_url,
          document.admin_file_url,
        ]

        for (
          const possibleUrl
          of possibleUrls
        ) {
          if (
            !possibleUrl ||
            typeof possibleUrl !==
              'string'
          ) {
            continue
          }

          /*
           * If the value is already a relative Storage path,
           * use it directly.
           */
          if (
            !possibleUrl.startsWith(
              'http://',
            ) &&
            !possibleUrl.startsWith(
              'https://',
            )
          ) {
            storagePaths.add(
              possibleUrl,
            )
            continue
          }

          /*
           * Try to extract a path from a Supabase Storage URL.
           *
           * Expected forms include:
           * /storage/v1/object/public/documents/<path>
           * /storage/v1/object/sign/documents/<path>
           * /storage/v1/object/authenticated/documents/<path>
           */
          try {
            const url =
              new URL(
                possibleUrl,
              )

            const marker =
              '/documents/'

            const markerIndex =
              url.pathname.indexOf(
                marker,
              )

            if (
              markerIndex !==
              -1
            ) {
              const extractedPath =
                decodeURIComponent(
                  url.pathname.substring(
                    markerIndex +
                      marker.length,
                  ),
                )

              if (
                extractedPath
              ) {
                storagePaths.add(
                  extractedPath,
                )
              }
            }
          } catch {
            /*
             * Ignore malformed URLs.
             *
             * The primary storage_path field is still used.
             */
          }
        }
      }

      /*
       * Delete Storage objects in batches.
       *
       * Supabase Storage remove() accepts an array of paths.
       */
      const storagePathArray =
        Array.from(
          storagePaths,
        )

      if (
        storagePathArray.length >
        0
      ) {
        console.log(
          `[delete] Deleting ${storagePathArray.length} Storage file(s).`,
        )

        const storageBatchSize =
          100

        for (
          let index = 0;
          index <
          storagePathArray.length;
          index +=
            storageBatchSize
        ) {
          const batch =
            storagePathArray.slice(
              index,
              index +
                storageBatchSize,
            )

          const {
            error:
              storageDeleteError,
          } =
            await supabaseAdmin.storage
              .from('documents')
              .remove(
                batch,
              )

          if (
            storageDeleteError
          ) {
            console.error(
              'Storage deletion failed:',
              storageDeleteError,
            )

            return jsonResponse(
              {
                error:
                  `Unable to delete the user's Storage files: ${storageDeleteError.message}`,
              },
              500,
            )
          }
        }
      }

      /*
       * ------------------------------------------------------------
       * 3. Delete document database records.
       * ------------------------------------------------------------
       */
      if (
        documents.length >
        0
      ) {
        const {
          error:
            documentsDeleteError,
        } =
          await supabaseAdmin
            .from('documents')
            .delete()
            .eq(
              'uploaded_by_uid',
              body.userId,
            )

        if (
          documentsDeleteError
        ) {
          console.error(
            'Document database deletion failed:',
            documentsDeleteError,
          )

          return jsonResponse(
            {
              error:
                `Unable to delete the user's document records: ${documentsDeleteError.message}`,
            },
            500,
          )
        }

        console.log(
          `[delete] Deleted ${documents.length} document database record(s).`,
        )
      }

      /*
       * ------------------------------------------------------------
       * 4. Delete Department Access records created by this user.
       * ------------------------------------------------------------
       */
      const {
        error:
          departmentAssignmentsDeleteError,
      } =
        await supabaseAdmin
          .from(
            'department_assignments',
          )
          .delete()
          .eq(
            'created_by',
            body.userId,
          )

      if (
        departmentAssignmentsDeleteError
      ) {
        console.error(
          'Department assignment deletion failed:',
          departmentAssignmentsDeleteError,
        )

        return jsonResponse(
          {
            error:
              `Unable to delete the user's department access records: ${departmentAssignmentsDeleteError.message}`,
          },
          500,
        )
      }

      /*
       * ------------------------------------------------------------
       * 5. Explicitly delete the profile.
       * ------------------------------------------------------------
       *
       * We do this explicitly instead of relying only on
       * ON DELETE CASCADE. This makes the cleanup deterministic.
       */
      const {
        error:
          profileDeleteError,
      } =
        await supabaseAdmin
          .from('profiles')
          .delete()
          .eq(
            'id',
            body.userId,
          )

      if (
        profileDeleteError
      ) {
        console.error(
          'Profile deletion failed:',
          profileDeleteError,
        )

        return jsonResponse(
          {
            error:
              `Unable to delete the user's profile: ${profileDeleteError.message}`,
          },
          500,
        )
      }

      console.log(
        `[delete] Profile deleted: ${body.userId}`,
      )

      /*
       * ------------------------------------------------------------
       * 6. Delete the Supabase Auth account.
       * ------------------------------------------------------------
       */
      const {
        error:
          deleteAuthError,
      } =
        await supabaseAdmin.auth.admin.deleteUser(
          body.userId,
        )

      if (
        deleteAuthError
      ) {
        console.error(
          'Auth user deletion failed:',
          deleteAuthError,
        )

        /*
         * At this point the profile/data cleanup has already
         * happened. Report the Auth failure clearly.
         */
        return jsonResponse(
          {
            error:
              `User data was cleaned up, but the authentication account could not be deleted: ${deleteAuthError.message}`,
          },
          500,
        )
      }

      console.log(
        `[delete] Auth account deleted: ${body.userId}`,
      )

      /*
       * ------------------------------------------------------------
       * 7. Audit the completed deletion.
       * ------------------------------------------------------------
       *
       * This is intentionally after the cleanup.
       */
      await writeAuditLog(
        supabaseAdmin,
        'Account Deletion',
        `${targetName} (${targetEmail})`,
        'Account Deletion',
      )

      return jsonResponse({
        success: true,
        action: 'delete',
        userId:
          body.userId,
        deletedDocuments:
          documents.length,
        deletedStorageFiles:
          storagePathArray.length,
      })
    }

    /*
     * ============================================================
     * UPDATE USER
     * ============================================================
     */
    if (
      body.action ===
      'update'
    ) {
      const {
        data:
          existingAuthUser,
        error:
          existingAuthUserError,
      } =
        await supabaseAdmin.auth.admin.getUserById(
          body.userId,
        )

      if (
        existingAuthUserError ||
        !existingAuthUser.user
      ) {
        return jsonResponse(
          {
            error:
              'The authentication account could not be found.',
          },
          404,
        )
      }

      const updateAuthData:
        Record<string, unknown> =
        {}

      /*
       * Only update Auth email when
       * an email was actually supplied.
       */
      if (
        body.email !==
          undefined &&
        body.email
          .trim()
          .toLowerCase() !==
          existingAuthUser
            .user
            .email
            ?.trim()
            .toLowerCase()
      ) {
        updateAuthData.email =
          body.email
            .trim()
            .toLowerCase()

        /*
         * Keep the email change immediate
         * for this administrator-managed account.
         */
        updateAuthData.email_confirm =
          true
      }

      if (
        body.name !==
        undefined
      ) {
        updateAuthData.user_metadata =
          {
            ...(existingAuthUser
              .user
              .user_metadata ||
              {}),
            full_name:
              body.name,
          }
      }

      if (
        Object.keys(
          updateAuthData,
        ).length > 0
      ) {
        const {
          error:
            updateAuthError,
        } =
          await supabaseAdmin.auth.admin.updateUserById(
            body.userId,
            updateAuthData,
          )

        if (
          updateAuthError
        ) {
          console.error(
            'Auth user update failed:',
            updateAuthError,
          )

          return jsonResponse(
            {
              error:
                updateAuthError.message,
            },
            400,
          )
        }
      }

      /*
       * Build the profiles update.
       */
      const profileUpdate:
        Record<string, unknown> =
        {}

      if (
        body.name !==
        undefined
      ) {
        profileUpdate.full_name =
          body.name.trim()
      }

      if (
        body.email !==
        undefined
      ) {
        profileUpdate.email =
          body.email
            .trim()
            .toLowerCase()
      }

      if (
        body.role !==
        undefined
      ) {
        profileUpdate.role =
          body.role
      }

      if (
        body.department !==
        undefined
      ) {
        profileUpdate.department =
          body.department
      }

      if (
        body.status !==
        undefined
      ) {
        profileUpdate.status =
          body.status
      }

      if (
        body.employeeId !==
        undefined
      ) {
        profileUpdate.employee_id =
          body.employeeId
      }

      if (
        body.phone !==
        undefined
      ) {
        profileUpdate.phone =
          body.phone
      }

      if (
        body.position !==
        undefined
      ) {
        profileUpdate.position =
          body.position
      }

      profileUpdate.updated_at =
        new Date().toISOString()

      const {
        data:
          updatedProfile,
        error:
          profileError,
      } =
        await supabaseAdmin
          .from('profiles')
          .update(
            profileUpdate,
          )
          .eq(
            'id',
            body.userId,
          )
          .select(
            `
              id,
              email,
              role,
              full_name,
              department,
              status,
              employee_id,
              phone,
              position,
              created_at,
              created_by,
              updated_at
            `,
          )
          .single()

      if (
        profileError
      ) {
        console.error(
          'Profile update failed:',
          profileError,
        )

        return jsonResponse(
          {
            error:
              profileError.message,
          },
          400,
        )
      }

      /*
       * Determine the audit action.
       */
      let auditAction =
        'User Updated'

      let auditCategory =
        'User Management'

      if (
        body.status ===
        'deactivated'
      ) {
        auditAction =
          'Account Deactivation'

        auditCategory =
          'Account Deactivation'
      } else if (
        body.status ===
        'active'
      ) {
        auditAction =
          'Account Activation'

        auditCategory =
          'Account Activation'
      } else if (
        body.role !==
          undefined &&
        body.role !==
          targetProfile.role
      ) {
        auditAction =
          'Role Change'

        auditCategory =
          'Role Change'
      }

      await writeAuditLog(
        supabaseAdmin,
        auditAction,
        `${targetName} (${targetEmail})`,
        auditCategory,
      )

      return jsonResponse({
        success: true,
        action: 'update',
        profile:
          updatedProfile,
      })
    }

    return jsonResponse(
      {
        error:
          'Invalid action.',
      },
      400,
    )
  } catch (error) {
    console.error(
      'manage-user error:',
      error,
    )

    return jsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Unexpected server error.',
      },
      500,
    )
  }
})