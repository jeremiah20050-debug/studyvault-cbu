import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import LoginLoading from "../components/LoginLoading";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    studentId: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const loginStartedAt = Date.now();
  const handleChange = (e) => {
    let { name, value } = e.target;

    if (name === "studentId") {
      value = value.replace(/\D/g, "").slice(0, 8);
    }

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (formData.studentId.length !== 8) {
      alert("Student ID must be exactly 8 digits.");
      return;
    }

    if (!formData.password) {
      alert("Please enter your password.");
      return;
    }

    try {
      setLoading(true);

      const { data, error } = await supabase.functions.invoke(
        "student-login",
        {
          body: {
            studentId: formData.studentId,
            password: formData.password,
          },
        }
      );

      if (error) {
        let errorMessage = "Unable to log in. Please try again.";

        if (error.context) {
          try {
            const responseData = await error.context.json();

            if (responseData?.error) {
              errorMessage = responseData.error;
            }
          } catch {
            // Keep default error message.
          }
        }

        throw new Error(data?.error || errorMessage);
      }

      if (!data || !data.success || !data.session || !data.student) {
        throw new Error(data?.error || "Login failed.");
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });

      if (sessionError) {
        throw sessionError;
      }

      const loggedInUser = {
        ...data.student,

        trialUsed: data.student.trialUsed ?? false,
        trialStart: data.student.trialStartDate,
        trialStartDate: data.student.trialStartDate,
        trialEndDate: data.student.trialEndDate,

        subscriptionActive:
          data.student.subscriptionStatus === "active",

        subscriptionStatus: data.student.subscriptionStatus,
        subscriptionPlan: data.student.subscriptionPlan,
        subscriptionStartDate: data.student.subscriptionStartDate,
        subscriptionEndDate: data.student.subscriptionEndDate,

        paymentAmount: data.student.paymentAmount,
        paymentMethod: data.student.paymentMethod,
        transactionId: data.student.transactionId,
        paymentDate: data.student.paymentDate,
      };

      sessionStorage.setItem(
        "studyvaultLoggedIn",
        JSON.stringify(loggedInUser)
      );

      sessionStorage.setItem(
        "studyvaultLoginTime",
        Date.now().toString()
      );

      const elapsed = Date.now() - loginStartedAt;
      const remaining = Math.max(0, 10000 - elapsed);

      await new Promise((resolve) => setTimeout(resolve, remaining));

      navigate("/");

    } catch (error) {
      console.error("Student login error:", error);

      setLoading(false);

      alert(error.message || "Invalid Student ID or password.");
    }
  };

  return (
    <>
      {loading && <LoginLoading />}

      <div className="login-page">

        <Link to="/" className="login-home-button">
          <svg viewBox="0 0 24 24" className="login-home-icon">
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
       </Link>

        <div className="login-header">
          <h1>LOGIN</h1>
        </div>

        <div className="login-card">

          <form onSubmit={handleSubmit}>

            <input
              type="text"
              name="studentId"
              placeholder="Student ID"
              value={formData.studentId}
              onChange={handleChange}
              inputMode="numeric"
              maxLength={8}
              required
            />

            <div className="login-password-wrapper">

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                required
              />

              <button
                type="button"
                className="login-eye-button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" className="login-eye-icon">
                    <path
                      d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />

                    <circle
                      cx="12"
                      cy="12"
                      r="3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="login-eye-icon">
                    <path
                      d="M3 3l18 18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />

                    <path
                      d="M10.6 5.2A9.7 9.7 0 0 1 12 5c6.5 0 10 7 10 7a17.8 17.8 0 0 1-3.1 4.1"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />

                    <path
                      d="M6.1 6.1C3.5 8.1 2 12 2 12s3.5 7 10 7c1.8 0 3.3-.4 4.6-1"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                )}
              </button>

            </div>

            <div className="forgot-password">
              <Link to="/forgot-password">Forgot Password?</Link>
            </div>

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              Login
            </button>

          </form>

          <div className="register-section">
            <p>Don't have an account?</p>

           <Link to="/register" className="register-button">
              Register
            </Link>
          </div>

        </div>

      </div>
    </>
  );
}

export default Login;