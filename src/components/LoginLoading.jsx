import React from "react";
import "./LoginLoading.css";

function LoginLoading() {
  return (
    <div className="studyvault-loading-overlay">
      <div className="studyvault-loading-content">

        <img
          src="/studyvault-logo.png"
          alt="StudyVault Logo"
          className="studyvault-loading-logo"
        />

        <h2>STUDYVAULT</h2>

        <p className="studyvault-loading-subtitle">
          CBU STUDENT PORTAL
        </p>

        <div className="studyvault-loader"></div>

        <h3>Authenticating your account</h3>

        <p className="studyvault-loading-message">
          Please wait while we prepare your dashboard.
        </p>

        <div className="studyvault-progress">
          <div className="studyvault-progress-bar"></div>
        </div>

        <div className="studyvault-loading-dots">
          <span></span>
          <span></span>
          <span></span>
        </div>

        <small>Knowledge • Service • Technology</small>

      </div>
    </div>
  );
}

export default LoginLoading;