import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./AdminSettings.css";

function AdminSettings() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  // GET ADMIN SESSION
  const [assignedRoles, setAssignedRoles] = useState([]);

  const isOwner = admin?.role === "owner";
  const hasAdminRole = assignedRoles.includes("Admin");

  // ROLE PERMISSIONS
  const permissions = {
    "Upload Materials": ["Content Manager", "Academic Manager"],
    "Manage Materials": ["Content Manager", "Academic Manager"],
    Students: ["Support", "Academic Manager"],
    Payments: ["Finance Manager"],
    Announcements: ["Moderator"],
    Settings: ["Admin"],
    Administrators: [],
  };

  const canAccess = (section) => {
    if (isOwner) return true;

    if (admin?.role === "admin" && hasAdminRole) {
      return section !== "Administrators";
    }

    return (permissions[section] || []).some((role) =>
      assignedRoles.includes(role)
    );
  };

  // FETCH ADMIN INFORMATION AND CURRENT ROLES
  useEffect(() => {
    const fetchAdmin = async () => {
      try {
        const storedAdmin = JSON.parse(
          sessionStorage.getItem("studyvaultAdmin") || "{}"
        );

        const { data, error } = await supabase.functions.invoke(
          "admin-check-permission",
          {
            body: {
              requiredPermission: "settings",
            },
          }
        );

        if (error) throw error;

        if (!data?.success || !data?.allowed || !data?.admin) {
          navigate("/admin-dashboard", { replace: true });
          return;
        }

        const updatedAdmin = {
          ...data.admin,
          roles: data.admin.roles || [],
          permissions: data.permissions || [],
        };

        setAdmin(updatedAdmin);
        setAssignedRoles(updatedAdmin.roles);

        sessionStorage.setItem(
          "studyvaultAdmin",
          JSON.stringify(updatedAdmin)
        );

        // GET FULL ADMIN ACCOUNT INFORMATION
        const { data: account, error: accountError } = await supabase
          .from("admins")
          .select("id, full_name, email, phone_number, role, created_at")
          .eq("id", updatedAdmin.id)
          .maybeSingle();

        if (accountError) throw accountError;

        setAdmin({
          ...updatedAdmin,
          ...account,
          roles: updatedAdmin.roles,
        });

      } catch (error) {
        console.error("ADMIN SETTINGS ERROR:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAdmin();
  }, [navigate]);

  // LOGOUT
  const handleLogout = async () => {
    await supabase.auth.signOut();

    sessionStorage.removeItem("studyvaultAdmin");

    navigate("/admin-login", { replace: true });
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="admin-settings-loading">
        Loading settings...
      </div>
    );
  }

  const menuItems = [
    { name: "Dashboard", path: "/admin-dashboard" },
    { name: "Payments", path: "/admin-payments" },
    { name: "Upload Materials", path: "/admin-upload-materials" },
    { name: "Manage Materials", path: "/admin-manage-materials" },
    { name: "Students", path: "/admin-students" },
    { name: "Announcements", path: "/admin-announcements" },
    { name: "Administrators", path: "/admin-administrators" },
    { name: "Settings", path: "/admin-settings" },
  ];

  return (
    <div className="admin-settings-page">

      {/* SIDEBAR */}
      <aside className="admin-settings-sidebar">

        <div className="admin-settings-logo">
          <h2>
            StudyVault<span>CBU</span>
          </h2>
          <p>ADMIN PANEL</p>
        </div>

        <nav className="admin-settings-menu">

          {menuItems.map((item) => {
            const allowed =
              item.name === "Dashboard" ||
              (item.name === "Settings" && (isOwner || hasAdminRole)) ||
              canAccess(item.name);

            if (!allowed) return null;

            return (
              <button
                key={item.name}
                className={item.name === "Settings" ? "active" : ""}
                onClick={() => navigate(item.path)}
              >
                {item.name}
              </button>
            );
          })}

        </nav>

        <button
          className="admin-settings-logout"
          onClick={handleLogout}
        >
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-settings-main">

        <header className="admin-settings-header">
          <h1>Settings</h1>
          <p>
            Manage your administrator account and system information.
          </p>
        </header>

        {/* ACCOUNT INFORMATION */}
        <section className="settings-card">

          <div className="settings-card-heading">
            <h2>Administrator Account</h2>
            <p>Your current administrator information.</p>
          </div>

          {admin ? (

            <div className="settings-account-details">

              <div className="settings-profile-avatar">
                {admin.full_name?.charAt(0)?.toUpperCase() || "A"}
              </div>

              <div className="settings-details-grid">

                <div>
                  <label>Full Name</label>
                  <p>{admin.full_name || "Not available"}</p>
                </div>

                <div>
                  <label>Email Address</label>
                  <p>{admin.email || "Not available"}</p>
                </div>

                <div>
                  <label>Phone Number</label>
                  <p>{admin.phone_number || "Not available"}</p>
                </div>

                <div>
                  <label>Account Role</label>
                  <p>
                    <span className={`admin-role-badge ${admin.role}`}>
                      {admin.role?.toUpperCase() || "ADMIN"}
                    </span>
                  </p>
                </div>

                <div>
                  <label>Assigned Responsibilities</label>
                  <p>
                    {isOwner
                      ? "All Permissions"
                      : assignedRoles.join(", ") || "No assigned roles"}
                  </p>
                </div>

                <div>
                  <label>Account Created</label>
                  <p>{formatDate(admin.created_at)}</p>
                </div>

              </div>

              <button
                className="settings-profile-button"
                onClick={() => navigate("/admin-profile")}
              >
                Manage Profile
              </button>

            </div>

          ) : (

            <p className="settings-error">
              Unable to load administrator information.
            </p>

          )}

        </section>

        {/* SECURITY */}
        <section className="settings-card">

          <div className="settings-card-heading">
            <h2>Security Settings</h2>
            <p>Information about administrator account security.</p>
          </div>

          <div className="settings-option">

            <div>
              <h3>Administrator Password</h3>
              <p>
                Keep your administrator account secure by using a strong password.
              </p>
            </div>

            <button onClick={() => navigate("/admin-profile")}>
              Manage Password
            </button>

          </div>

          <div className="settings-option">

            <div>
              <h3>Shared Admin Security Code</h3>
              <p>
                This code is used as an additional security check
                when administrators sign in.
              </p>
            </div>

            {isOwner ? (
              <span className="settings-owner-label">
                OWNER ACCESS
              </span>
            ) : (
              <span className="settings-restricted-label">
                OWNER ONLY
              </span>
            )}

          </div>

          {isOwner && (
            <div className="settings-notice">
              Shared security code management is reserved for the
              OWNER account. The secure update process will be
              connected separately.
            </div>
          )}

        </section>

        {/* SYSTEM INFORMATION */}
        <section className="settings-card">

          <div className="settings-card-heading">
            <h2>System Information</h2>
            <p>StudyVault CBU platform information.</p>
          </div>

          <div className="settings-details-grid">

            <div>
              <label>Platform Name</label>
              <p>StudyVault CBU</p>
            </div>

            <div>
              <label>Platform Version</label>
              <p>1.0.0</p>
            </div>

            <div>
              <label>Subscription - Monthly</label>
              <p>K50</p>
            </div>

            <div>
              <label>Subscription - Semester</label>
              <p>K250 / 6 Months</p>
            </div>

            <div>
              <label>Free Trial</label>
              <p>3 Days</p>
            </div>

          </div>

        </section>

        <div className="settings-footer">
          StudyVault CBU Administration System
        </div>

      </main>

    </div>
  );
}

export default AdminSettings;