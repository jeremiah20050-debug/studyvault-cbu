import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import LoginLoading from "../components/LoginLoading";
import "./AdminLogin.css";

function AdminLogin() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    phoneNumber: "",
    specialCode: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "phoneNumber") {
      setFormData((prev) => ({
        ...prev,
        phoneNumber: value.replace(/\D/g, "").slice(0, 10),
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (loading) return;

    setMessage("");

    if (!/^\d{10}$/.test(formData.phoneNumber)) {
      setMessage("Phone number must contain exactly 10 digits.");
      return;
    }

    if (!formData.specialCode || !formData.password) {
      setMessage("Please fill in all fields.");
      return;
    }

    setLoading(true);

    const loginStartedAt = Date.now();
    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-login",
        {
          body: {
            phoneNumber: formData.phoneNumber,
            specialCode: formData.specialCode,
            password: formData.password,
          },
        }
      );

      if (error) {
        let errorMessage =
          data?.error || error.message || "Login failed.";

        if (error.context) {
          try {
            const responseData = await error.context.json();

            if (responseData?.error) {
              errorMessage = responseData.error;
            }
          } catch {
            // Keep existing error message.
          }
        }

        throw new Error(errorMessage);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (!data?.session || !data?.admin) {
        throw new Error("Invalid login response from server.");
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });

      if (sessionError) throw sessionError;

      const administrator = {
        ...data.admin,
        role: data.admin.role,
        roles: Array.isArray(data.admin.roles)
          ? data.admin.roles
          : [],
      };

      sessionStorage.setItem(
        "studyvaultAdmin",
        JSON.stringify(administrator)
      );

      const elapsed = Date.now() - loginStartedAt;
      const remaining = Math.max(0, 10000 - elapsed);

      await new Promise((resolve) => setTimeout(resolve, remaining));

      navigate("/admin-dashboard");

    } catch (error) {
      console.error("Administrator login error:", error);

      setLoading(false);

      setMessage(error.message || "Login failed. Please try again.");
    }
  };

  return (
    <>
      {loading && <LoginLoading />}

      <div className="admin-login-page">
        <div className="admin-login-card">

          <div className="admin-logo">
            <img src="/studyvault-logo.png" alt="StudyVault Logo" />

            <div className="admin-logo-text">
              <h1>STUDYVAULT</h1>
              <span>CBU</span>
            </div>
          </div>

          <div className="admin-heading">
            <h2>Admin Login</h2>
            <p>Sign in to your administrator account</p>
          </div>

          <form onSubmit={handleLogin}>

            <div className="admin-input-group floating-field">
              <input
                type="tel"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                placeholder=" "
                inputMode="numeric"
                maxLength={10}
                required
              />
              <label>Phone Number</label>
            </div>

            <div className="admin-input-group floating-field">
              <input
                type="password"
                name="specialCode"
                value={formData.specialCode}
                onChange={handleChange}
                placeholder=" "
                required
              />
              <label>Special Admin Code</label>
            </div>

            <div className="admin-input-group floating-field">
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder=" "
                required
              />
              <label>Password</label>
            </div>

            <div className="admin-forgot-password">
              <Link to="/admin-forgot-password">
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="admin-register-button"
            >
              Login as Admin
            </button>

            <div className="admin-register-link">
              <p>
                Don't have an account?{" "}
                <Link to="/admin-register">Register</Link>
              </p>
            </div>

          </form>

          {message && (
            <div className="admin-message">
              {message}
            </div>
          )}

          <div className="admin-footer">
            <span>StudyVault-CBU</span>
            <small>Knowledge • Service • Technology</small>
          </div>

        </div>
      </div>
    </>
  );
}

export default AdminLogin;