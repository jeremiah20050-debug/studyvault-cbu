import React, { useState } from "react";
import { supabase } from "../supabaseClient";
import "./AdminRegister.css";

function AdminRegister() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
    specialCode: "",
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

  const handleRegister = async (e) => {
    e.preventDefault();
    setMessage("");

    if (
      !formData.fullName.trim() ||
      !formData.email.trim() ||
      !formData.phoneNumber ||
      !formData.password ||
      !formData.confirmPassword ||
      !formData.specialCode
    ) {
      setMessage("Please fill in all fields.");
      return;
    }

    const cleanEmail = formData.email.trim().toLowerCase();

    const emailPattern = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

    if (!emailPattern.test(cleanEmail)) {
      setMessage("Please use a valid Gmail address ending in @gmail.com.");
      return;
    }

    if (!/^\d{10}$/.test(formData.phoneNumber)) {
      setMessage("Phone number must contain exactly 10 digits.");
      return;
    }

    const passwordPattern =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

    if (!passwordPattern.test(formData.password)) {
      setMessage(
        "Password must contain at least 8 characters, an uppercase letter, a lowercase letter, a number and a special character."
      );
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-register",
        {
          body: {
            fullName: formData.fullName.trim(),
            email: cleanEmail,
            phoneNumber: formData.phoneNumber,
            password: formData.password,
            confirmPassword: formData.confirmPassword,
            specialCode: formData.specialCode,
          },
        }
      );

if (error || data?.error) {
  let errorMessage =
    data?.error ||
    error?.message ||
    "Registration failed. Please try again.";

  // Extract the actual Edge Function error.
  if (error?.context) {
    try {
      const responseData = await error.context.json();

      if (responseData?.error) {
        errorMessage = responseData.error;
      }
    } catch {
      // Keep the existing error message.
    }
  }

  throw new Error(errorMessage);
}

// Save the email temporarily for the verification page.
sessionStorage.setItem("studyvaultPendingAdminEmail", cleanEmail);

// Redirect to admin email verification.
window.location.href = "/admin-verify-email";

} catch (error) {
  setMessage(error.message || "Something went wrong. Please try again.");
} finally {
  setLoading(false);
}
};
  return (
    <div className="admin-register-page">
      <div className="admin-register-card">

        <div className="admin-logo">
          <img src="/studyvault-logo.png" alt="StudyVault Logo" />
          <div className="admin-logo-text">
            <h1>STUDYVAULT</h1>
            <span>CBU</span>
          </div>
        </div>

        <div className="admin-heading">
          <h2>Admin Registration</h2>
          <p>Create an administrator account</p>
        </div>

        <form onSubmit={handleRegister}>

          <div className="admin-input-group floating-field">
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              placeholder=" "
              required
            />
            <label>Full Name</label>
          </div>

          <div className="admin-input-group floating-field">
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder=" "
              required
            />
            <label>Email Address</label>
          </div>

          <div className="admin-input-row">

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

          </div>

          <div className="admin-input-row">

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

            <div className="admin-input-group floating-field">
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder=" "
                required
              />
              <label>Confirm Password</label>
            </div>

          </div>

          <button
            type="submit"
            disabled={loading}
            className="admin-register-button"
          >
            {loading ? "Sending Verification Code..." : "Register Admin"}
          </button>

        </form>

        {message && (
          <div className="admin-message">{message}</div>
        )}

        <p className="admin-login-text">
            Already have an account?{" "}
            <a href="/admin-login" className="admin-login-link">
                Login
            </a>
            </p>

        <div className="admin-footer">
          <span>StudyVault-CBU</span>
          <small>Knowledge • Service • Technology</small>
        </div>

      </div>
    </div>
  );
}

export default AdminRegister;