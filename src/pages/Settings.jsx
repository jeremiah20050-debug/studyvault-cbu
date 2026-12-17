import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import StudyVaultLoader from "../components/StudyVaultLoader.jsx";
import "./Settings.css";

function Settings() {
  const [user, setUser] = useState(null);

  const [formData, setFormData] = useState({
    fullName: "",
    studentId: "",
    phoneNumber: "",
    email: "",
    programme: "",
  });

  const [editing, setEditing] = useState({});
  const [currentPassword, setCurrentPassword] = useState("");

  const [passwordStep, setPasswordStep] = useState(0);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [accountLoading, setAccountLoading] = useState(true);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // =====================================
  // LOAD ACCOUNT
  // =====================================

  useEffect(() => {
    loadAccount();
  }, []);

  const loadAccount = async () => {
    setError("");
    setAccountLoading(true);

    try {
      const {
        data: { user: authUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !authUser) {
        setError("Please log in to access Settings.");
        return;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select(`
            id,
            full_name,
            student_id,
            email,
            phone,
            programme,
            profile_photo,
            trial_used,
            trial_start_date,
            trial_end_date,
            subscription_status,
            subscription_plan,
            subscription_start_date,
            subscription_end_date,
            payment_amount,
            payment_method,
            transaction_id,
            payment_date
          `)
          .eq("id", authUser.id)
          .single();

      if (profileError || !profile) {
        setError("Account could not be found.");
        return;
      }

      const account = {
        id: profile.id,
        fullName: profile.full_name || "",
        studentId: profile.student_id || "",
        email: profile.email || "",
        phoneNumber: profile.phone || "",
        programme: profile.programme || "",
        profilePicture: profile.profile_photo || "",

        trialUsed: profile.trial_used ?? false,
        trialStartDate: profile.trial_start_date,
        trialEndDate: profile.trial_end_date,

        subscriptionStatus: profile.subscription_status,
        subscriptionPlan: profile.subscription_plan,
        subscriptionStartDate: profile.subscription_start_date,
        subscriptionEndDate: profile.subscription_end_date,

        paymentAmount: profile.payment_amount,
        paymentMethod: profile.payment_method,
        transactionId: profile.transaction_id,
        paymentDate: profile.payment_date,
      };

      setUser(account);

      setFormData({
        fullName: account.fullName,
        studentId: account.studentId,
        phoneNumber: account.phoneNumber,
        email: account.email,
        programme: account.programme,
      });

      sessionStorage.setItem(
        "studyvaultLoggedIn",
        JSON.stringify(account)
      );

    } catch (err) {
      console.error("LOAD SETTINGS ERROR:", err);
      setError("Could not load your account details.");

    } finally {
      setAccountLoading(false);
    }
  };

  // =====================================
  // ACCOUNT FIELDS
  // =====================================

  const fields = [
    {
      key: "fullName",
      label: "Full Name",
      value: formData.fullName,
    },
    {
      key: "studentId",
      label: "Student ID",
      value: formData.studentId,
    },
    {
      key: "phoneNumber",
      label: "Phone Number",
      value: formData.phoneNumber,
    },
    {
      key: "email",
      label: "Email Address",
      value: formData.email,
    },
    {
      key: "programme",
      label: "Programme",
      value: formData.programme,
    },
  ];

  // =====================================
  // HANDLE INPUT CHANGES
  // =====================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (
      name === "phoneNumber" &&
      !/^\d{0,10}$/.test(value)
    ) {
      return;
    }

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // =====================================
  // START EDITING
  // =====================================

  const startEditing = (field) => {
    setEditing((previous) => ({
      ...previous,
      [field]: true,
    }));

    setMessage("");
    setError("");
  };

  // =====================================
  // CANCEL EDITING
  // =====================================

  const cancelEditing = (field) => {
    setFormData((previous) => ({
      ...previous,
      [field]:
        field === "fullName"
          ? user.fullName
          : user.phoneNumber,
    }));

    setEditing((previous) => ({
      ...previous,
      [field]: false,
    }));

    setCurrentPassword("");
    setError("");
    setMessage("");
  };

  // =====================================
  // SAVE ACCOUNT INFORMATION
  // =====================================

  const saveAccountChanges = async () => {
    setMessage("");
    setError("");

    if (!formData.fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!/^\d{10}$/.test(formData.phoneNumber)) {
      setError(
        "Phone number must contain exactly 10 digits."
      );
      return;
    }

    if (!currentPassword) {
      setError(
        "Enter your current password to continue."
      );
      return;
    }

    setLoading(true);

    try {
      const {
        data,
        error: functionError,
      } = await supabase.functions.invoke(
        "student-update-profile",
        {
          body: {
            fullName: formData.fullName.trim(),
            phoneNumber: formData.phoneNumber.trim(),
            currentPassword,
          },
        }
      );

      if (functionError) {
        console.error(
          "ACCOUNT UPDATE ERROR:",
          functionError
        );

        throw new Error(
          "Could not update your account information. Please try again."
        );
      }

      if (!data?.success) {
        throw new Error(
          data?.message || "Account update failed."
        );
      }

      const profile = data.profile || {};

      const updatedUser = {
        ...user,

        fullName:
          profile.fullName ??
          formData.fullName.trim(),

        phoneNumber:
          profile.phoneNumber ??
          formData.phoneNumber.trim(),
      };

      setUser(updatedUser);

      setFormData((previous) => ({
        ...previous,
        fullName: updatedUser.fullName,
        phoneNumber: updatedUser.phoneNumber,
      }));

      sessionStorage.setItem(
        "studyvaultLoggedIn",
        JSON.stringify(updatedUser)
      );

      setCurrentPassword("");
      setEditing({});

      setMessage(
        data.message ||
        "Your account information has been updated successfully."
      );

    } catch (err) {
      console.error("SAVE ACCOUNT ERROR:", err);

      setError(
        err.message ||
        "Could not update your account information."
      );

    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // PASSWORD VALIDATION
  // =====================================

  const validatePassword = (password) => {
    if (password.length < 9) {
      return "Password must contain at least 9 characters.";
    }

    if (!/[A-Z]/.test(password)) {
      return "Password must contain at least one capital letter.";
    }

    if (!/[0-9]/.test(password)) {
      return "Password must contain at least one number.";
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
      return "Password must contain at least one special character.";
    }

    return null;
  };

  // =====================================
  // VERIFY PREVIOUS PASSWORD
  // =====================================

  const confirmPreviousPassword = async () => {
    setError("");
    setMessage("");

    if (!currentPassword) {
      setError("Enter your previous password.");
      return;
    }

    setLoading(true);

    try {
      const {
        data: { user: authUser },
        error: authUserError,
      } = await supabase.auth.getUser();

      if (authUserError || !authUser) {
        throw new Error(
          "Your session has expired. Please log in again."
        );
      }

      const { error: passwordError } =
        await supabase.auth.signInWithPassword({
          email: authUser.email,
          password: currentPassword,
        });

      if (passwordError) {
        throw new Error(
          "Your previous password is incorrect."
        );
      }

      setCurrentPassword("");
      setPasswordStep(2);

      setMessage(
        "Previous password confirmed. Create your new password."
      );

    } catch (err) {
      console.error(
        "PASSWORD VERIFICATION ERROR:",
        err
      );

      setError(
        err.message || "Password verification failed."
      );

    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // SAVE NEW PASSWORD
  // =====================================

  const saveNewPassword = async () => {
    setError("");
    setMessage("");

    const validationError =
      validatePassword(newPassword);

    if (validationError) {
      setError(validationError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const {
        error: updatePasswordError,
      } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updatePasswordError) {
        throw new Error(
          updatePasswordError.message ||
          "Could not change your password."
        );
      }

      setPasswordStep(0);
      setNewPassword("");
      setConfirmPassword("");

      setMessage(
        "Your password has been changed successfully."
      );

    } catch (err) {
      console.error("PASSWORD UPDATE ERROR:", err);

      setError(
        err.message || "Could not change your password."
      );

    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // ACCOUNT LOADING
  // =====================================

  if (accountLoading) {
    return <StudyVaultLoader />;
  }

  if (!user) {
    return (
      <div className="settings-page">
        <div className="settings-error-message">
          {error || "Unable to load account information."}
        </div>
      </div>
    );
  }

  // =====================================
  // PAGE
  // =====================================

  return (
    <div className="settings-page">
      <div className="settings-container">

        {/* HEADER */}

        <div className="settings-header">
          <p>STUDYVAULT CBU</p>

          <h1>Settings</h1>

          <span>
            Manage your personal account details and password.
          </span>
        </div>

        {/* ACCOUNT DETAILS */}

        <div className="settings-card">

          <div className="settings-card-heading">
            <div>
              <h2>Account Details</h2>

              <p>
                Update your registered information.
              </p>
            </div>

            <span>👤</span>
          </div>

          {fields.map((field) => (
            <div
              className="settings-field"
              key={field.key}
            >
              <div className="settings-field-content">

                <label>{field.label}</label>

                {editing[field.key] ? (
                  <input
                    type="text"
                    name={field.key}
                    value={formData[field.key]}
                    onChange={handleChange}
                    maxLength={
                      field.key === "phoneNumber"
                        ? 10
                        : undefined
                    }
                  />
                ) : (
                  <p>
                    {field.value || "Not provided"}
                  </p>
                )}

              </div>

              <div className="settings-field-actions">

                {["fullName", "phoneNumber"].includes(
                  field.key
                ) && (

                  editing[field.key] ? (

                    <button
                      onClick={() =>
                        cancelEditing(field.key)
                      }
                      className="settings-cancel-button"
                    >
                      Cancel
                    </button>

                  ) : (

                    <button
                      onClick={() =>
                        startEditing(field.key)
                      }
                      className="settings-edit-button"
                    >
                      Edit
                    </button>

                  )

                )}

              </div>
            </div>
          ))}

          {/* SAVE ACCOUNT CHANGES */}

          {Object.values(editing).some(Boolean) && (
            <div className="settings-save-area">

              <input
                type="password"
                placeholder="Enter current password to save changes"
                value={currentPassword}
                onChange={(e) =>
                  setCurrentPassword(e.target.value)
                }
              />

              <button
                onClick={saveAccountChanges}
                disabled={loading}
              >
                {loading
                  ? "Saving..."
                  : "Save Changes"}
              </button>

            </div>
          )}

        </div>

        {/* PASSWORD AND SECURITY */}

        <div className="settings-card password-card">

          <div className="settings-card-heading">
            <div>
              <h2>Password & Security</h2>

              <p>
                Manage your account password.
              </p>
            </div>

            <span>🔒</span>
          </div>

          <div className="settings-password-row">

            <div>
              <label>Password</label>
              <p>********</p>
            </div>

            {passwordStep === 0 && (
              <button
                className="settings-edit-button"
                onClick={() => {
                  setPasswordStep(1);
                  setError("");
                  setMessage("");
                }}
              >
                Change
              </button>
            )}

          </div>

          {/* VERIFY OLD PASSWORD */}

          {passwordStep === 1 && (
            <div className="password-change-section">

              <h3>Verify Previous Password</h3>

              <p>
                Enter your current password to continue.
              </p>

              <input
                type="password"
                placeholder="Previous password"
                value={currentPassword}
                onChange={(e) =>
                  setCurrentPassword(e.target.value)
                }
              />

              <button
                onClick={confirmPreviousPassword}
                disabled={loading}
              >
                {loading ? "Checking..." : "Confirm"}
              </button>

            </div>
          )}

          {/* CREATE NEW PASSWORD */}

          {passwordStep === 2 && (
            <div className="password-change-section">

              <h3>Create New Password</h3>

              <input
                type="password"
                placeholder="New password"
                value={newPassword}
                onChange={(e) =>
                  setNewPassword(e.target.value)
                }
              />

              <input
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(e.target.value)
                }
              />

              <div className="password-requirements">

                <p>Your password must have:</p>

                <ul>
                  <li>At least 9 characters</li>
                  <li>One capital letter</li>
                  <li>One number</li>
                  <li>One special character</li>
                </ul>

              </div>

              <button
                onClick={saveNewPassword}
                disabled={loading}
              >
                {loading
                  ? "Saving..."
                  : "Save Changes"}
              </button>

            </div>
          )}

        </div>

        {/* SUCCESS MESSAGE */}

        {message && (
          <div className="settings-success-message">
            {message}
          </div>
        )}

        {/* ERROR MESSAGE */}

        {error && (
          <div className="settings-error-message">
            {error}
          </div>
        )}

      </div>
    </div>
  );
}

export default Settings;