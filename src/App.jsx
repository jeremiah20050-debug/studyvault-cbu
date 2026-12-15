import {
  Routes,
  Route,
  useNavigate,
  Navigate,
} from "react-router-dom";

import { useEffect, useState } from "react";
import AdminAdministrators from "./pages/AdminAdministrators";
import { supabase } from "./supabaseClient";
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

import IS110Materials from "./pages/IS110Materials";
import Schools from "./pages/Schools";
import Programs from "./pages/Programs";
import Courses from "./pages/Courses";
import Materials from "./pages/Materials";
import AdminPayments from "./pages/AdminPayments";

import IS110Intake from "./pages/IS110Intake";
import IS110Tests from "./pages/IS110Tests";
import IS110Tests2018 from "./pages/IS110Tests2018";
import IS110Videos from "./pages/IS110Videos";
import IS110Notes from "./pages/IS110Notes";
import IS110OtherMaterials from "./pages/IS110OtherMaterials";
import IS110Exams from "./pages/IS110Exams";
import IS110Exams2018 from "./pages/IS110Exams2018";

import IS130Materials from "./pages/IS130Materials";
import IS130Notes from "./pages/IS130Notes";
import IS130Videos from "./pages/IS130Videos";
import IS130OtherMaterials from "./pages/IS130OtherMaterials";
import IS130Tests from "./pages/IS130Tests";
import IS130TestsIntake from "./pages/IS130TestsIntake";
import IS130Exams from "./pages/IS130Exams";
import IS130ExamsIntake from "./pages/IS130ExamsIntake";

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
        // CHECK SUPABASE AUTHENTICATION
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          if (mounted) {
            setAccessStatus("login");
          }
          return;
        }

        // GET THE LATEST STUDENT PROFILE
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

          if (mounted) {
            setAccessStatus("error");
          }
          return;
        }

        if (!profile) {
          if (mounted) {
            setAccessStatus("login");
          }
          return;
        }

        const now = Date.now();

        // CHECK THREE-DAY FREE TRIAL
        const trialEnd = profile.trial_end_date
          ? new Date(profile.trial_end_date).getTime()
          : 0;

        const trialActive =
          profile.trial_used === true &&
          profile.subscription_status === "trial" &&
          Number.isFinite(trialEnd) &&
          trialEnd > now;

        // CHECK PAID SUBSCRIPTION
        const subscriptionEnd = profile.subscription_end_date
          ? new Date(profile.subscription_end_date).getTime()
          : 0;

        const subscriptionActive =
          profile.subscription_status === "active" &&
          Number.isFinite(subscriptionEnd) &&
          subscriptionEnd > now;

        // ALLOW ACCESS
        if (trialActive || subscriptionActive) {
          if (mounted) {
            setAccessStatus("allowed");
          }
          return;
        }

        // NO ACTIVE SUBSCRIPTION
        if (mounted) {
          setAccessStatus("denied");
        }

      } catch (error) {
        console.error("ACCESS CHECK ERROR:", error);

        if (mounted) {
          setAccessStatus("error");
        }
      }
    };

    checkAccess();

    return () => {
      mounted = false;
    };
  }, []);

  // CHECKING ACCESS
  if (accessStatus === "loading") {
    return (
      <div style={{
        minHeight: "60vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        color: "#172d55",
        fontSize: "16px",
      }}>
        Checking your subscription...
      </div>
    );
  }

  // NOT LOGGED IN
  if (accessStatus === "login") {
    return <Navigate to="/login" replace />;
  }

  // SUBSCRIPTION EXPIRED OR NOT ACTIVE
  if (accessStatus === "denied") {
    return <Navigate to="/payments" replace />;
  }

  // PROFILE CHECK FAILED
  if (accessStatus === "error") {
    return (
      <div style={{
        minHeight: "60vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        gap: "12px",
        color: "#172d55",
      }}>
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

  // ACCESS GRANTED
  return children;
}


// =====================================
// MAIN APP
// =====================================

function App() {

  const navigate = useNavigate();

  // =====================================
  // STUDENT SESSION TIMEOUT
  // =====================================

  useEffect(() => {

    const checkSession = () => {

      const loggedInUser =
        sessionStorage.getItem("studyvaultLoggedIn");

      const loginTime =
        sessionStorage.getItem("studyvaultLoginTime");

      if (!loggedInUser || !loginTime) {
        return;
      }

      const oneHour = 60 * 60 * 1000;

      const currentTime = Date.now();

      if (currentTime - Number(loginTime) >= oneHour) {

        sessionStorage.removeItem("studyvaultLoggedIn");

        sessionStorage.removeItem("studyvaultLoginTime");

        navigate("/login");

      }

    };

    checkSession();

    const sessionTimer = setInterval(
      checkSession,
      60 * 1000
    );

    return () => clearInterval(sessionTimer);

  }, [navigate]);


  // =====================================
  // ROUTES
  // =====================================

  return (

    <Routes>

      {/* =========================
          SCHOOLS
      ========================= */}

      <Route
        path="/schools"
        element={<Schools />}
      />


      {/* =========================
          PROGRAMS
      ========================= */}

      <Route
        path="/programs"
        element={<Programs />}
      />

      <Route
        path="/subscription"
        element={
          <>
            <Navbar />
            <Subscription />
          </>
        }
      />

      <Route
        path="/admin-forgot-password"
        element={<AdminForgotPassword />}
      />


      {/* =========================
          COURSES
      ========================= */}

      <Route
        path="/courses"
        element={<Courses />}
      />


      {/* =========================
          ADMIN LOGIN
      ========================= */}

      <Route
        path="/admin-login"
        element={<AdminLogin />}
      />


      {/* =========================
          ADMIN DASHBOARD
          ALL ACTIVE ADMINS
      ========================= */}

      <Route
        path="/admin-dashboard"
        element={
          <AdminProtectedRoute requiredPermission="dashboard">
            <AdminDashboard />
          </AdminProtectedRoute>
        }
      />


      {/* =========================
          ADMIN UPLOAD MATERIALS
          CONTENT MANAGER / ACADEMIC MANAGER / ADMIN / OWNER
      ========================= */}

      <Route
        path="/admin-upload-materials"
        element={
          <AdminProtectedRoute requiredPermission="upload_materials">
            <AdminUploadMaterials />
          </AdminProtectedRoute>
        }
      />


      {/* =========================
          ADMIN MANAGE MATERIALS
          CONTENT MANAGER / ACADEMIC MANAGER / ADMIN / OWNER
      ========================= */}

      <Route
        path="/admin-manage-materials"
        element={
          <AdminProtectedRoute requiredPermission="manage_materials">
            <AdminManageMaterials />
          </AdminProtectedRoute>
        }
      />


      {/* =========================
          ADMIN PROFILE
          ALL ACTIVE ADMINS
      ========================= */}

      <Route
        path="/admin-profile"
        element={
          <AdminProtectedRoute requiredPermission="profile">
            <AdminProfile />
          </AdminProtectedRoute>
        }
      />


      {/* =========================
          ADMINISTRATORS
          OWNER ONLY
      ========================= */}

      <Route
        path="/admin-administrators"
        element={
          <AdminProtectedRoute requiredPermission="administrators">
            <AdminAdministrators />
          </AdminProtectedRoute>
        }
      />


      {/* =========================
          ALL MATERIALS
      ========================= */}

            <Route
        path="/materials"
        element={
          <ProtectedRoute>
            <Materials />
          </ProtectedRoute>
        }
      />


      {/* =========================
          IS110
      ========================= */}

            <Route
        path="/materials/is110"
        element={
          <ProtectedRoute>
            <IS110Materials />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is110/2018-2019"
        element={
          <ProtectedRoute>
            <IS110Intake />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is110/tests"
        element={
          <ProtectedRoute>
            <IS110Tests />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is110/tests/2018-2019"
        element={
          <ProtectedRoute>
            <IS110Tests2018 />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is110/notes"
        element={
          <ProtectedRoute>
            <IS110Notes />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is110/videos"
        element={
          <ProtectedRoute>
            <IS110Videos />
          </ProtectedRoute>
        }
      />


      {/* =========================
          ADMIN PAYMENTS
          FINANCE MANAGER / ADMIN / OWNER
      ========================= */}

      <Route
        path="/admin-payments"
        element={
          <AdminProtectedRoute requiredPermission="payments">
            <AdminPayments />
          </AdminProtectedRoute>
        }
      />


      {/* =========================
          ADMIN ANNOUNCEMENTS
          MODERATOR / ADMIN / OWNER
      ========================= */}

      <Route
        path="/admin-announcements"
        element={
          <AdminProtectedRoute requiredPermission="announcements">
            <AdminAnnouncements />
          </AdminProtectedRoute>
        }
      />


      {/* =========================
          ADMIN STUDENTS
          SUPPORT / ACADEMIC MANAGER / ADMIN / OWNER
      ========================= */}

      <Route
        path="/admin-students"
        element={
          <AdminProtectedRoute requiredPermission="students">
            <AdminStudents />
          </AdminProtectedRoute>
        }
      />


      {/* =========================
          ADMIN SETTINGS
          ADMIN / OWNER
      ========================= */}

      <Route
        path="/admin-settings"
        element={
          <AdminProtectedRoute requiredPermission="settings">
            <AdminSettings />
          </AdminProtectedRoute>
        }
      />


      {/* =========================
          IS110 OTHER MATERIALS
      ========================= */}

      <Route
        path="/materials/is110/other"
        element={
          <ProtectedRoute>
            <IS110OtherMaterials />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is110/exams"
        element={
          <ProtectedRoute>
            <IS110Exams />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is110/exams/:intake"
        element={
          <ProtectedRoute>
            <IS110Exams2018 />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is110/tests/:intake"
        element={
          <ProtectedRoute>
            <IS110Tests2018 />
          </ProtectedRoute>
        }
      />


      {/* =========================
          IS130
      ========================= */}

      <Route
        path="/materials/is130"
        element={
          <ProtectedRoute>
            <CourseMaterials />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is130/notes"
        element={
          <ProtectedRoute>
            <IS130Notes />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is130/videos"
        element={
          <ProtectedRoute>
            <IS130Videos />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is130/other"
        element={
          <ProtectedRoute>
            <IS130OtherMaterials />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is130/tests"
        element={
          <ProtectedRoute>
            <IS130Tests />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is130/tests/:intake"
        element={
          <ProtectedRoute>
            <IS130TestsIntake />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is130/exams"
        element={
          <ProtectedRoute>
            <IS130Exams />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is130/exams/:intake"
        element={
          <ProtectedRoute>
            <IS130ExamsIntake />
          </ProtectedRoute>
        }
      />


      {/* =========================
          OTHER COURSE MATERIALS
      ========================= */}

      <Route
        path="/materials/bit140/:type"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/bit250/:type"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is212/:type"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is230/:type"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/is260/:type"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/bs224/:type"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/bs140/:type"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/bs153/:type"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/bs151/:type"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/bs120/:type"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />


      {/* =========================
          GENERAL COURSE ROUTES
      ========================= */}

      <Route
        path="/materials/:courseCode"
        element={
          <ProtectedRoute>
            <CourseMaterials />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/:courseCode/:type"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />

      <Route
        path="/materials/:courseCode/:type/:intake"
        element={
          <ProtectedRoute>
            <CourseMaterialContent />
          </ProtectedRoute>
        }
      />


      {/* =========================
          REGISTER
      ========================= */}

      <Route
        path="/register"
        element={<Register />}
      />

      <Route
        path="/verify-email"
        element={<VerifyEmail />}
      />


      {/* =========================
          LOGIN
      ========================= */}

      <Route
        path="/login"
        element={<Login />}
      />


      {/* =========================
          FORGOT PASSWORD
      ========================= */}

      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />

      <Route
        path="/reset-password"
        element={<ResetPassword />}
      />


      {/* =========================
          ADMIN REGISTRATION
      ========================= */}

      <Route
        path="/admin-register"
        element={<AdminRegister />}
      />

      <Route
        path="/admin-verify-email"
        element={<AdminVerifyEmail />}
      />


      {/* =========================
          HELP
      ========================= */}

      <Route
        path="/help"
        element={
          <>
            <Navbar />
            <Help />
          </>
        }
      />


      {/* =========================
          ACCOUNT INFORMATION
      ========================= */}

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


      {/* =========================
          STUDENT SETTINGS
      ========================= */}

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


      {/* =========================
          STUDENT PAYMENTS
          NOT PROTECTED
      ========================= */}

      <Route
        path="/payments"
        element={
          <>
            <Navbar />
            <Payments />
          </>
        }
      />


      {/* =========================
          HOME PAGE
      ========================= */}

      <Route
        path="*"
        element={

          <div className="website">

            <Navbar />

            {/* HERO SECTION */}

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
                  onClick={() =>
                    window.location.href = "/schools"
                  }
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


            {/* FEATURE CARDS */}

            <section className="features">

              <div className="feature-card">

                <h2>Study Materials</h2>

                <p>
                  Get lecture notes, past papers and more.
                </p>

              </div>

              <div className="feature-card">

                <h2>All Schools</h2>

                <p>
                  Explore CBU schools in one place.
                </p>

              </div>

              <div className="feature-card">

                <h2>Online Courses</h2>

                <p>
                  Learn at your own pace.
                </p>

              </div>

              <div className="feature-card">

                <h2>Affordable Access</h2>

                <p>
                  Only K50 for premium content.
                </p>

              </div>

            </section>


            {/* POPULAR STUDY MATERIALS */}

            <section className="popular-materials">

              <div className="section-heading">

                <p>EXPLORE OUR RESOURCES</p>

                <h2>
                  Popular Study Materials
                </h2>

                <span>
                  Find the study resources you need to prepare,
                  learn and succeed.
                </span>

              </div>

              <div className="material-grid">

                <div className="material-card">

                  <h3>Lecture Notes</h3>

                  <p>
                    Access course notes and learning materials.
                  </p>

                  <a
                    href="/schools?resource=materials"
                    className="material-button"
                  >
                    View Materials →
                  </a>

                </div>

                <div className="material-card">

                  <h3>Past Papers</h3>

                  <p>
                    Practice with previous examination papers.
                  </p>

                  <a
                    href="/schools?resource=past-papers"
                    className="material-button"
                  >
                    View Past Papers →
                  </a>

                </div>

                <div className="material-card">

                  <h3>Exam Papers</h3>

                  <p>
                    Prepare yourself with available exam resources.
                  </p>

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

                    <p>
                      Find your study materials quickly and easily.
                    </p>

                  </div>

                  <div>

                    <h3>02</h3>

                    <h4>Quality Resources</h4>

                    <p>
                      Access useful academic materials for your courses.
                    </p>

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

                  <h2>
                    StudyVault CBU
                  </h2>

                  <p>
                    Your platform for quality academic study materials.
                  </p>

                </div>

                <div className="footer-links">

                  <a href="/">
                    Home
                  </a>

                  <a href="/schools">
                    Schools
                  </a>

                  <a href="/courses">
                    Courses
                  </a>

                  <a href="/materials">
                    Materials
                  </a>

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