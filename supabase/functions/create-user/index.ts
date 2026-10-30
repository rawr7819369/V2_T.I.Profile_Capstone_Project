import { createClient } from "@supabase/supabase-js";

type CreateUserPayload = {
  email: string;
  password: string;
  role: "super-admin" | "admin" | "staff";
  fullName: string;
  position?: string;
  department?: string;
  employeeId?: string;
  phone?: string;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  console.log("create-user request received:", req.method);

  /*
   * ------------------------------------------------------------
   * CORS PREFLIGHT
   * ------------------------------------------------------------
   */
  if (req.method === "OPTIONS") {
    console.log("Handling CORS preflight request.");

    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  /*
   * ------------------------------------------------------------
   * METHOD CHECK
   * ------------------------------------------------------------
   */
  if (req.method !== "POST") {
    return jsonResponse(
      {
        error: "Method not allowed.",
      },
      405,
    );
  }

  try {
    /*
     * ----------------------------------------------------------
     * ENVIRONMENT VARIABLES
     * ----------------------------------------------------------
     */
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceRoleKey = Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY",
    );
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (
      !supabaseUrl ||
      !supabaseServiceRoleKey ||
      !supabaseAnonKey
    ) {
      console.error("Missing Supabase environment variables.");

      return jsonResponse(
        {
          error: "Server configuration error.",
        },
        500,
      );
    }

    /*
     * ----------------------------------------------------------
     * GET CALLER AUTHORIZATION HEADER
     * ----------------------------------------------------------
     */
    const authHeader = req.headers.get("authorization");

    if (!authHeader) {
      console.error("Missing authorization header.");

      return jsonResponse(
        {
          error:
            "Authorization header is missing. Please sign in.",
        },
        401,
      );
    }

    console.log("Authorization header received.");

    /*
     * ----------------------------------------------------------
     * CREATE CLIENT USING CALLER'S JWT
     *
     * This client is used only to identify the currently
     * authenticated caller.
     * ----------------------------------------------------------
     */
    const supabaseUser = createClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        global: {
          headers: {
            Authorization: authHeader,
          },
        },
      },
    );

    /*
     * ----------------------------------------------------------
     * VERIFY CALLER
     * ----------------------------------------------------------
     */
    const {
      data: callerData,
      error: callerError,
    } = await supabaseUser.auth.getUser();

    if (callerError) {
      console.error(
        "Authentication failed:",
        callerError.message,
      );

      return jsonResponse(
        {
          error:
            "Authentication failed. Please sign in again.",
        },
        401,
      );
    }

    if (!callerData.user) {
      console.error("No authenticated user was returned.");

      return jsonResponse(
        {
          error:
            "You must be signed in to create users.",
        },
        401,
      );
    }

    const caller = callerData.user;

    console.log(
      "Caller authenticated:",
      caller.email,
      caller.id,
    );

    /*
     * ----------------------------------------------------------
     * CREATE SERVICE-ROLE CLIENT
     *
     * This client performs privileged operations:
     * - read caller profile
     * - create auth user
     * - create profile
     * - rollback auth user if profile creation fails
     * ----------------------------------------------------------
     */
    const supabaseAdmin = createClient(
      supabaseUrl,
      supabaseServiceRoleKey,
    );

    /*
     * ----------------------------------------------------------
     * LOAD CALLER PROFILE
     * ----------------------------------------------------------
     */
    const {
      data: callerProfile,
      error: callerProfileError,
    } = await supabaseAdmin
      .from("profiles")
      .select("id, role, status")
      .eq("id", caller.id)
      .maybeSingle();

    if (callerProfileError) {
      console.error(
        "Caller profile lookup failed:",
        callerProfileError.message,
      );

      return jsonResponse(
        {
          error:
            "Unable to verify your application role.",
        },
        500,
      );
    }

    if (!callerProfile) {
      console.error(
        "Caller profile not found:",
        caller.id,
      );

      return jsonResponse(
        {
          error:
            "Your user profile does not exist.",
        },
        403,
      );
    }

    /*
     * ----------------------------------------------------------
     * CHECK CALLER STATUS
     * ----------------------------------------------------------
     */
    if (callerProfile.status !== "active") {
      console.error(
        "Caller account is not active:",
        callerProfile.status,
      );

      return jsonResponse(
        {
          error:
            "Your account is not active.",
        },
        403,
      );
    }

    /*
     * ----------------------------------------------------------
     * CHECK CALLER ROLE
     *
     * Super Admin can create users.
     * Department Admin can create staff.
     * Staff cannot create users.
     * ----------------------------------------------------------
     */
    if (
      callerProfile.role !== "super-admin" &&
      callerProfile.role !== "admin"
    ) {
      console.error(
        "Caller is not authorized:",
        callerProfile.role,
      );

      return jsonResponse(
        {
          error:
            "You are not authorized to create users.",
        },
        403,
      );
    }

    /*
     * ----------------------------------------------------------
     * READ REQUEST BODY
     * ----------------------------------------------------------
     */
    let payload: CreateUserPayload;

    try {
      payload = (await req.json()) as CreateUserPayload;
    } catch (error) {
      console.error(
        "Invalid JSON request body:",
        error,
      );

      return jsonResponse(
        {
          error: "Invalid request body.",
        },
        400,
      );
    }

    /*
     * ----------------------------------------------------------
     * NORMALIZE INPUT
     * ----------------------------------------------------------
     */
    const email = String(
      payload.email ?? "",
    )
      .trim()
      .toLowerCase();

    const password = String(
      payload.password ?? "",
    );

    const fullName = String(
      payload.fullName ?? "",
    ).trim();

    const position = String(
      payload.position ?? "",
    ).trim();

    const department = String(
      payload.department ?? "",
    ).trim();

    const employeeId = String(
      payload.employeeId ?? "",
    ).trim();

    const phone = String(
      payload.phone ?? "",
    ).trim();

    const role = payload.role;

    console.log(
      "Creating user:",
      {
        email,
        role,
        fullName,
      },
    );

    /*
     * ----------------------------------------------------------
     * VALIDATION
     * ----------------------------------------------------------
     */
    if (!email) {
      return jsonResponse(
        {
          error: "Email is required.",
        },
        400,
      );
    }

    if (!password) {
      return jsonResponse(
        {
          error: "Password is required.",
        },
        400,
      );
    }

    if (password.length < 6) {
      return jsonResponse(
        {
          error:
            "Password must be at least 6 characters.",
        },
        400,
      );
    }

    if (!fullName) {
      return jsonResponse(
        {
          error: "Full name is required.",
        },
        400,
      );
    }

    if (
      role !== "super-admin" &&
      role !== "admin" &&
      role !== "staff"
    ) {
      return jsonResponse(
        {
          error: "Invalid user role.",
        },
        400,
      );
    }

    /*
     * Department Admins can only create Staff accounts.
     */
    if (
      callerProfile.role === "admin" &&
      role !== "staff"
    ) {
      return jsonResponse(
        {
          error:
            "Admins can only create staff accounts.",
        },
        403,
      );
    }

    /*
     * ----------------------------------------------------------
     * CHECK WHETHER PROFILE EMAIL ALREADY EXISTS
     * ----------------------------------------------------------
     */
    const {
      data: existingProfile,
      error: existingProfileError,
    } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existingProfileError) {
      console.error(
        "Existing profile lookup failed:",
        existingProfileError.message,
      );

      return jsonResponse(
        {
          error:
            "Unable to check whether the email already exists.",
        },
        500,
      );
    }

    if (existingProfile) {
      return jsonResponse(
        {
          error: "auth/email-already-in-use",
        },
        409,
      );
    }

    /*
     * ----------------------------------------------------------
     * CREATE SUPABASE AUTH USER
     * ----------------------------------------------------------
     */
    const {
      data: authData,
      error: authError,
    } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role,
        },
      });

    if (authError || !authData.user) {
      console.error(
        "Auth user creation failed:",
        authError?.message,
      );

      const message =
        authError?.message ??
        "Failed to create authentication account.";

      if (
        message.toLowerCase().includes("already") ||
        message.toLowerCase().includes("registered") ||
        message.toLowerCase().includes("exists")
      ) {
        return jsonResponse(
          {
            error: "auth/email-already-in-use",
          },
          409,
        );
      }

      return jsonResponse(
        {
          error: message,
        },
        400,
      );
    }

    const userId = authData.user.id;
    const now = new Date().toISOString();

    console.log(
      "Auth user created successfully:",
      userId,
    );

    /*
     * ----------------------------------------------------------
     * CREATE PROFILE
     * ----------------------------------------------------------
     */
    const profileData = {
      id: userId,

      /*
       * Kept temporarily because your current profiles table
       * still contains the old Firebase-era firebase_uid field.
       *
       * We are using the Supabase Auth UUID here.
       */
      firebase_uid: userId,

      email,
      role,
      full_name: fullName,
      position,
      department,
      employee_id: employeeId,
      phone,
      status: "active",
      created_by: caller.id,
      created_at: now,
      updated_at: now,
    };

    const {
      data: profile,
      error: profileError,
    } = await supabaseAdmin
      .from("profiles")
      .insert(profileData)
      .select(
        `
        id,
        email,
        role,
        full_name,
        position,
        department,
        employee_id,
        phone,
        status,
        created_by,
        created_at,
        updated_at,
        last_login_at,
        avatar_url,
        office_location,
        gender,
        birthdate,
        institution
      `,
      )
      .single();

    /*
     * ----------------------------------------------------------
     * ROLLBACK AUTH USER IF PROFILE CREATION FAILED
     * ----------------------------------------------------------
     */
    if (profileError || !profile) {
      console.error(
        "Profile creation failed:",
        profileError?.message,
      );

      const {
        error: rollbackError,
      } =
        await supabaseAdmin.auth.admin.deleteUser(
          userId,
        );

      if (rollbackError) {
        console.error(
          "Auth rollback failed:",
          rollbackError.message,
        );
      } else {
        console.log(
          "Auth user rollback completed:",
          userId,
        );
      }

      return jsonResponse(
        {
          error:
            profileError?.message ??
            "Failed to create user profile.",
        },
        500,
      );
    }

    console.log(
      "Profile created successfully:",
      profile.id,
    );

    /*
     * ----------------------------------------------------------
     * SUCCESS
     * ----------------------------------------------------------
     */
    return jsonResponse({
      success: true,

      user: {
        id: userId,
        email,
      },

      profile,
    });
  } catch (error) {
    console.error(
      "create-user function error:",
      error,
    );

    return jsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unexpected server error.",
      },
      500,
    );
  }
});