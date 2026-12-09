import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./AdminProfile.css";

function AdminProfile() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoMessage, setPhotoMessage] = useState("");
  const fileInputRef = useRef(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
        const [currentPassword, setCurrentPassword] = useState("");
        const [newPassword, setNewPassword] = useState("");
        const [confirmPassword, setConfirmPassword] = useState("");
        const [passwordMessage, setPasswordMessage] = useState("");
        const [changingPassword, setChangingPassword] = useState(false);
  useEffect(() => {
    const loadAdminProfile = async () => {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          navigate("/admin-login");
          return;
        }

        const { data, error: profileError } = await supabase
          .from("admins")
          .select(
            "id, full_name, email, phone_number, role, profile_photo, created_at"
          )
          .eq("id", user.id)
          .single();

        if (profileError) {
          throw profileError;
        }

        setProfile({
          ...data,
          email: data.email || user.email,
          created_at: data.created_at || user.created_at,
          accountStatus: user.email_confirmed_at
            ? "Verified"
            : "Pending verification",
        });
      } catch (err) {
        console.error("Admin profile error:", err);
        setError("Unable to load your admin profile.");
      } finally {
        setLoading(false);
      }
    };

    loadAdminProfile();
  }, [navigate]);
const handlePhotoUpload = async (event) => {
const file = event.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    setPhotoMessage("Please select an image.");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    setPhotoMessage("Image must be smaller than 5MB.");
    return;
  }

  setUploadingPhoto(true);
  setPhotoMessage("");

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error("Please log in again.");
    }

    const filePath = `${user.id}/${Date.now()}-${file.name.replace(
      /[^a-zA-Z0-9.-]/g,
      "_"
    )}`;

    const { error: uploadError } = await supabase.storage
      .from("admin-profiles")
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage
      .from("admin-profiles")
      .getPublicUrl(filePath);

    const photoUrl = urlData.publicUrl;

    const { error: updateError } = await supabase
      .from("admins")
      .update({ profile_photo: photoUrl })
      .eq("id", user.id);

    if (updateError) throw updateError;

    setProfile((previous) => ({
      ...previous,
      profile_photo: photoUrl,
    }));

    setPhotoMessage("Profile picture updated successfully!");
  } catch (err) {
    console.error("Photo upload error:", err);
    setPhotoMessage(err.message || "Unable to upload profile picture.");
  } finally {
    setUploadingPhoto(false);
    event.target.value = "";
  }
};
const handlePasswordChange = async (event) => {
  event.preventDefault();

  setPasswordMessage("");

  if (!currentPassword || !newPassword || !confirmPassword) {
    setPasswordMessage("Please fill in all password fields.");
    return;
  }

  if (newPassword.length < 8) {
    setPasswordMessage("Your new password must have at least 8 characters.");
    return;
  }

  if (newPassword !== confirmPassword) {
    setPasswordMessage("New passwords do not match.");
    return;
  }

  if (currentPassword === newPassword) {
    setPasswordMessage("Choose a password different from your current one.");
    return;
  }

  setChangingPassword(true);

  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user?.email) {
      throw new Error("Please log in again.");
    }

    // Verify the current password before changing it.
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });

    if (verifyError) {
      throw new Error("Your current password is incorrect.");
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (updateError) throw updateError;

    setPasswordMessage("Password changed successfully!");

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");

    setTimeout(() => {
      setShowPasswordModal(false);
      setPasswordMessage("");
    }, 1800);
  } catch (err) {
    setPasswordMessage(err.message || "Unable to change password.");
  } finally {
    setChangingPassword(false);
  }
};
  if (loading) {
    const handlePhotoUpload = async (event) => {
  const file = event.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    setPhotoMessage("Please select an image.");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    setPhotoMessage("Image must be smaller than 5MB.");
    return;
  }

  setUploadingPhoto(true);
  setPhotoMessage("");

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error("Please log in again.");
    }

    const filePath = `${user.id}/${Date.now()}-${file.name.replace(
      /[^a-zA-Z0-9.-]/g,
      "_"
    )}`;

    const { error: uploadError } = await supabase.storage
      .from("admin-profiles")
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage
      .from("admin-profiles")
      .getPublicUrl(filePath);

    const photoUrl = urlData.publicUrl;

    const { error: updateError } = await supabase
      .from("admins")
      .update({ profile_photo: photoUrl })
      .eq("id", user.id);

    if (updateError) throw updateError;

    setProfile((previous) => ({
      ...previous,
      profile_photo: photoUrl,
    }));

    setPhotoMessage("Profile picture updated successfully!");
  } catch (err) {
    console.error("Photo upload error:", err);
    setPhotoMessage(err.message || "Unable to upload profile picture.");
  } finally {
    setUploadingPhoto(false);
    event.target.value = "";
  }
};
    return <div className="admin-profile-loading">Loading profile...</div>;
  }

  if (error || !profile) {
    return (
      <div className="admin-profile-page">
        <p className="admin-profile-error">
          {error || "Admin profile not found."}
        </p>

        <button onClick={() => navigate("/admin-dashboard")}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="admin-profile-page">
      <div className="admin-profile-header">
        <button
          className="admin-back-button"
          onClick={() => navigate("/admin-dashboard")}
        >
          ← Back to Dashboard
        </button>

        <div>
          <h1>Admin Profile</h1>
          <p>Manage and view your administrator account information.</p>
        </div>
      </div>

      <div className="admin-profile-card">
        <div className="admin-profile-cover"></div>

        <div className="admin-profile-main">
          <div className="admin-avatar-wrapper">
  <div className="admin-profile-avatar">
    {profile.profile_photo ? (
      <img src={profile.profile_photo} alt="Admin profile" />
    ) : (
      profile.full_name?.charAt(0)?.toUpperCase() || "A"
    )}
  </div>

  <button
    type="button"
    className="admin-change-photo"
    onClick={() => fileInputRef.current?.click()}
    disabled={uploadingPhoto}
  >
    {uploadingPhoto ? "Uploading..." : "Change Photo"}
  </button>

  <input
    type="file"
    accept="image/*"
    ref={fileInputRef}
    onChange={handlePhotoUpload}
    hidden
  />

  {photoMessage && (
    <p className="admin-photo-message">{photoMessage}</p>
  )}
</div>

          <div className="admin-profile-heading">
            <div className="admin-profile-name-row">
              <h2>{profile.full_name || "Administrator"}</h2>
              <span className="admin-owner-badge">OWNER</span>
            </div>

            <p>{profile.email}</p>
            <span className="admin-role-badge">
              {profile.role || "Administrator"}
            </span>
          </div>
        </div>

        <div className="admin-profile-details">
          <h3>Personal Information</h3>

          <div className="admin-detail-grid">
            <div className="admin-detail-item">
              <span>Full Name</span>
              <strong>{profile.full_name || "Not provided"}</strong>
            </div>

            <div className="admin-detail-item">
              <span>Email Address</span>
              <strong>{profile.email || "Not provided"}</strong>
            </div>

            <div className="admin-detail-item">
              <span>Phone Number</span>
              <strong>{profile.phone_number || "Not provided"}</strong>
            </div>

            <div className="admin-detail-item">
              <span>Admin ID</span>
              <strong className="admin-id">{profile.id}</strong>
            </div>

            <div className="admin-detail-item">
              <span>Account Role</span>
              <strong>{profile.role || "Administrator"}</strong>
            </div>

            <div className="admin-detail-item">
              <span>Account Status</span>
              <strong className="admin-verified">
                {profile.accountStatus}
              </strong>
            </div>

            <div className="admin-detail-item">
              <span>Account Created</span>
              <strong>
                {profile.created_at
                  ? new Date(profile.created_at).toLocaleDateString()
                  : "Not available"}
              </strong>
            </div>
          </div>
        </div>

        <div className="admin-security-section">
          <h3>Security & Account Access</h3>

          <div className="admin-security-item">
            <div>
              <strong>Password</strong>
              <p>Manage your account password securely.</p>
            </div>

            <button onClick={() => {
            setPasswordMessage("");
            setShowPasswordModal(true);
            }}>
            Change Password
            </button>
          </div>

          <div className="admin-security-item">
            <div>
              <strong>Special Security Code</strong>
              <p>
                Your special code is protected and will never be displayed
                here.
              </p>
            </div>

            <button
              onClick={() =>
                alert("Special code management will be added next.")
              }
            >
              Manage Code
            </button>
          </div>
        </div>
      </div>
      {showPasswordModal && (
  <div className="admin-password-overlay">
    <div className="admin-password-modal">
      <button
        className="admin-password-close"
        onClick={() => {
          setShowPasswordModal(false);
          setPasswordMessage("");
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
        }}
      >
        ×
      </button>

      <h2>Change Password</h2>
      <p>Update your administrator login password.</p>

      <form onSubmit={handlePasswordChange}>
        <label>Current Password</label>
        <input
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="Enter current password"
          autoComplete="current-password"
        />

        <label>New Password</label>
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Enter new password"
          autoComplete="new-password"
        />

        <label>Confirm New Password</label>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Confirm new password"
          autoComplete="new-password"
        />

        {passwordMessage && (
          <p className="admin-password-message">{passwordMessage}</p>
        )}

        <button type="submit" disabled={changingPassword}>
          {changingPassword ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  </div>
)}
    </div>
  );
}

export default AdminProfile;