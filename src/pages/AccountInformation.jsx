import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import StudyVaultLoader from "../components/StudyVaultLoader.jsx";
import "./AccountInformation.css";

function AccountInformation() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);

  const [editForm, setEditForm] = useState({
    fullName: "",
    phoneNumber: "",
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("");
  const [updateError, setUpdateError] = useState("");

  // =====================================
  // LOAD USER FROM SUPABASE
  // =====================================

  useEffect(() => {
    const loadUser = async () => {
      try {
        setLoading(true);
        setError("");

        const {
          data: { user: authUser },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) {
          console.error("AUTH ERROR:", authError);
          setError("Unable to load your account session.");
          return;
        }

        if (!authUser) {
          setError("No logged-in account was found. Please log in again.");
          return;
        }

        const { data: profile, error: profileError } = await supabase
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
          .maybeSingle();

        if (profileError) {
          console.error("PROFILE ERROR:", profileError);
          setError("Unable to load your account information.");
          return;
        }

        if (!profile) {
          setError("Your account profile could not be found.");
          return;
        }

        const formattedUser = {
          id: profile.id,
          fullName: profile.full_name,
          studentId: profile.student_id,
          email: profile.email,
          phoneNumber: profile.phone,
          programme: profile.programme,
          profilePicture: profile.profile_photo,
          trialUsed: profile.trial_used,
          trialStart: profile.trial_start_date,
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

        setUser(formattedUser);

        sessionStorage.setItem(
          "studyvaultLoggedIn",
          JSON.stringify(formattedUser)
        );

      } catch (error) {
        console.error("LOAD ACCOUNT ERROR:", error);
        setError("Something went wrong while loading your account.");
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  // =====================================
  // CHANGE PROFILE PICTURE
  // =====================================

  const handlePictureChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Please select an image smaller than 2 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onloadend = async () => {
      try {
        const profilePicture = reader.result;

        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
          alert("Your session has expired. Please log in again.");
          return;
        }

        const { error } = await supabase
          .from("profiles")
          .update({
            profile_photo: profilePicture,
            updated_at: new Date().toISOString(),
          })
          .eq("id", authUser.id);

        if (error) {
          console.error("PROFILE PHOTO ERROR:", error);
          alert("Could not update your profile picture.");
          return;
        }

        const updatedUser = {
          ...user,
          profilePicture,
        };

        setUser(updatedUser);

        sessionStorage.setItem(
          "studyvaultLoggedIn",
          JSON.stringify(updatedUser)
        );

        alert("Profile picture updated successfully.");

      } catch (error) {
        console.error("PROFILE PICTURE ERROR:", error);
        alert("Something went wrong while updating your picture.");
      }
    };

    reader.readAsDataURL(file);
  };

  // =====================================
  // EDIT ACCOUNT INFORMATION
  // =====================================

  const startEditing = () => {
    setEditForm({
      fullName: user.fullName || "",
      phoneNumber: user.phoneNumber || "",
    });

    setCurrentPassword("");
    setUpdateMessage("");
    setUpdateError("");
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setCurrentPassword("");
    setUpdateError("");
    setUpdateMessage("");
  };

  const saveAccountChanges = async () => {
    setUpdateError("");
    setUpdateMessage("");

    if (!editForm.fullName.trim()) {
      setUpdateError("Please enter your full name.");
      return;
    }

    if (!/^\d{10}$/.test(editForm.phoneNumber)) {
      setUpdateError("Phone number must contain exactly 10 digits.");
      return;
    }

    if (!currentPassword) {
      setUpdateError("Please enter your current password.");
      return;
    }

    setSaving(true);

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke("student-update-profile", {
          body: {
            fullName: editForm.fullName.trim(),
            phoneNumber: editForm.phoneNumber.trim(),
            currentPassword,
          },
        });

      if (functionError) {
        console.error("ACCOUNT UPDATE ERROR:", functionError);
        throw new Error("Could not update your account information.");
      }

      if (!data?.success) {
        throw new Error(data?.message || "Account update failed.");
      }

      if (data.profile) {
        const updatedUser = {
          ...user,
          fullName: data.profile.fullName,
          phoneNumber: data.profile.phoneNumber,
        };

        setUser(updatedUser);

        sessionStorage.setItem(
          "studyvaultLoggedIn",
          JSON.stringify(updatedUser)
        );
      }

      setEditing(false);
      setCurrentPassword("");

      setUpdateMessage(
        data.message || "Account information updated successfully."
      );

    } catch (err) {
      console.error("SAVE ACCOUNT ERROR:", err);
      setUpdateError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // GET SUBSCRIPTION STATUS
  // =====================================

  const getSubscriptionStatus = () => {
    if (!user) return "Trial";

    const now = Date.now();

    if (
      user.subscriptionStatus === "active" &&
      user.subscriptionEndDate
    ) {
      const subscriptionEnd = new Date(
        user.subscriptionEndDate
      ).getTime();

      if (now < subscriptionEnd) return "Active";

      return "Expired";
    }

    if (user.trialUsed === true && user.trialEndDate) {
      const trialEnd = new Date(user.trialEndDate).getTime();

      if (now < trialEnd) return "Trial";

      return "Expired";
    }

    return "Trial";
  };

  // =====================================
  // LOADING
  // =====================================

  if (loading) {
    return <StudyVaultLoader />;
  }

  if (error) {
    return (
      <div className="account-page">
        <div className="account-loading">
          {error}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="account-page">
        <div className="account-loading">
          Account information is unavailable.
        </div>
      </div>
    );
  }

  // =====================================
  // USER INFORMATION
  // =====================================

  const fullName = user.fullName || "Student";
  const programme = user.programme || "Not specified";
  const subscriptionStatus = getSubscriptionStatus();

  // =====================================
  // PAGE
  // =====================================

  return (
    <div className="account-page">

      <div className="profile-card">

        <div className="profile-cover">
          <div className="cover-content">
            <span>STUDYVAULT CBU</span>
          </div>
        </div>

        <div className="profile-header">

          <div className="profile-picture-container">

            <div className="profile-picture">
              {user.profilePicture ? (
                <img
                  src={user.profilePicture}
                  alt="Profile"
                />
              ) : (
                <span>
                  {fullName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <label
              htmlFor="profile-upload"
              className="camera-button"
              title="Change profile picture"
            >
              📷
            </label>

            <input
              type="file"
              id="profile-upload"
              accept="image/*"
              onChange={handlePictureChange}
              hidden
            />

          </div>

          <div className="profile-name-section">
            <h1>{fullName}</h1>
            <p>{programme}</p>

            <span
              className={`subscription-badge ${subscriptionStatus.toLowerCase()}`}
            >
              {subscriptionStatus} Subscription
            </span>
          </div>

        </div>

        <div className="profile-content">

          <h2>Account Information</h2>

          <p className="profile-description">
            Your registered StudyVault CBU account information.
          </p>

          <div className="profile-info-section">

            {!editing ? (
              <>
                <div className="profile-info-grid">

                  <div className="profile-info-item">
                    <span>Full Name</span>
                    <strong>{fullName}</strong>
                  </div>

                  <div className="profile-info-item">
                    <span>Student ID</span>
                    <strong>{user.studentId || "Not specified"}</strong>
                  </div>

                  <div className="profile-info-item">
                    <span>Phone Number</span>
                    <strong>{user.phoneNumber || "Not specified"}</strong>
                  </div>

                  <div className="profile-info-item">
                    <span>Programme</span>
                    <strong>{programme}</strong>
                  </div>

                </div>

                <button
                  className="edit-account-btn"
                  onClick={startEditing}
                >
                  Edit Account Information
                </button>
              </>
            ) : (

              <div className="account-edit-form">

                <h3>Edit Account Information</h3>

                <label>Full Name</label>
                <input
                  type="text"
                  value={editForm.fullName}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      fullName: e.target.value,
                    })
                  }
                  placeholder="Enter your full name"
                />

                <label>Phone Number</label>
                <input
                  type="tel"
                  value={editForm.phoneNumber}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      phoneNumber: e.target.value,
                    })
                  }
                  placeholder="Enter your phone number"
                  maxLength="10"
                />

                <label>Student ID</label>
                <input
                  type="text"
                  value={user.studentId || ""}
                  disabled
                />

                <label>Programme</label>
                <input
                  type="text"
                  value={programme || ""}
                  disabled
                />

                <label>Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) =>
                    setCurrentPassword(e.target.value)
                  }
                  placeholder="Enter your current password"
                />

                {updateError && (
                  <p className="account-update-error">
                    {updateError}
                  </p>
                )}

                {updateMessage && (
                  <p className="account-update-success">
                    {updateMessage}
                  </p>
                )}

                <div className="account-edit-buttons">

                  <button
                    onClick={saveAccountChanges}
                    disabled={saving}
                    className="save-account-btn"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    onClick={cancelEditing}
                    disabled={saving}
                    className="cancel-account-btn"
                  >
                    Cancel
                  </button>

                </div>

              </div>
            )}

          </div>

          <div className="subscription-section">

            <div className="section-title">

              <h2>Subscription</h2>

              <span
                className={`subscription-status ${subscriptionStatus.toLowerCase()}`}
              >
                {subscriptionStatus}
              </span>

            </div>

            <div className="subscription-row">

              <div>
                <span>Account Type</span>
                <strong>Student Account</strong>
              </div>

              <div>
                <span>StudyVault Access</span>

                <strong>
                  {subscriptionStatus === "Expired"
                    ? "Access Expired"
                    : "Access Available"}
                </strong>
              </div>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

export default AccountInformation;