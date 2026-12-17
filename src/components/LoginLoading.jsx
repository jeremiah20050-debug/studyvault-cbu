import "./LoginLoading.css";

function LoginLoading() {
  return (
    <div className="studyvault-loading-overlay">
      <div className="studyvault-loader">
        <span></span>
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  );
}

export default LoginLoading;