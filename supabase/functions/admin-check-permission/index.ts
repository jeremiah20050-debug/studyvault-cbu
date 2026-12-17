const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

const jsonResponse = (body: object, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });

const permissions: Record<string, string[]> = {
  dashboard: [],
  profile: [],
  upload_materials: ["Content Manager", "Academic Manager"],
  manage_materials: ["Content Manager", "Academic Manager"],
  students: ["Support", "Academic Manager"],
  payments: ["Finance Manager"],
  announcements: ["Moderator"],
  settings: [],
  administrators: ["Owner"],
  manage_schools: ["Academic Manager"],
  manage_programmes: ["Academic Manager"],
  manage_courses: ["Academic Manager"],
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return jsonResponse(
      { success: false, message: "Method not allowed" },
      405
    );
  }

  try {
    const { createClient } = await import(
      "npm:@supabase/supabase-js@2"
    );

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const supabaseServiceKey = Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY"
    );

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      throw new Error("Missing Supabase environment variables");
    }

    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      return jsonResponse(
        { success: false, message: "Missing authorization header" },
        401
      );
    }

    const supabaseAuth = createClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        global: {
          headers: {
            Authorization: authHeader,
          },
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await supabaseAuth.auth.getUser();

    if (authError || !user) {
      return jsonResponse(
        { success: false, message: "Invalid or expired session" },
        401
      );
    }

    const supabaseAdmin = createClient(
      supabaseUrl,
      supabaseServiceKey
    );

    const { requiredPermission } = await req.json();

    const { data: admin, error: adminError } =
      await supabaseAdmin
        .from("admins")
        .select("*")
        .eq("id", user.id)
        .eq("is_active", true)
        .maybeSingle();

    if (adminError || !admin) {
      return jsonResponse(
        {
          success: false,
          message: "Administrator account not found or inactive",
        },
        403
      );
    }

    const { data: assignments, error: assignmentError } =
      await supabaseAdmin
        .from("admin_role_assignments")
        .select("admin_roles(name)")
        .eq("admin_id", admin.id);

    if (assignmentError) {
      throw assignmentError;
    }

    const roles = (assignments || [])
      .map((item: any) => item.admin_roles?.name)
      .filter(Boolean);

    if (
      admin.role &&
      !roles.some(
        (role: string) =>
          role.toLowerCase() === admin.role.toLowerCase()
      )
    ) {
      roles.push(admin.role);
    }

    const normalizedRoles = roles.map((role: string) =>
      role.toLowerCase()
    );

    const requiredRoles = permissions[requiredPermission];

    if (!requiredRoles) {
      return jsonResponse(
        { success: false, message: "Unknown permission" },
        400
      );
    }

    const isOwner = normalizedRoles.includes("owner");
    const isAdmin = normalizedRoles.includes("admin");

    let allowed = false;

    if (
      requiredPermission === "dashboard" ||
      requiredPermission === "profile"
    ) {
      allowed = true;
    } else if (isOwner) {
      allowed = true;
    } else if (
      requiredPermission !== "administrators" &&
      isAdmin
    ) {
      allowed = true;
    } else {
      allowed = requiredRoles.some((role) =>
        normalizedRoles.includes(role.toLowerCase())
      );
    }

    const availablePermissions = Object.keys(permissions).filter(
      (permission) => {
        if (isOwner) return true;

        if (
          permission === "dashboard" ||
          permission === "profile"
        ) {
          return true;
        }

        if (
          isAdmin &&
          permission !== "administrators"
        ) {
          return true;
        }

        return permissions[permission].some((role) =>
          normalizedRoles.includes(role.toLowerCase())
        );
      }
    );

    return jsonResponse({
      success: true,
      allowed,
      admin: {
        ...admin,
        roles,
      },
      permissions: availablePermissions,
    });
  } catch (error) {
    console.error("Admin permission error:", error);

    return jsonResponse(
      {
        success: false,
        message: "Internal server error",
      },
      500
    );
  }
});