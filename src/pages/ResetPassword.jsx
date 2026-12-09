import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./ResetPassword.css";

function ResetPassword() {
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [validSession, setValidSession] = useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  // Check whether the password recovery link is valid
  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (!error && data.session) {
        setValidSession(true);
      } else {
        setValidSession(false);
        setMessage(
          "Your password reset link is invalid or has expired. Please request another link."
        );
        setMessageType("error");
      }

      setCheckingSession(false);
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === "PASSWORD_RECOVERY" && session) {
        setValidSession(true);
        setMessage("");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Password requirements
  const passwordRequirements = {
    length: newPassword.length >= 9,
    capital: /[A-Z]/.test(newPassword),
    number: /\d/.test(newPassword),
    special: /[^A-Za-z0-9]/.test(newPassword),
  };

  const requirementsMet = Object.values(passwordRequirements).filter(
    Boolean
  ).length;

  const passwordStrength =
    newPassword.length === 0
      ? ""
      : requirementsMet <= 1
      ? "Weak"
      : requirementsMet <= 3
      ? "Medium"
      : "Strong";

  const handleResetPassword = async (e) => {
    e.preventDefault();

    setMessage("");
    setMessageType("");

    if (!validSession) {
      setMessage("Your reset link is invalid or has expired.");
      setMessageType("error");
      return;
    }

    if (requirementsMet !== 4) {
      setMessage("Please meet all password requirements.");
      setMessageType("error");
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage("Your passwords do not match.");
      setMessageType("error");
      return;
    }

    try {
      setLoading(true);

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      setMessage("Your password has been changed successfully!");
      setMessageType("success");

      setNewPassword("");
      setConfirmPassword("");

      setTimeout(async () => {
        await supabase.auth.signOut();
        navigate("/login");
      }, 2500);
    } catch (error) {
      setMessage(error.message || "Failed to reset your password.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="reset-password-page">
        <div className="reset-password-card">
          <p>Verifying your password reset link...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="reset-password-page">
      <div className="reset-password-card">
        <div className="reset-password-logo">
          <img src="/studyvault-logo.png" alt="StudyVault CBU" />
        </div>

        <h2>Reset Your Password</h2>

        <p className="reset-password-description">
          Create a new password for your StudyVault CBU account.
        </p>

        {message && (
          <div className={`reset-message ${messageType}`}>
            {message}
          </div>
        )}

        {validSession && (
          <form onSubmit={handleResetPassword}>
            <div className="reset-input-group">
              <label>New Password</label>

              <div className="reset-password-input">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {newPassword && (
              <div className="password-strength">
                <div className="strength-label">
                  Password Strength: <strong>{passwordStrength}</strong>
                </div>

                <div className="strength-bars">
                  {[1, 2, 3, 4].map((bar) => (
                    <span
                      key={bar}
                      className={bar <= requirementsMet ? "filled" : ""}
                    ></span>
                  ))}
                </div>
              </div>
            )}

            <div className="password-requirements">
              <p className={passwordRequirements.length ? "met" : ""}>
                {passwordRequirements.length ? "✓" : "○"} At least 9 characters
              </p>

              <p className={passwordRequirements.capital ? "met" : ""}>
                {passwordRequirements.capital ? "✓" : "○"} At least one capital
                letter
              </p>

              <p className={passwordRequirements.number ? "met" : ""}>
                {passwordRequirements.number ? "✓" : "○"} At least one number
              </p>

              <p className={passwordRequirements.special ? "met" : ""}>
                {passwordRequirements.special ? "✓" : "○"} At least one special
                character
              </p>
            </div>

            <div className="reset-input-group">
              <label>Confirm New Password</label>

              <div className="reset-password-input">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="reset-submit-button"
              disabled={loading}
            >
              {loading ? "Updating Password..." : "Reset Password"}
            </button>
          </form>
        )}

        {!validSession && !checkingSession && (
          <button
            className="reset-submit-button"
            onClick={() => navigate("/forgot-password")}
          >
            Request Another Reset Link
          </button>
        )}
      </div>
    </div>
  );
}

export default ResetPassword;