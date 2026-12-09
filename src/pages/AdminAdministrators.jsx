import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./AdminAdministrators.css";

function AdminAdministrators() {
  // ACCESS CONTROL
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [isOwner, setIsOwner] = useState(false);

  // ADMINISTRATOR RECORDS
  const [administrators, setAdministrators] = useState([]);
  const [loadingAdministrators, setLoadingAdministrators] = useState(true);

  // ADD ADMINISTRATOR FORM
  const [showAddForm, setShowAddForm] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  // MANAGE ADMINISTRATOR MODAL
  const [selectedAdministrator, setSelectedAdministrator] = useState(null);
  const [showManageModal, setShowManageModal] = useState(false);

  // EDIT ADMINISTRATOR ROLES
  const [showEditRoles, setShowEditRoles] = useState(false);
  const [editingRoles, setEditingRoles] = useState([]);
  const [savingRoles, setSavingRoles] = useState(false);
  const [roleToAddToAdmin, setRoleToAddToAdmin] = useState("");

  // ACTIVATE / DEACTIVATE
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // REMOVE ADMINISTRATOR
  const [removingAdmin, setRemovingAdmin] = useState(false);

  // AVAILABLE ASSIGNABLE ROLES
  // Owner is deliberately excluded.
  const availableRoles = [
    "Admin",
    "Moderator",
    "Content Manager",
    "Support",
    "Finance Manager",
    "Academic Manager",
  ];

  // ADD ADMINISTRATOR FORM DATA
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
  });

  const [selectedRoles, setSelectedRoles] = useState([]);
  const [roleToAdd, setRoleToAdd] = useState("");

  // =====================================
  // CHECK OWNER ACCESS
  // =====================================

  useEffect(() => {
    checkOwnerAccess();
  }, []);

  const checkOwnerAccess = async () => {
    try {
      const {
        data: sessionData,
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !sessionData.session) {
        setIsOwner(false);
        return;
      }

      // Verify Owner permissions directly with Supabase
      const { data, error } = await supabase.functions.invoke(
        "admin-check-permission",
        {
          body: {
            requiredPermission: "administrators",
          },
        }
      );

      if (error) {
        console.error("Owner verification error:", error);
        setIsOwner(false);
        return;
      }

      if (
        !data?.success ||
        !data?.allowed ||
        data?.admin?.role !== "owner"
      ) {
        setIsOwner(false);
        return;
      }

      setIsOwner(true);

      await loadAdministrators();

    } catch (error) {
      console.error("Administrator access check failed:", error);
      setIsOwner(false);
    } finally {
      setCheckingAccess(false);
    }
  };

  // =====================================
  // LOAD ADMINISTRATOR ACCOUNTS
  // =====================================

  const loadAdministrators = async () => {
    setLoadingAdministrators(true);

    try {
      const {
        data: sessionData,
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !sessionData.session) {
        alert("Your administrator session has expired. Please log in again.");
        return;
      }

      const { data, error } = await supabase.functions.invoke(
        "admin-list",
        {
          body: {},
        }
      );

      if (error) {
        console.error("Administrator loading error:", error);

        let message = "Unable to load administrator accounts.";

        try {
          if (error.context) {
            const response = error.context.clone
              ? error.context.clone()
              : error.context;

            const errorBody = await response.json();

            message = errorBody?.error || message;
          }
        } catch (parseError) {
          console.error("Could not read Edge Function error:", parseError);
        }

        alert(message);
        return;
      }

      if (!data?.success) {
        alert(data?.error || "Unable to load administrator accounts.");
        return;
      }

      const allAdministrators = data.administrators || [];

      const sortedAdministrators = [
        ...allAdministrators.filter((admin) => admin.role === "owner"),
        ...allAdministrators.filter((admin) => admin.role !== "owner"),
      ];

      setAdministrators(sortedAdministrators);

    } catch (error) {
      console.error("Unexpected administrator loading error:", error);
      alert("Something went wrong while loading administrators.");
    } finally {
      setLoadingAdministrators(false);
    }
  };

  // =====================================
  // HANDLE FORM INPUTS
  // =====================================

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // =====================================
  // ADD ROLE TO NEW ADMINISTRATOR
  // =====================================

  const handleAddRole = () => {
    if (!roleToAdd || selectedRoles.includes(roleToAdd)) {
      return;
    }

    setSelectedRoles((previous) => [
      ...previous,
      roleToAdd,
    ]);

    setRoleToAdd("");
  };

  // =====================================
  // REMOVE ROLE FROM NEW ADMINISTRATOR
  // =====================================

  const handleRemoveRole = (role) => {
    setSelectedRoles((previous) =>
      previous.filter((item) => item !== role)
    );
  };

  // =====================================
  // CREATE ADMINISTRATOR
  // =====================================

  const handleCreateAdministrator = async (event) => {
    event.preventDefault();

    if (selectedRoles.length === 0) {
      alert("Please add at least one role.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    setCreatingAdmin(true);

    try {
      const {
        data: sessionData,
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !sessionData.session) {
        alert("Your administrator session has expired. Please log in again.");
        return;
      }

      const { data, error } = await supabase.functions.invoke(
        "admin-create",
        {
          body: {
            fullName: formData.fullName.trim(),
            email: formData.email.trim().toLowerCase(),
            phoneNumber: formData.phoneNumber.trim(),
            password: formData.password,
            confirmPassword: formData.confirmPassword,
            roles: selectedRoles,
          },
        }
      );

      if (error) {
        console.error("Administrator creation error:", error);

        let message = "Unable to create administrator.";

        try {
          if (error.context) {
            const response = error.context.clone
              ? error.context.clone()
              : error.context;

            const errorBody = await response.json();

            message = errorBody?.error || message;
          }
        } catch (parseError) {
          console.error("Could not read Edge Function error:", parseError);
        }

        alert(message);
        return;
      }

      if (!data?.success) {
        alert(data?.error || "Unable to create administrator.");
        return;
      }

      alert("Administrator created successfully.");

      setFormData({
        fullName: "",
        email: "",
        phoneNumber: "",
        password: "",
        confirmPassword: "",
      });

      setSelectedRoles([]);
      setRoleToAdd("");
      setShowAddForm(false);

      await loadAdministrators();

    } catch (error) {
      console.error("Unexpected administrator creation error:", error);
      alert("Something went wrong while creating the administrator.");
    } finally {
      setCreatingAdmin(false);
    }
  };

  // =====================================
  // CLOSE MANAGE MODAL
  // =====================================

  const closeManageModal = () => {
    if (updatingStatus || savingRoles || removingAdmin) return;

    setShowManageModal(false);
    setShowEditRoles(false);
    setSelectedAdministrator(null);
    setRoleToAddToAdmin("");
  };

  // =====================================
  // OPEN EDIT ROLES
  // =====================================

  const openEditRoles = () => {
    if (!selectedAdministrator) return;

    setEditingRoles(selectedAdministrator.roles || []);
    setRoleToAddToAdmin("");
    setShowEditRoles(true);
  };

  // =====================================
  // REMOVE ROLE FROM ADMINISTRATOR
  // =====================================

  const handleRoleSelection = (role) => {
    setEditingRoles((previous) =>
      previous.filter((item) => item !== role)
    );
  };

  // =====================================
  // ADD ROLE TO CURRENT ADMINISTRATOR
  // =====================================

  const handleAddRoleToAdmin = () => {
    if (!roleToAddToAdmin) return;

    if (!editingRoles.includes(roleToAddToAdmin)) {
      setEditingRoles((previous) => [
        ...previous,
        roleToAddToAdmin,
      ]);
    }

    setRoleToAddToAdmin("");
  };

  // =====================================
  // SAVE ADMINISTRATOR ROLES
  // =====================================

  const handleSaveRoles = async () => {
    if (!selectedAdministrator) {
      alert("Please select an administrator.");
      return;
    }

    setSavingRoles(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-update-roles",
        {
          body: {
            adminId: selectedAdministrator.id,
            roles: editingRoles,
          },
        }
      );

      if (error) {
        console.error("ROLE UPDATE ERROR:", error);

        let message = "Unable to update administrator roles.";

        if (error.context) {
          try {
            const response = error.context.clone
              ? error.context.clone()
              : error.context;

            const errorBody = await response.json();

            console.error(
              "FULL DATABASE ERROR RESPONSE:",
              errorBody
            );

            message =
              errorBody.databaseError ||
              errorBody.error ||
              message;

            if (errorBody.databaseCode) {
              message +=
                "\nDatabase code: " + errorBody.databaseCode;
            }

            if (errorBody.details) {
              message +=
                "\nDetails: " + errorBody.details;
            }

          } catch (parseError) {
            console.error(
              "Could not read error response:",
              parseError
            );
          }
        }

        alert(message);
        return;
      }

      if (!data?.success) {
        console.error("ROLE UPDATE RESPONSE:", data);

        alert(data?.error || "Unable to update administrator roles.");
        return;
      }

      alert("Administrator roles updated successfully.");

      setSelectedAdministrator((previous) => ({
        ...previous,
        roles: [...editingRoles],
      }));

      setShowEditRoles(false);
      setRoleToAddToAdmin("");

      await loadAdministrators();

    } catch (error) {
      console.error("Unexpected role update error:", error);
      alert("Something went wrong while updating roles.");
    } finally {
      setSavingRoles(false);
    }
  };

  // =====================================
  // ACTIVATE OR DEACTIVATE ADMINISTRATOR
  // =====================================

  const handleToggleAdminStatus = async () => {
    if (!selectedAdministrator || updatingStatus) return;

    const newStatus = !selectedAdministrator.is_active;

    const action = newStatus ? "activate" : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${selectedAdministrator.full_name}'s account?`
    );

    if (!confirmed) return;

    setUpdatingStatus(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-update-status",
        {
          body: {
            adminId: selectedAdministrator.id,
            isActive: newStatus,
          },
        }
      );

      if (error) {
        console.error("Administrator status update error:", error);

        let message = "Unable to update administrator account status.";

        try {
          if (error.context) {
            const response = error.context.clone
              ? error.context.clone()
              : error.context;

            const errorBody = await response.json();

            message = errorBody?.error || message;
          }
        } catch (parseError) {
          console.error("Could not read status update error:", parseError);
        }

        alert(message);
        return;
      }

      if (!data?.success) {
        alert(data?.error || "Unable to update administrator account status.");
        return;
      }

      setSelectedAdministrator((previous) => ({
        ...previous,
        is_active: newStatus,
      }));

      setAdministrators((previous) =>
        previous.map((admin) =>
          admin.id === selectedAdministrator.id
            ? { ...admin, is_active: newStatus }
            : admin
        )
      );

      alert(data.message || "Administrator status updated successfully.");

    } catch (error) {
      console.error("Unexpected status update error:", error);
      alert("Something went wrong while updating the account.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  // =====================================
  // PERMANENTLY REMOVE ADMINISTRATOR
  // =====================================

  const handleRemoveAdministrator = async () => {
    if (!selectedAdministrator || removingAdmin) return;

    if (selectedAdministrator.role === "owner") {
      alert("The Owner account cannot be removed.");
      return;
    }

    const confirmed = window.confirm(
      `PERMANENTLY REMOVE ADMINISTRATOR?\n\n` +
      `Name: ${selectedAdministrator.full_name}\n` +
      `Email: ${selectedAdministrator.email}\n\n` +
      `This action will permanently delete this administrator's account and remove their ability to log in.\n\n` +
      `This action cannot be undone.\n\n` +
      `Do you want to continue?`
    );

    if (!confirmed) return;

    setRemovingAdmin(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-remove",
        {
          body: {
            adminId: selectedAdministrator.id,
          },
        }
      );

      if (error) {
        console.error("Administrator removal error:", error);

        let message = "Unable to remove administrator.";

        try {
          if (error.context) {
            const response = error.context.clone
              ? error.context.clone()
              : error.context;

            const errorBody = await response.json();

            message = errorBody?.error || message;
          }
        } catch (parseError) {
          console.error("Could not read removal error:", parseError);
        }

        alert(message);
        return;
      }

      if (!data?.success) {
        alert(data?.error || "Unable to remove administrator.");
        return;
      }

      setAdministrators((previous) =>
        previous.filter(
          (admin) => admin.id !== selectedAdministrator.id
        )
      );

      setShowManageModal(false);
      setShowEditRoles(false);
      setSelectedAdministrator(null);
      setRoleToAddToAdmin("");

      alert(
        data.message ||
        "Administrator has been permanently removed."
      );

    } catch (error) {
      console.error("Unexpected administrator removal error:", error);
      alert("Something went wrong while removing the administrator.");
    } finally {
      setRemovingAdmin(false);
    }
  };

  // =====================================
  // ACCESS CHECKING SCREEN
  // =====================================

  if (checkingAccess) {
    return <p>Checking administrator access...</p>;
  }

  // =====================================
  // ONLY OWNER CAN ACCESS THIS PAGE
  // =====================================

  if (!isOwner) {
    return <Navigate to="/admin-dashboard" replace />;
  }

  // =====================================
  // PAGE UI
  // =====================================

  return (
    <div className="admin-administrators-page">

      {/* PAGE HEADER */}

      <div className="admin-administrators-header">
        <div>
          <h1>Administrators</h1>
          <p>
            Manage StudyVault-CBU administrators, roles and permissions.
          </p>
        </div>

        {!showAddForm && (
          <button
            type="button"
            className="add-admin-button"
            onClick={() => setShowAddForm(true)}
          >
            + Add Administrator
          </button>
        )}
      </div>

      {/* ADD ADMINISTRATOR FORM */}

      {showAddForm ? (
        <div className="admin-administrators-card">

          <div className="admin-table-header">
            <div>
              <h2>Add Administrator</h2>
              <span>
                Create a new administrator account for StudyVault-CBU.
              </span>
            </div>
          </div>

          <form
            className="admin-add-form"
            onSubmit={handleCreateAdministrator}
          >

            <div className="admin-form-row">

              <div className="admin-form-group">
                <label htmlFor="fullName">Full Name</label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  placeholder="Enter full name"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="email">Email Address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>

            </div>

            <div className="admin-form-row">

              <div className="admin-form-group">
                <label htmlFor="phoneNumber">Phone Number</label>
                <input
                  id="phoneNumber"
                  name="phoneNumber"
                  type="tel"
                  placeholder="e.g. 0971234567"
                  maxLength="10"
                  value={formData.phoneNumber}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="admin-form-group">
                <label>Roles</label>

                <div className="admin-role-add-row">
                  <select
                    value={roleToAdd}
                    onChange={(event) =>
                      setRoleToAdd(event.target.value)
                    }
                  >
                    <option value="">Select a role</option>

                    {availableRoles
                      .filter((role) => !selectedRoles.includes(role))
                      .map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                  </select>

                  <button
                    type="button"
                    className="admin-add-role-button"
                    onClick={handleAddRole}
                    disabled={!roleToAdd}
                  >
                    + Add Role
                  </button>
                </div>

                <div className="admin-selected-roles">
                  {selectedRoles.length === 0 ? (
                    <p className="admin-no-roles">
                      No roles selected yet.
                    </p>
                  ) : (
                    selectedRoles.map((role) => (
                      <div className="admin-role-chip" key={role}>
                        <span>{role}</span>

                        <button
                          type="button"
                          onClick={() => handleRemoveRole(role)}
                          aria-label={`Remove ${role} role`}
                        >
                          ×
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>

            <div className="admin-form-row">

              <div className="admin-form-group">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="Create password"
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="confirmPassword">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  placeholder="Confirm password"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  required
                />
              </div>

            </div>

            <div className="admin-permissions-section">
              <h3>Permissions</h3>
              <p>
                Permissions will be assigned after the administrator
                account is created.
              </p>

              <div className="admin-permission-note">
                <strong>Default:</strong> New administrators will be
                created with no permissions until the Owner assigns them.
              </div>
            </div>

            <div className="admin-form-actions">

              <button
                type="button"
                className="admin-cancel-button"
                onClick={() => setShowAddForm(false)}
                disabled={creatingAdmin}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="admin-create-button"
                disabled={creatingAdmin}
              >
                {creatingAdmin
                  ? "Creating Administrator..."
                  : "Create Administrator"}
              </button>

            </div>

          </form>
        </div>

      ) : (

        /* ADMINISTRATOR ACCOUNTS TABLE */

        <div className="admin-administrators-card">

          <div className="admin-table-header">
            <div>
              <h2>Administrator Accounts</h2>
              <span>
                Manage access to the StudyVault administration system.
              </span>
            </div>
          </div>

          {loadingAdministrators ? (
            <div className="admin-loading-state">
              <p>Loading administrator accounts...</p>
            </div>
          ) : administrators.length === 0 ? (
            <div className="admin-empty-state">
              <div className="admin-empty-icon">👤</div>
              <h3>No administrators to display</h3>
              <p>
                Administrator accounts created by the Owner will appear here.
              </p>
            </div>
          ) : (
            <div className="admin-table-wrapper">

              <table className="admin-accounts-table">

                <thead>
                  <tr>
                    <th>Administrator</th>
                    <th>Contact</th>
                    <th>Roles</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {administrators.map((admin) => (
                    <tr key={admin.id}>

                      <td>
                        <div className="admin-user-cell">
                          <div className="admin-avatar">
                            {admin.full_name?.charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <strong>{admin.full_name}</strong>
                            <span>{admin.email}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="admin-phone">
                          {admin.phone_number || "Not provided"}
                        </span>
                      </td>

                      <td>
                        <div className="admin-role-list">
                          {(admin.roles || []).length > 0 ? (
                            admin.roles.map((role) => (
                              <span
                                className="admin-role-badge"
                                key={role}
                              >
                                {role}
                              </span>
                            ))
                          ) : (
                            <span className="admin-role-badge">
                              {admin.role === "owner"
                                ? "Owner"
                                : "No roles assigned"}
                            </span>
                          )}
                        </div>
                      </td>

                      <td>
                        <span
                          className={
                            admin.is_active
                              ? "admin-status-badge active"
                              : "admin-status-badge inactive"
                          }
                        >
                          {admin.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        {admin.role !== "owner" && (
                          <button
                            type="button"
                            className="admin-manage-button"
                            onClick={() => {
                              setSelectedAdministrator(admin);
                              setShowManageModal(true);
                            }}
                          >
                            Manage
                          </button>
                        )}
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}
        </div>
      )}

      {/* MANAGE ADMINISTRATOR MODAL */}

      {showManageModal && selectedAdministrator && (
        <div
          className="admin-modal-overlay"
          onClick={closeManageModal}
        >
          <div
            className="admin-manage-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="admin-manage-modal-header">
              <div>
                <h2>Manage Administrator</h2>
                <p>
                  Manage {selectedAdministrator.full_name}'s administrator
                  account.
                </p>
              </div>

              <button
                type="button"
                className="admin-modal-close"
                onClick={closeManageModal}
                aria-label="Close modal"
                disabled={updatingStatus || savingRoles || removingAdmin}
              >
                ×
              </button>
            </div>

            {/* ADMINISTRATOR DETAILS */}

            <div className="admin-manage-details">

              <div>
                <span>Name</span>
                <strong>{selectedAdministrator.full_name}</strong>
              </div>

              <div>
                <span>Email</span>
                <strong>{selectedAdministrator.email}</strong>
              </div>

              <div>
                <span>Phone</span>
                <strong>
                  {selectedAdministrator.phone_number || "Not provided"}
                </strong>
              </div>

              <div>
                <span>Role</span>
                <strong>
                  {(selectedAdministrator.roles || []).join(", ") ||
                    (selectedAdministrator.role === "owner"
                      ? "Owner"
                      : "No role assigned")}
                </strong>
              </div>

              <div>
                <span>Status</span>
                <strong
                  className={
                    selectedAdministrator.is_active
                      ? "admin-status-text active"
                      : "admin-status-text inactive"
                  }
                >
                  {selectedAdministrator.is_active ? "Active" : "Inactive"}
                </strong>
              </div>

            </div>

            {/* EDIT ROLES PANEL */}

            {showEditRoles && (
              <div className="admin-edit-roles-panel">

                <h3>Edit Administrator Roles</h3>

                <p>
                  Manage the responsibilities assigned to this administrator.
                </p>

                <h4>Currently Assigned Roles</h4>

                <div className="admin-current-roles">
                  {editingRoles.length > 0 ? (
                    editingRoles.map((role) => (
                      <div className="admin-role-chip" key={role}>
                        <span>{role}</span>

                        <button
                          type="button"
                          onClick={() => handleRoleSelection(role)}
                          disabled={savingRoles}
                          title={`Remove ${role}`}
                        >
                          ×
                        </button>
                      </div>
                    ))
                  ) : (
                    <p>No roles assigned.</p>
                  )}
                </div>

                <h4>Add Another Role</h4>

                <div className="admin-add-role-row">

                  <select
                    value={roleToAddToAdmin}
                    onChange={(event) =>
                      setRoleToAddToAdmin(event.target.value)
                    }
                  >
                    <option value="">Select a role</option>

                    {availableRoles
                      .filter(
                        (role) => !editingRoles.includes(role)
                      )
                      .map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleAddRoleToAdmin}
                    disabled={!roleToAddToAdmin || savingRoles}
                  >
                    + Add Role
                  </button>

                </div>

                <div className="admin-edit-roles-actions">

                  <button
                    type="button"
                    className="admin-cancel-button"
                    onClick={() => {
                      setShowEditRoles(false);
                      setRoleToAddToAdmin("");
                    }}
                    disabled={savingRoles}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="admin-create-button"
                    onClick={handleSaveRoles}
                    disabled={savingRoles}
                  >
                    {savingRoles ? "Saving..." : "Save Changes"}
                  </button>

                </div>

              </div>
            )}

            {/* MANAGEMENT ACTIONS */}

            {!showEditRoles && (
              <div className="admin-manage-actions">

                <button
                  type="button"
                  className="admin-secondary-action"
                  onClick={openEditRoles}
                  disabled={updatingStatus || removingAdmin}
                >
                  Edit Roles
                </button>

                <button
                  type="button"
                  className="admin-secondary-action"
                  onClick={handleToggleAdminStatus}
                  disabled={updatingStatus || removingAdmin}
                >
                  {updatingStatus
                    ? "Updating Account..."
                    : selectedAdministrator.is_active
                    ? "Deactivate Account"
                    : "Activate Account"}
                </button>

                <button
                  type="button"
                  className="admin-danger-action"
                  onClick={handleRemoveAdministrator}
                  disabled={
                    updatingStatus ||
                    savingRoles ||
                    removingAdmin ||
                    selectedAdministrator.role === "owner"
                  }
                >
                  {removingAdmin
                    ? "Removing Administrator..."
                    : "Remove Administrator"}
                </button>

              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}

export default AdminAdministrators;