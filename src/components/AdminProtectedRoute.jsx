import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../supabaseClient";

const AdminProtectedRoute = ({
  children,
  requiredPermission = "dashboard",
}) => {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let isMounted = true;

    const verifyAccess = async () => {
      try {
        // Check Supabase authentication session.
        const {
          data: sessionData,
          error: sessionError,
        } = await supabase.auth.getSession();

        if (
          sessionError ||
          !sessionData.session
        ) {
          if (isMounted) setStatus("unauthenticated");
          return;
        }

        // Verify current administrator permissions
        // directly through the Supabase Edge Function.
        const {
          data,
          error,
        } = await supabase.functions.invoke(
          "admin-check-permission",
          {
            body: {
              requiredPermission,
            },
          }
        );

        if (error) {
          console.error(
            "Permission verification failed:",
            error
          );

          if (isMounted) setStatus("error");
          return;
        }

        if (!data || !data.success || !data.admin) {
          if (isMounted) setStatus("unauthenticated");
          return;
        }

        // Refresh administrator information in sessionStorage.
        const savedAdmin = sessionStorage.getItem(
          "studyvaultAdmin"
        );

        let previousAdmin = {};

        try {
          previousAdmin = savedAdmin
            ? JSON.parse(savedAdmin)
            : {};
        } catch {
          previousAdmin = {};
        }

        const updatedAdmin = {
          ...previousAdmin,
          ...data.admin,
          roles: data.admin.roles || [],
          permissions: data.permissions || [],
        };

        sessionStorage.setItem(
          "studyvaultAdmin",
          JSON.stringify(updatedAdmin)
        );

        // Check whether access is allowed.
        if (!data.allowed) {
          if (isMounted) setStatus("denied");
          return;
        }

        if (isMounted) setStatus("allowed");

      } catch (error) {
        console.error(
          "Administrator access error:",
          error
        );

        if (isMounted) setStatus("error");
      }
    };

    verifyAccess();

    return () => {
      isMounted = false;
    };
  }, [requiredPermission]);

  // Loading screen.
  if (status === "checking") {
    return <p>Verifying administrator permissions...</p>;
  }

  // Authentication has failed.
  if (status === "unauthenticated") {
    return (
      <Navigate
        to="/admin-login"
        replace
      />
    );
  }

  // Authenticated, but not authorized for this page.
  if (status === "denied") {
    return (
      <Navigate
        to="/admin-dashboard"
        replace
      />
    );
  }

  // Verification failed. Do not grant access.
  if (status === "error") {
    return (
      <div style={{ padding: "30px", textAlign: "center" }}>
        <h3>Unable to verify access</h3>
        <p>Please refresh the page or log in again.</p>
      </div>
    );
  }

  return children;
};

export default AdminProtectedRoute;