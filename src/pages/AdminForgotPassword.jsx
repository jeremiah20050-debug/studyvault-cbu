import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./AdminForgotPassword.css";

function AdminForgotPassword() {
  const navigate = useNavigate();

  const [codeSent, setCodeSent] = useState(false);
  const [codeVerified, setCodeVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [expiryTime, setExpiryTime] = useState(0);
const [resendTime, setResendTime] = useState(0);
React.useEffect(() => {
  if (expiryTime <= 0 && resendTime <= 0) return;

  const timer = setInterval(() => {
    setExpiryTime((prev) => Math.max(0, prev - 1));
    setResendTime((prev) => Math.max(0, prev - 1));
  }, 1000);

  return () => clearInterval(timer);
}, [expiryTime, resendTime]);
const formatTime = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
};

  const [formData, setFormData] = useState({
    email: "",
    recoveryCode: "",
    code: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // STEP 1: Send OTP
  const handleSendCode = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "send-admin-password-reset-code",
        {
          body: {
            email: formData.email.trim().toLowerCase(),
            recoveryCode: formData.recoveryCode.trim(),
          },
        }
      );

      if (error) {
        let message = "Unable to send verification code.";

        if (error.context) {
          const response = await error.context.json();
          message = response.error || message;
        }

        throw new Error(message);
      }

      alert(data.message || "Verification code sent successfully.");

setCodeSent(true);
setCodeVerified(false);

setExpiryTime(300);
setResendTime(60);

setFormData((prev) => ({
  ...prev,
  code: "",
  password: "",
  confirmPassword: "",
}));

    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Verify OTP
  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "verify-admin-password-reset-code",
        {
          body: {
            email: formData.email.trim().toLowerCase(),
            code: formData.code.trim(),
          },
        }
      );

      if (error) {
        let message = "Unable to verify code.";

        if (error.context) {
          const response = await error.context.json();
          message = response.error || message;
        }

        throw new Error(message);
      }

      alert(data.message || "Verification successful.");

      setCodeVerified(true);

    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: Reset password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-reset-password",
        {
          body: {
            email: formData.email.trim().toLowerCase(),
            code: formData.code.trim(),
            password: formData.password,
            confirmPassword: formData.confirmPassword,
          },
        }
      );

      if (error) {
        let message = "Unable to reset password.";

        if (error.context) {
          const response = await error.context.json();
          message = response.error || message;
        }

        throw new Error(message);
      }

      alert(data.message || "Password reset successfully.");

      navigate("/admin-login");

    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-forgot-container">
      <div className="admin-forgot-card">

        <div className="admin-forgot-logo">
          <img
            src="/studyvault-logo.png"
            alt="StudyVault CBU"
          />
        </div>

        <h2>Forgot Admin Password?</h2>

        <p className="admin-forgot-description">
          {!codeSent
            ? "Enter your registered email and special recovery code."
            : !codeVerified
            ? "Enter the six-digit verification code sent to your email."
            : "Create a new password for your admin account."}
        </p>

        {/* STEP 1: EMAIL AND RECOVERY CODE */}
        {!codeSent && (
          <form onSubmit={handleSendCode}>

            <div className="admin-forgot-field">
              <label>Registered Gmail Address</label>

              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your admin Gmail"
                required
              />
            </div>

            <div className="admin-forgot-field">
              <label>Special Recovery Code</label>

              <input
                type="password"
                name="recoveryCode"
                value={formData.recoveryCode}
                onChange={handleChange}
                placeholder="Enter recovery code"
                required
              />
            </div>

            <button
              type="submit"
              className="admin-forgot-button"
              disabled={loading}
            >
              {loading ? "Sending Code..." : "Send Verification Code"}
            </button>

          </form>
        )}

{/* STEP 2: SIX-DIGIT OTP ONLY */}
{codeSent && !codeVerified && (
  <form onSubmit={handleVerifyCode}>

    <div className="admin-otp-countdown">
      <p>
        Code expires in:{" "}
        <strong>{formatTime(expiryTime)}</strong>
      </p>

      <p>
        Request another code in:{" "}
        <strong>{formatTime(resendTime)}</strong>
      </p>
    </div>

    <div className="admin-forgot-field">
      <label>Six-Digit Verification Code</label>

      <input
        type="text"
        name="code"
        value={formData.code}
        onChange={handleChange}
        placeholder="Enter six-digit code"
        maxLength="6"
        inputMode="numeric"
        pattern="[0-9]{6}"
        required
      />
    </div>

    <button
      type="submit"
      className="admin-forgot-button"
      disabled={loading || expiryTime <= 0}
    >
      {loading ? "Verifying..." : "Confirm Code"}
    </button>

    <button
      type="button"
      className="admin-resend-button"
      onClick={handleSendCode}
      disabled={loading || resendTime > 0}
    >
      {resendTime > 0
        ? `Request Another Code (${formatTime(resendTime)})`
        : "Request Another Code"}
    </button>

  </form>
)}

        {/* STEP 3: NEW PASSWORD */}
        {codeVerified && (
          <form onSubmit={handleResetPassword}>

            <div className="admin-forgot-field">
              <label>New Password</label>

              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter new password"
                required
              />
            </div>

            <div className="admin-forgot-field">
              <label>Confirm New Password</label>

              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm new password"
                required
              />
            </div>

            <button
              type="submit"
              className="admin-forgot-button"
              disabled={loading}
            >
              {loading ? "Resetting Password..." : "Reset Password"}
            </button>

          </form>
        )}

        <div className="admin-forgot-footer">
          <Link to="/admin-login">
            Back to Admin Login
          </Link>
        </div>

      </div>
    </div>
  );
}

export default AdminForgotPassword;