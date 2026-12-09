import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./VerifyEmail.css";

function VerifyEmail() {
  const navigate = useNavigate();

  const email = sessionStorage.getItem("studyvaultPendingEmail");

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!/^\d{6}$/.test(code)) {
      alert("Please enter the six-digit verification code.");
      return;
    }

    try {
      setLoading(true);

      const { data, error } = await supabase.functions.invoke(
        "student-verify-registration",
        {
          body: {
            email,
            code,
          },
        }
      );

      if (error) throw error;

      if (!data?.success) {
        throw new Error(data?.error || "Verification failed.");
      }

      sessionStorage.removeItem("studyvaultPendingEmail");

      alert("Your account has been created successfully!");

      navigate("/login");

    } catch (error) {
      console.error("EMAIL VERIFICATION ERROR:", error);

      alert(
        error.message || "Unable to verify your email. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  if (!email) {
    return (
      <div className="verify-email-page">
        <div className="verify-email-card">
          <h2>Verification session expired</h2>
          <p>Please return to registration and register again.</p>

          <button onClick={() => navigate("/register")}>
            Back to Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="verify-email-page">

      <div className="verify-email-card">

        <div className="verify-email-icon">✉</div>

        <h1>VERIFY YOUR EMAIL</h1>

        <p>
          We've sent a six-digit verification code to:
        </p>

        <strong>{email}</strong>

        <p className="verify-email-instruction">
          Enter the code below to complete your StudyVault CBU registration.
        </p>

        <form onSubmit={handleVerify}>

          <input
            type="text"
            placeholder="000000"
            value={code}
            onChange={(e) =>
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            inputMode="numeric"
            maxLength={6}
            autoComplete="one-time-code"
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "VERIFYING..." : "VERIFY EMAIL"}
          </button>

        </form>

        <button
          className="verify-back-button"
          onClick={() => navigate("/register")}
        >
          Back to Register
        </button>

        <p className="verify-expiry">
          Your verification code expires after 5 minutes.
        </p>

      </div>

    </div>
  );
}

export default VerifyEmail;