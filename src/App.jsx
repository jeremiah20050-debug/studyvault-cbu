import {
  Routes,
  Route,
  useNavigate,
  Navigate,
} from "react-router-dom";

import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

import StudyVaultLoader from "./components/StudyVaultLoader.jsx";

import AdminAdministrators from "./pages/AdminAdministrators";
import AdminAcademicStructure from "./pages/AdminAcademicStructure";
import AdminProfile from "./pages/AdminProfile";
import AdminProtectedRoute from "./components/AdminProtectedRoute";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUploadMaterials from "./pages/AdminUploadMaterials";
import AdminManageMaterials from "./pages/AdminManageMaterials";
import AdminLogin from "./pages/AdminLogin";
import Navbar from "./components/Navbar";
import Subscription from "./pages/Subscription";
import AdminRegister from "./pages/AdminRegister";
import AdminVerifyEmail from "./pages/AdminVerifyEmail";
import AdminForgotPassword from "./pages/AdminForgotPassword";
import AdminAnnouncements from "./pages/AdminAnnouncements";
import AdminStudents from "./pages/AdminStudents";
import AdminSettings from "./pages/AdminSettings";

import Schools from "./pages/Schools";
import Programs from "./pages/Programs";
import Courses from "./pages/Courses";
import Materials from "./pages/Materials";
import AdminPayments from "./pages/AdminPayments";

import CourseMaterials from "./pages/CourseMaterials";
import CourseMaterialContent from "./pages/CourseMaterialContent";

import Login from "./pages/Login";
import Payments from "./pages/Payments";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Help from "./pages/Help";
import AccountInformation from "./pages/AccountInformation";
import Settings from "./pages/Settings";

import "./App.css";


// =====================================
// STUDENT PROTECTED ROUTE
// =====================================

function ProtectedRoute({ children }) {
  const [accessStatus, setAccessStatus] = useState("loading");

  useEffect(() => {
    let mounted = true;

    const checkAccess = async () => {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          if (mounted) setAccessStatus("login");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select(`
            trial_used,
            trial_end_date,
            subscription_status,
            subscription_end_date
          `)
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) {
          console.error("PROFILE ACCESS CHECK ERROR:", profileError);

          if (mounted) setAccessStatus("error");
          return;
        }

        if (!profile) {
          if (mounted) setAccessStatus("login");
          return;
        }

        const now = Date.now();

        const trialEnd = profile.trial_end_date
          ? new Date(profile.trial_end_date).getTime()
          : 0;

        const trialActive =
          profile.trial_used === true &&
          profile.subscription_status === "trial" &&
          Number.isFinite(trialEnd) &&
          trialEnd > now;

        const subscriptionEnd = profile.subscription_end_date
          ? new Date(profile.subscription_end_date).getTime()
          : 0;

        const subscriptionActive =
          profile.subscription_status === "active" &&
          Number.isFinite(subscriptionEnd) &&
          subscriptionEnd > now;

        if (trialActive || subscriptionActive) {
          if (mounted) setAccessStatus("allowed");
          return;
        }

        if (mounted) setAccessStatus("denied");

      } catch (error) {
        console.error("ACCESS CHECK ERROR:", error);

        if (mounted) setAccessStatus("error");
      }
    };

    checkAccess();

    return () => {
      mounted = false;
    };
  }, []);

  if (accessStatus === "loading") {
    return <StudyVaultLoader />;
  }

  if (accessStatus === "login") {
    return <Navigate to="/login" replace />;
  }

  if (accessStatus === "denied") {
    return <Navigate to="/payments" replace />;
  }

  if (accessStatus === "error") {
    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: "12px",
          color: "#172d55",
        }}
      >
        <p>Unable to verify your subscription.</p>

        <button
          onClick={() => window.location.reload()}
          style={{
            padding: "10px 20px",
            background: "#36ad70",
            color: "#ffffff",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          Try Again
        </button>
      </div>
    );
  }

  return children;
}


// =====================================
// MAIN APP
// =====================================

function App() {
  const navigate = useNavigate();

  // STUDENT SESSION TIMEOUT
  useEffect(() => {
    const checkSession = () => {
      const loggedInUser =
        sessionStorage.getItem("studyvaultLoggedIn");

      const loginTime =
        sessionStorage.getItem("studyvaultLoginTime");

      if (!loggedInUser || !loginTime) return;

      const oneHour = 60 * 60 * 1000;
      const currentTime = Date.now();

      if (currentTime - Number(loginTime) >= oneHour) {
        sessionStorage.removeItem("studyvaultLoggedIn");
        sessionStorage.removeItem("studyvaultLoginTime");

        navigate("/login");
      }
    };

    checkSession();

    const sessionTimer = setInterval(checkSession, 60 * 1000);

    return () => clearInterval(sessionTimer);
  }, [navigate]);


  // =====================================
  // ROUTES
  // =====================================

  return (
    <Routes>

      {/* STUDENT ACADEMIC STRUCTURE */}

      <Route path="/schools" element={<Schools />} />

      <Route path="/programs" element={<Programs />} />

      <Route path="/courses" element={<Courses />} />


      {/* SUBSCRIPTION */}

      <Route
        path="/subscription"
        element={
          <>
            <Navbar />
            <Subscription />
          </>
        }
      />


      {/* ADMIN AUTHENTICATION */}

      <Route
        path="/admin-login"
        element={<AdminLogin />}
      />

      <Route
        path="/admin-register"
        element={<AdminRegister />}
      />

      <Route
        path="/admin-verify-email"
        element={<AdminVerifyEmail />}
      />

      <Route
        path="/admin-forgot-password"
        element={<AdminForgotPassword />}
      />


      {/* ADMIN DASHBOARD */}

      <Route
        path="/admin-dashboard"
        element={
          <AdminProtectedRoute requiredPermission="dashboard">
            <AdminDashboard />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/admin-upload-materials"
        element={
          <AdminProtectedRoute requiredPermission="upload_materials">
            <AdminUploadMaterials />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/admin-manage-materials"
        element={
          <AdminProtectedRoute requiredPermission="manage_materials">
            <AdminManageMaterials />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/admin-profile"
        element={
          <AdminProtectedRoute requiredPermission="profile">
            <AdminProfile />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/admin-administrators"
        element={
          <AdminProtectedRoute requiredPermission="administrators">
            <AdminAdministrators />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/admin-academic-structure"
        element={
          <AdminProtectedRoute requiredPermission="manage_schools">
            <AdminAcademicStructure />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/admin-payments"
        element={
          <AdminProtectedRoute requiredPermission="payments">
            <AdminPayments />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/admin-announcements"
        element={
          <AdminProtectedRoute requiredPermission="announcements">
            <AdminAnnouncements />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/admin-students"
        element={
          <AdminProtectedRoute requiredPermission="students">
            <AdminStudents />
          </AdminProtectedRoute>
        }
      />

      <Route
        path="/admin-settings"
        element={
          <AdminProtectedRoute requiredPermission="settings">
            <AdminSettings />
          </AdminProtectedRoute>
        }
      />


      {/* =====================================
          DYNAMIC STUDY MATERIAL ROUTES
          THESE WORK FOR ALL COURSES
      ===================================== */}

      <Route
        path="/materials"
        element={
          <ProtectedRoute>
            <Materials />
          </ProtectedRoute>
        }
      />

      {/* Course home: /materials/is212 */}

      <Route
        path="/materials/:courseCode"
        element={
          <ProtectedRoute>
            <CourseMaterials />
          </ProtectedRoute>
        }
      />

      {/* Category: /materials/is212/notes */}

      <Route
        path="/materials/:courseCode/:type"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />

      {/* Intake: /materials/is212/tests/2018-2019 */}

      <Route
        path="/materials/:courseCode/:type/:intake"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />


      {/* STUDENT AUTHENTICATION */}

      <Route
        path="/register"
        element={<Register />}
      />

      <Route
        path="/verify-email"
        element={<VerifyEmail />}
      />

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />

      <Route
        path="/reset-password"
        element={<ResetPassword />}
      />


      {/* HELP */}

      <Route
        path="/help"
        element={
          <>
            <Navbar />
            <Help />
          </>
        }
      />


      {/* STUDENT PROFILE */}

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <>
              <Navbar />
              <AccountInformation />
            </>
          </ProtectedRoute>
        }
      />


      {/* STUDENT SETTINGS */}

      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <>
              <Navbar />
              <Settings />
            </>
          </ProtectedRoute>
        }
      />


      {/* PAYMENTS */}

      <Route
        path="/payments"
        element={
          <>
            <Navbar />
            <Payments />
          </>
        }
      />


      {/* =====================================
          HOME PAGE
      ===================================== */}

      <Route
        path="*"
        element={
          <div className="website">

            <Navbar />

            <section className="hero">
              <div className="hero-content">

                <p className="hero-small-text">
                  THE best website for studying
                </p>

                <h1>
                  STUDY<span>VAULT</span>
                </h1>

                <p className="hero-description">
                  Access quality study materials, past papers
                  and resources anytime, anywhere.
                </p>

                <button
                  className="explore-button"
                  onClick={() => window.location.href = "/schools"}
                >
                  Explore Materials →
                </button>

              </div>

              <div className="hero-student">
                <img
                  src="/A_young_woman_with_glasses_and_a_ponytail_is_holding_a_stack_of_books-removebg-preview.png"
                  alt="Student holding books"
                />
              </div>
            </section>


            {/* FEATURES */}

            <section className="features">

              <div className="feature-card">
                <h2>Study Materials</h2>
                <p>Get lecture notes, past papers and more.</p>
              </div>

              <div className="feature-card">
                <h2>All Schools</h2>
                <p>Explore CBU schools in one place.</p>
              </div>

              <div className="feature-card">
                <h2>Online Courses</h2>
                <p>Learn at your own pace.</p>
              </div>

              <div className="feature-card">
                <h2>Affordable Access</h2>
                <p>Only K50 for premium content.</p>
              </div>

            </section>


            {/* POPULAR MATERIALS */}

            <section className="popular-materials">

              <div className="section-heading">

                <p>EXPLORE OUR RESOURCES</p>

                <h2>Popular Study Materials</h2>

                <span>
                  Find the study resources you need to prepare,
                  learn and succeed.
                </span>

              </div>

              <div className="material-grid">

                <div className="material-card">
                  <h3>Lecture Notes</h3>
                  <p>Access course notes and learning materials.</p>

                  <a
                    href="/schools?resource=materials"
                    className="material-button"
                  >
                    View Materials →
                  </a>
                </div>

                <div className="material-card">
                  <h3>Past Papers</h3>
                  <p>Practice with previous examination papers.</p>

                  <a
                    href="/schools?resource=past-papers"
                    className="material-button"
                  >
                    View Past Papers →
                  </a>
                </div>

                <div className="material-card">
                  <h3>Exam Papers</h3>
                  <p>Prepare yourself with available exam resources.</p>

                  <a
                    href="/schools?resource=exam-papers"
                    className="material-button"
                  >
                    View Exam Papers →
                  </a>
                </div>

              </div>

            </section>


            {/* WHY STUDYVAULT */}

            <section className="why-studyvault">

              <div className="why-content">

                <p className="section-label">
                  WHY STUDYVAULT?
                </p>

                <h2>
                  Everything you need to study smarter.
                </h2>

                <p className="why-description">
                  StudyVault brings your academic resources together
                  in one convenient place, helping you spend less time
                  searching and more time learning.
                </p>

                <div className="why-features">

                  <div>
                    <h3>01</h3>
                    <h4>Easy Access</h4>
                    <p>Find your study materials quickly and easily.</p>
                  </div>

                  <div>
                    <h3>02</h3>
                    <h4>Quality Resources</h4>
                    <p>Access useful academic materials for your courses.</p>
                  </div>

                  <div>
                    <h3>03</h3>
                    <h4>Study Anywhere</h4>
                    <p>
                      Access your resources whenever and wherever
                      you need them.
                    </p>
                  </div>

                </div>

              </div>

            </section>


            {/* FOOTER */}

            <footer className="footer">

              <div className="footer-content">

                <div>
                  <h2>StudyVault CBU</h2>
                  <p>Your platform for quality academic study materials.</p>
                </div>

                <div className="footer-links">
                  <a href="/">Home</a>
                  <a href="/schools">Schools</a>
                  <a href="/courses">Courses</a>
                  <a href="/materials">Materials</a>
                </div>

              </div>

              <div className="footer-bottom">
                © 2026 StudyVault CBU. All rights reserved.
              </div>

            </footer>

          </div>
        }
      />

    </Routes>
  );
}

export default App;