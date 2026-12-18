import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();

  // =====================================
  // DASHBOARD STATES
  // =====================================

  const [stats, setStats] = useState({
    totalStudents: 0,
    activeSubscriptions: 0,
    totalMaterials: 0,
    totalPendingPayments: 0,
    totalApprovedPayments: 0,
  });

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // =====================================
  // ADMIN PROFILE STATES
  // =====================================

  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    role: "",
    profile_photo: "",
    is_active: true,
  });

  const [admin, setAdmin] = useState(() => {
    try {
      return JSON.parse(
        sessionStorage.getItem("studyvaultAdmin") || "{}"
      );
    } catch {
      return {};
    }
  });

  // =====================================
  // AUTOMATIC ROLE REFRESH
  // =====================================

  useEffect(() => {
    const refreshAdminRoles = async () => {
      try {
        const { data, error } = await supabase.functions.invoke(
          "admin-check-permission",
          {
            body: {
              requiredPermission: "dashboard",
            },
          }
        );

        if (error) throw error;

        if (data?.success && data?.admin) {
          const updatedAdmin = {
            ...admin,
            ...data.admin,
            roles: data.admin.roles || [],
            permissions: data.permissions || [],
          };

          setAdmin(updatedAdmin);

          sessionStorage.setItem(
            "studyvaultAdmin",
            JSON.stringify(updatedAdmin)
          );
        }
      } catch (error) {
        console.error("Automatic role refresh failed:", error);
      }
    };

    refreshAdminRoles();

    const interval = setInterval(refreshAdminRoles, 30000);

    window.addEventListener("focus", refreshAdminRoles);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshAdminRoles);
    };
  }, []);

  // =====================================
  // ADMINISTRATOR ASSIGNED ROLES
  // =====================================

  const assignedRoles =
    admin.role === "owner"
      ? ["Owner"]
      : Array.isArray(admin.roles)
        ? admin.roles
        : [];

  const displayedRoles =
    assignedRoles.length > 0
      ? assignedRoles
      : admin.role === "owner"
        ? ["Owner"]
        : ["No roles assigned"];

  const roleLabel = displayedRoles.join(", ");

  // =====================================
  // ROLE-BASED MENU PERMISSIONS
  // =====================================

  const isOwner = admin.role === "owner";

  // Only an explicitly assigned Admin role
  // grants general administrator access.
  const hasAdminRole = assignedRoles.includes("Admin");

  const canAccess = (section) => {
    if (isOwner) return true;

    if (hasAdminRole) {
      return section !== "Administrators";
    }

    const permissions = {
      "Upload Materials": [
        "Content Manager",
        "Academic Manager",
      ],

      "Manage Materials": [
        "Content Manager",
        "Academic Manager",
      ],

      Students: [
        "Support",
        "Academic Manager",
      ],

      Payments: [
        "Finance Manager",
      ],

      Announcements: [
        "Moderator",
      ],

      "Academic Structure": [
        "Academic Structure",
        "Academic Manager",
      ],

      Settings: [],
    };

    return (permissions[section] || []).some((role) =>
      assignedRoles.includes(role)
    );
  };

  // =====================================
  // LOAD DASHBOARD STATISTICS
  // =====================================

  useEffect(() => {
    const loadDashboardStats = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const { data, error } = await supabase.functions.invoke(
          "admin-dashboard-stats"
        );

        if (error) throw error;
        if (data?.error) throw new Error(data.error);

        console.log("DASHBOARD STATISTICS FROM SUPABASE:", data);

        setStats(data);
      } catch (error) {
        console.error("Dashboard statistics error:", error);

        if (error.context) {
          try {
            const responseBody = await error.context.clone().json();

            console.error("EDGE FUNCTION RESPONSE:", responseBody);

            setErrorMessage(
              responseBody.failedAt ||
              responseBody.error ||
              error.message
            );
          } catch (responseError) {
            console.error(
              "Could not read function response:",
              responseError
            );

            setErrorMessage(error.message);
          }
        } else {
          setErrorMessage(
            error.message || "Unable to load dashboard statistics."
          );
        }
      } finally {
        setLoading(false);
      }
    };

    loadDashboardStats();
  }, []);

  // =====================================
  // LOAD ADMIN PROFILE
  // =====================================

  useEffect(() => {
    const loadAdminProfile = async () => {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData?.user) {
        console.error("Admin session error:", userError);
        return;
      }

      const { data, error } = await supabase
        .from("admins")
        .select(
          "id, full_name, email, phone_number, role, profile_photo, is_active"
        )
        .eq("id", userData.user.id)
        .single();

      if (error) {
        console.error("Admin profile error:", error);
        return;
      }

      setProfile(data);
    };

    loadAdminProfile();
  }, []);

  // =====================================
  // LOGOUT
  // =====================================

  const handleLogout = async () => {
    await supabase.auth.signOut();

    sessionStorage.removeItem("studyvaultAdmin");

    navigate("/admin-login");
  };

  // =====================================
  // SAVE ADMIN PROFILE
  // =====================================

  const saveAdminProfile = async (e) => {
    e.preventDefault();

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData?.user) {
        throw new Error("Admin session not found. Please log in again.");
      }

      const { error } = await supabase
        .from("admins")
        .update({
          full_name: profile.full_name.trim(),
          phone_number: profile.phone_number,
        })
        .eq("id", userData.user.id);

      if (error) throw error;

      const updatedAdmin = {
        ...admin,
        full_name: profile.full_name.trim(),
      };

      sessionStorage.setItem(
        "studyvaultAdmin",
        JSON.stringify(updatedAdmin)
      );

      setProfile((prev) => ({
        ...prev,
        full_name: profile.full_name.trim(),
      }));

      alert("Admin profile updated successfully!");
    } catch (error) {
      console.error("Profile update error:", error);

      alert("Could not update profile: " + error.message);
    }
  };

  // =====================================
  // UPLOAD ADMIN PROFILE PHOTO
  // =====================================

  const uploadAdminPhoto = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Image must not exceed 2MB.");
      e.target.value = "";
      return;
    }

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData?.user) {
        throw new Error("Admin session not found. Please log in again.");
      }

      const filePath =
        `${userData.user.id}/${Date.now()}-${file.name.replace(
          /[^a-zA-Z0-9._-]/g,
          "_"
        )}`;

      const { error: uploadError } = await supabase.storage
        .from("admin-profiles")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: imageData } = supabase.storage
        .from("admin-profiles")
        .getPublicUrl(filePath);

      const photoUrl = imageData.publicUrl;

      const { error: updateError } = await supabase
        .from("admins")
        .update({
          profile_photo: photoUrl,
        })
        .eq("id", userData.user.id);

      if (updateError) throw updateError;

      setProfile((prev) => ({
        ...prev,
        profile_photo: photoUrl,
      }));

      alert("Profile picture updated successfully!");

      e.target.value = "";
    } catch (error) {
      console.error("Profile photo upload error:", error);

      alert("Photo upload failed: " + error.message);
    }
  };

  // =====================================
  // DASHBOARD UI
  // =====================================

  return (
    <div className="admin-dashboard">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">

        <div className="dashboard-logo">
          <img
            src="/studyvault-logo.png"
            alt="StudyVault Logo"
          />

          <h2>STUDYVAULT</h2>
        </div>

        <p className="sidebar-heading">MAIN MENU</p>

        <nav className="admin-menu">

          <button
            className="active"
            onClick={() => navigate("/admin-dashboard")}
          >
            Dashboard
          </button>

          {canAccess("Upload Materials") && (
            <button onClick={() => navigate("/admin-upload-materials")}>
              Upload Materials
            </button>
          )}

          {canAccess("Manage Materials") && (
            <button onClick={() => navigate("/admin-manage-materials")}>
              Manage Materials
            </button>
          )}

          {canAccess("Students") && (
            <button onClick={() => navigate("/admin-students")}>
              Students
            </button>
          )}

          {canAccess("Payments") && (
            <button onClick={() => navigate("/admin-payments")}>
              Payments
            </button>
          )}

          {canAccess("Announcements") && (
            <button onClick={() => navigate("/admin-announcements")}>
              Announcements
            </button>
          )}

          {/* ACADEMIC STRUCTURE */}

          {canAccess("Academic Structure") && (
            <button
              onClick={() => navigate("/admin-academic-structure")}
            >
              Academic Structure
            </button>
          )}

          {/* ADMINISTRATORS */}

          {isOwner && (
            <button
              onClick={() => navigate("/admin-administrators")}
            >
              Administrators
            </button>
          )}

          {canAccess("Settings") && (
            <button onClick={() => navigate("/admin-settings")}>
              Settings
            </button>
          )}

        </nav>

        <button
          className="admin-logout"
          onClick={handleLogout}
        >
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}

      <main className="admin-main">

        {/* TOP BAR */}

        <header className="admin-topbar">

          <div>
            <h1>Admin Dashboard</h1>

            <p>
              Welcome to StudyVault-CBU administration.
            </p>
          </div>

          {/* ADMIN PROFILE */}

          <button
            className="admin-profile"
            onClick={() => navigate("/admin-profile")}
            type="button"
          >
            <div className="admin-avatar">
              {profile.profile_photo ? (
                <img
                  src={profile.profile_photo}
                  alt="Admin"
                />
              ) : (
                profile.full_name?.charAt(0)?.toUpperCase() || "A"
              )}
            </div>

            <div>
              <strong>
                {profile.full_name || admin.full_name || "Administrator"}
              </strong>

              <span>{roleLabel}</span>
            </div>
          </button>

        </header>

        {/* ERROR MESSAGE */}

        {errorMessage && (
          <div className="admin-message">
            {errorMessage}
          </div>
        )}

        {/* ADMINISTRATOR ROLE AND RESPONSIBILITIES */}

        <section
          className="dashboard-welcome"
          style={{
            marginBottom: "25px",
            padding: "24px",
          }}
        >

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "15px",
            }}
          >

            <div>
              <span
                style={{
                  fontSize: "13px",
                  color: "#64748b",
                  fontWeight: "600",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                }}
              >
                Administrator Account
              </span>

              <h2 style={{ marginTop: "8px" }}>
                {profile.full_name || admin.full_name || "Administrator"}
              </h2>

              <p style={{ marginTop: "5px" }}>
                Your assigned role and responsibilities within StudyVault-CBU.
              </p>
            </div>

            <span
              style={{
                padding: "8px 16px",
                borderRadius: "20px",
                backgroundColor: profile.is_active === false
                  ? "#fee2e2"
                  : "#dcfce7",
                color: profile.is_active === false
                  ? "#b91c1c"
                  : "#15803d",
                fontWeight: "600",
                fontSize: "13px",
              }}
            >
              {profile.is_active === false ? "Inactive" : "Active Account"}
            </span>

          </div>

          <div
            style={{
              marginTop: "22px",
              paddingTop: "18px",
              borderTop: "1px solid #e2e8f0",
            }}
          >

            <h3 style={{ marginBottom: "13px" }}>
              Your Assigned Role(s)
            </h3>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >

              {displayedRoles.map((role, index) => (
                <span
                  key={`${role}-${index}`}
                  style={{
                    display: "inline-block",
                    padding: "10px 17px",
                    borderRadius: "8px",
                    backgroundColor: role === "Owner"
                      ? "#172d55"
                      : "#e8f5ed",
                    color: role === "Owner"
                      ? "#ffffff"
                      : "#18794e",
                    fontWeight: "600",
                    fontSize: "14px",
                  }}
                >
                  {role}
                </span>
              ))}

            </div>

          </div>

          <div
            style={{
              marginTop: "18px",
              fontSize: "13px",
              color: "#64748b",
            }}
          >
            <strong>Email:</strong>{" "}
            {profile.email || admin.email || "Not available"}
          </div>

        </section>

        {/* DASHBOARD STATISTICS */}

        <section className="dashboard-stats">

          <div className="stat-card">
            <span>Total Students</span>
            <h2>{loading ? "..." : stats.totalStudents}</h2>
            <small>Registered accounts</small>
          </div>

          <div className="stat-card">
            <span>Active Subscriptions</span>
            <h2>{loading ? "..." : stats.activeSubscriptions}</h2>
            <small>Currently subscribed</small>
          </div>

          <div className="stat-card">
            <span>Total Materials</span>
            <h2>{loading ? "..." : stats.totalMaterials}</h2>
            <small>Uploaded resources</small>
          </div>

          <div className="stat-card">
            <span>Total Payments (Pending)</span>
            <h2>
              {loading
                ? "..."
                : `K${Number(stats.totalPendingPayments).toFixed(2)}`}
            </h2>
            <small>Awaiting approval</small>
          </div>

          <div className="stat-card">
            <span>Total Payments Approved</span>
            <h2>
              {loading
                ? "..."
                : `K${Number(stats.totalApprovedPayments).toFixed(2)}`}
            </h2>
            <small>Successfully approved</small>
          </div>

        </section>

        {/* WELCOME SECTION */}

        <section className="dashboard-welcome">

          <h2>Welcome to the Admin Panel</h2>

          <p>
            Manage the academic structure of StudyVault-CBU
            using your assigned administrator permissions.
          </p>

        </section>

      </main>

    </div>
  );
}

export default AdminDashboard;