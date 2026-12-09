import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./ForgotPassword.css";

function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);

  const [countdown, setCountdown] = useState(0);
  const [codeCountdown, setCodeCountdown] = useState(0);

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setInterval(() => {
      setCountdown((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown]);

  useEffect(() => {
    if (codeCountdown <= 0) return;

    const timer = setInterval(() => {
      setCodeCountdown((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [codeCountdown]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const showMessage = (text, type = "error") => {
    setMessage(text);
    setMessageType(type);
  };

  // STEP 1: SEND CODE
  const handleSendCode = async (e) => {
    if (e) e.preventDefault();

    setMessage("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      showMessage("Please enter your registered Gmail address.");
      return;
    }

    try {
      setLoading(true);

      const { data, error } = await supabase.functions.invoke(
        "send-password-reset-code",
        {
          body: { email: normalizedEmail },
        }
      );

      if (error) {
        console.error("SEND CODE ERROR:", error);
        throw new Error("Could not send the code. Please try again.");
      }

      if (!data?.success) {
        throw new Error(data?.error || "Could not send the code.");
      }

      setEmail(normalizedEmail);
      setCode("");
      setCountdown(60);
      setCodeCountdown(300);
      setStep(2);

      showMessage(
        data.message ||
          "If this email is registered, a verification code will be sent.",
        "success"
      );
    } catch (error) {
      console.error("FORGOT PASSWORD ERROR:", error);
      showMessage(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: VERIFY CODE ONLY
  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!/^\d{6}$/.test(code)) {
      showMessage("Please enter the complete six-digit code.");
      return;
    }

    if (codeCountdown <= 0) {
      showMessage("Your verification code has expired. Request a new code.");
      return;
    }

    try {
      setLoading(true);

      const { data, error } = await supabase.functions.invoke(
        "verify-password-reset-code",
        {
          body: {
            email: email.trim().toLowerCase(),
            code,
          },
        }
      );

      if (error) {
        console.error("VERIFY CODE ERROR:", error);
        throw new Error("Could not verify the code. Please try again.");
      }

      if (!data?.success) {
        throw new Error(data?.error || "Incorrect or expired verification code.");
      }

      setStep(3);
      setMessage("");
      setCodeCountdown(0);
    } catch (error) {
      console.error("CODE VERIFICATION ERROR:", error);
      showMessage(error.message || "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: SET NEW PASSWORD
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setMessage("");

    if (newPassword.length < 9) {
      showMessage("Password must contain at least 9 characters.");
      return;
    }

    if (!/[A-Z]/.test(newPassword)) {
      showMessage("Password must contain at least one uppercase letter.");
      return;
    }

    if (!/[0-9]/.test(newPassword)) {
      showMessage("Password must contain at least one number.");
      return;
    }

    if (!/[!@#$%^&*()?/+=~`;:_\-"',<>.]/.test(newPassword)) {
      showMessage("Password must contain at least one special character.");
      return;
    }

    if (newPassword !== confirmPassword) {
      showMessage("Your passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const { data, error } = await supabase.functions.invoke(
        "reset-password-with-code",
        {
          body: {
            email: email.trim().toLowerCase(),
            code,
            newPassword,
          },
        }
      );

      if (error) {
        console.error("PASSWORD RESET ERROR:", error);
        throw new Error("Unable to reset your password. Please try again.");
      }

      if (!data?.success) {
        throw new Error(data?.error || "Unable to reset your password.");
      }

      showMessage(
        "Password changed successfully! Redirecting to login...",
        "success"
      );

      setTimeout(() => navigate("/login"), 2000);
    } catch (error) {
      console.error("RESET ERROR:", error);
      showMessage(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-password-page">
      <a href="/" className="forgot-home-button">
        <svg viewBox="0 0 24 24" className="forgot-home-icon">
          <path
            d="M3 10.5L12 3l9 7.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M5 9.5V21h14V9.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9 21v-6h6v6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>Home</span>
      </a>

      <div className="forgot-password-header">
        <h1>FORGOT PASSWORD</h1>
      </div>

      <div className="forgot-password-card">
        {/* STEP 1: EMAIL */}
        {step === 1 && (
          <form onSubmit={handleSendCode}>
            <p className="verification-message">
              Enter the Gmail address registered with your StudyVault
              account. We will send you a six-digit verification code.
            </p>

            <input
              type="email"
              placeholder="Registered Gmail address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <button
              type="submit"
              className="forgot-reset-button"
              disabled={loading}
            >
              {loading ? "Sending Code..." : "Send Verification Code"}
            </button>
          </form>
        )}

        {/* STEP 2: VERIFY CODE */}
        {step === 2 && (
          <form onSubmit={handleVerifyCode}>
            <p className="verification-message">
              Enter the six-digit code sent to:
              <br />
              <strong>{email}</strong>
            </p>

            <input
              className="otp-input"
              type="text"
              placeholder="000000"
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              inputMode="numeric"
              maxLength={6}
              required
            />

            <p className="verification-message">
              {codeCountdown > 0
                ? `Your code expires in ${formatTime(codeCountdown)}`
                : "Your verification code has expired. Request a new code."}
            </p>

            <button
              type="submit"
              className="forgot-reset-button"
              disabled={loading || codeCountdown <= 0}
            >
              {loading ? "Verifying..." : "Verify Code"}
            </button>

            <div className="resend-email-section">
              {countdown > 0 ? (
                <>
                  <div className="resend-countdown">
                    <span className="resend-countdown-dot"></span>
                    <span>Request another code in</span>
                    <strong>{formatTime(countdown)}</strong>
                  </div>

                  <div className="resend-progress">
                    <div
                      className="resend-progress-fill"
                      style={{
                        width: `${((60 - countdown) / 60) * 100}%`,
                      }}
                    ></div>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className="resend-email-button"
                  onClick={handleSendCode}
                  disabled={loading}
                >
                  {loading ? "Sending..." : "↻ Request New Code"}
                </button>
              )}
            </div>

            <button
              type="button"
              className="change-email-button"
              onClick={() => {
                setStep(1);
                setCode("");
                setCountdown(0);
                setCodeCountdown(0);
                setMessage("");
              }}
            >
              Change Email Address
            </button>
          </form>
        )}

        {/* STEP 3: NEW PASSWORD */}
        {step === 3 && (
          <form onSubmit={handleResetPassword}>
            <p className="verification-message">
              Your email has been verified successfully.
              <br />
              You can now create your new password.
            </p>

            <div className="password-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <div className="password-input-wrapper">
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>

            <button
              type="submit"
              className="forgot-reset-button"
              disabled={loading}
            >
              {loading ? "Changing Password..." : "Change Password"}
            </button>
          </form>
        )}

        {message && (
          <p className={`forgot-message ${messageType}`}>
            {message}
          </p>
        )}

        <div className="forgot-login-section">
          <p>Remember your password?</p>
          <a href="/login" className="forgot-login-button">
            Login
          </a>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;