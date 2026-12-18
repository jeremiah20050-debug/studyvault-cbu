
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const respond = (body: object, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
  return new Response(null, {
    status: 204,
    headers: corsHeaders,
  });
}

  if (req.method !== "POST") {
    return respond({ error: "Method not allowed." }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceKey) {
      throw new Error("Server configuration is incomplete.");
    }

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return respond({ error: "Please sign in." }, 401);
    }

    const token = authorization.replace("Bearer ", "");

    const supabase = createClient(supabaseUrl, serviceKey);

    // VERIFY ADMIN SESSION
    const { data: userData, error: userError } =
      await supabase.auth.getUser(token);

    if (userError || !userData.user) {
      return respond({ error: "Invalid session." }, 401);
    }

    // VERIFY ADMIN OR OWNER ROLE
    const { data: admin, error: adminError } = await supabase
  .from("admins")
  .select("id, role, is_active")
  .eq("id", userData.user.id)
  .maybeSingle();

    if (
  adminError ||
  !admin ||
  !["admin", "owner"].includes(admin.role) ||
  admin.is_active !== true
    ){
      return respond(
        { error: "Administrator or Owner access required." },
        403
      );
    }

    // READ REQUEST
    const { paymentId, action, adminReply } = await req.json();

    if (!paymentId || !["approve", "reject"].includes(action)) {
      return respond(
        { error: "Invalid payment review request." },
        400
      );
    }

    // FIND PAYMENT
    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .select("*")
      .eq("id", paymentId)
      .maybeSingle();

    if (paymentError || !payment) {
      return respond({ error: "Payment not found." }, 404);
    }

    if (payment.status !== "pending") {
      return respond(
        { error: "This payment has already been reviewed." },
        409
      );
    }

    // FIND STUDENT PROFILE
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("student_id", payment.student_id)
      .maybeSingle();

    if (profileError || !profile) {
      return respond(
        { error: "Student profile not found." },
        404
      );
    }

    // =====================================
    // APPROVE PAYMENT
    // =====================================

    if (action === "approve") {
      const { data: approvalResult, error: approvalError } =
        await supabase.rpc("admin_review_payment_approval", {
          p_payment_id: paymentId,
          p_admin_id: userData.user.id,
          p_admin_reply:
            adminReply || "Payment successfully verified.",
        });

      if (approvalError) {
        console.error("ATOMIC PAYMENT APPROVAL ERROR:", {
          message: approvalError.message,
          code: approvalError.code,
          details: approvalError.details,
          hint: approvalError.hint,
        });

        return respond(
          { error: approvalError.message },
          400
        );
      }

      if (!approvalResult?.success) {
        return respond(
          { error: "Payment approval could not be completed." },
          400
        );
      }

      const expiryDate = approvalResult.expiry_date;

      const expiryText = new Date(expiryDate).toLocaleDateString(
        "en-ZM",
        {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "Africa/Lusaka",
        }
      );

      // SEND SUBSCRIPTION NOTIFICATION
      const { error: notificationError } = await supabase
        .from("notifications")
        .insert({
          user_id: profile.id,
          category: "subscription",
          title: "Payment Approved",
          message:
            `Your payment of K${Number(payment.amount).toFixed(2)} has been verified successfully. ` +
            `Your ${payment.plan} subscription is now active. ` +
            `Your subscription expires on ${expiryText}. Enjoy your StudyVault CBU learning materials!`,
          type: "success",
        });

      if (notificationError) {
        console.error(
          "APPROVAL NOTIFICATION ERROR:",
          notificationError
        );
      }

      return respond({
        success: true,
        message: "Payment approved and subscription activated.",
        expiryDate,
      });
    }

    // =====================================
    // REJECT PAYMENT
    // =====================================

    const rejectionMessage =
      adminReply?.trim() ||
      "Your payment could not be verified. Please recheck your Transaction ID and submit the correct transaction ID from your payment. If you need assistance, contact StudyVault CBU support.";

    const { data: updatedPayment, error: rejectError } =
      await supabase
        .from("payments")
        .update({
          status: "rejected",
          reviewed_by: userData.user.id,
          reviewed_at: new Date().toISOString(),
          admin_reply: rejectionMessage,
          updated_at: new Date().toISOString(),
        })
        .eq("id", paymentId)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

    if (rejectError) {
      console.error("PAYMENT REJECTION ERROR:", rejectError);

      return respond(
        { error: rejectError.message },
        400
      );
    }

    if (!updatedPayment) {
      return respond(
        { error: "Payment has already been reviewed." },
        409
      );
    }

    // SEND SUBSCRIPTION REJECTION NOTIFICATION
    const { error: notificationError } = await supabase
      .from("notifications")
      .insert({
        user_id: profile.id,
        category: "subscription",
        title: "Payment Rejected",
        message: rejectionMessage,
        type: "error",
      });

    if (notificationError) {
      console.error(
        "REJECTION NOTIFICATION ERROR:",
        notificationError
      );
    }

    return respond({
      success: true,
      message: "Payment rejected successfully.",
    });

  } catch (error) {
    console.error("Payment review error:", error);

    return respond(
      { error: "Unable to review payment. Please try again." },
      500
    );
  }
});
