
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./AdminVerifyEmail.css";

function AdminVerifyEmail() {
  const navigate = useNavigate();

  const [email] = useState(
    sessionStorage.getItem("studyvaultPendingAdminEmail") || ""
  );

  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [expiryTime, setExpiryTime] = useState(300);
  const [resendTime, setResendTime] = useState(60);

  const [verified, setVerified] = useState(false);

  // Countdown timer
  useEffect(() => {
    if (verified || (expiryTime <= 0 && resendTime <= 0)) return;

    const timer = setInterval(() => {
      setExpiryTime((prev) => Math.max(0, prev - 1));
      setResendTime((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [expiryTime, resendTime, verified]);

  // Format countdown
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  // Extract actual error message from Supabase
  const getFunctionErrorMessage = async (error, fallback) => {
    if (error?.context) {
      try {
        const response = error.context;

        if (typeof response.json === "function") {
          const errorData = await response.json();

          if (errorData?.error) {
            return errorData.error;
          }

          if (errorData?.message) {
            return errorData.message;
          }
        }
      } catch (readError) {
        console.error("Could not read Edge Function error:", readError);
      }
    }

    return error?.message || fallback;
  };

  // Verify email
  const handleVerify = async (e) => {
    e.preventDefault();

    if (!email) {
      setMessage("No pending registration found. Please register again.");
      return;
    }

    if (expiryTime <= 0) {
      setMessage(
        "Your verification code has expired. Please request a new code."
      );
      return;
    }

    if (!/^\d{6}$/.test(code)) {
      setMessage("Enter your six-digit verification code.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-verify-registration",
        {
          body: {
            email,
            code,
          },
        }
      );

      if (error) {
        const errorMessage = await getFunctionErrorMessage(
          error,
          "Verification failed. Please try again."
        );

        setMessage(errorMessage);
        return;
      }

      if (data?.error) {
        setMessage(data.error);
        return;
      }

      if (!data?.success) {
        setMessage("Verification failed. Please try again.");
        return;
      }

      setVerified(true);

      sessionStorage.removeItem("studyvaultPendingAdminEmail");

      alert("Admin registration completed successfully!");

      navigate("/admin-login");
    } catch (error) {
      console.error("ADMIN EMAIL VERIFICATION ERROR:", error);

      setMessage(
        error.message || "Verification failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Request another code
  const handleResendCode = async () => {
    if (!email) {
      setMessage("No pending registration found. Please register again.");
      return;
    }

    if (resendTime > 0 || loading) return;

    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-send-registration-code",
        {
          body: {
            email,
          },
        }
      );

      if (error) {
        const errorMessage = await getFunctionErrorMessage(
          error,
          "Could not send a new verification code. Please try again."
        );

        setMessage(errorMessage);
        return;
      }

      if (data?.error) {
        setMessage(data.error);
        return;
      }

      setCode("");
      setExpiryTime(300);
      setResendTime(60);

      setMessage(
        data?.message || "A new verification code has been sent."
      );
    } catch (error) {
      console.error("ADMIN RESEND CODE ERROR:", error);

      setMessage(
        error.message ||
          "Could not send a new verification code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">

        <img
          src="/studyvault-logo.png"
          alt="StudyVault CBU"
          className="auth-logo"
        />

        <h2>Verify Admin Email</h2>

        <p>
          We have sent a six-digit verification code to:
        </p>

        <strong>{email || "No email found"}</strong>

        <form onSubmit={handleVerify}>

          <div className="otp-countdown">
            <p>
              Code expires in:{" "}
              <strong>{formatTime(expiryTime)}</strong>
            </p>

            <p>
              Request another code in:{" "}
              <strong>{formatTime(resendTime)}</strong>
            </p>
          </div>

          <input
            type="text"
            placeholder="Enter 6-digit code"
            value={code}
            onChange={(e) =>
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            maxLength="6"
            required
          />

          <button
            type="submit"
            disabled={loading || expiryTime <= 0 || verified}
          >
            {loading ? "Verifying..." : "Verify Email"}
          </button>

          <button
            type="button"
            className="resend-code-button"
            onClick={handleResendCode}
            disabled={loading || resendTime > 0 || verified}
          >
            {resendTime > 0
              ? `Request Another Code (${formatTime(resendTime)})`
              : "Request Another Code"}
          </button>

        </form>

        {message && (
          <p style={{ color: "red" }}>
            {message}
          </p>
        )}

      </div>
    </div>
  );
}

export default AdminVerifyEmail;