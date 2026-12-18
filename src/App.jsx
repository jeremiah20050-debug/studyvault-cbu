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
import StudyTimetable from "./pages/StudyTimetable";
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

      <Route path="/schools" element={<Schools />} />
      <Route path="/programs" element={<Programs />} />
      <Route path="/courses" element={<Courses />} />

      <Route
        path="/subscription"
        element={
          <>
            <Navbar />
            <Subscription />
          </>
        }
      />

      <Route path="/admin-login" element={<AdminLogin />} />
      <Route path="/admin-register" element={<AdminRegister />} />
      <Route path="/admin-verify-email" element={<AdminVerifyEmail />} />
      <Route path="/admin-forgot-password" element={<AdminForgotPassword />} />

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
          path="/study-timetable"
          element={
            <ProtectedRoute>
              <>
                <Navbar />
                <StudyTimetable />
              </>
            </ProtectedRoute>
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

      <Route path="/materials" element={<Materials />} />

      <Route path="/materials/:courseCode" element={<CourseMaterials />} />

      <Route
        path="/materials/:courseCode/:type"
        element={<CourseMaterialContent />}
      />

      <Route
        path="/materials/:courseCode/:type/:intake"
        element={<CourseMaterialContent />}
      />

      <Route path="/register" element={<Register />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route
        path="/help"
        element={
          <>
            <Navbar />
            <Help />
          </>
        }
      />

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

            {/* HERO */}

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
                  onClick={() => navigate("/schools")}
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
                  <a href="/schools?resource=materials" className="material-button">
                    View Materials →
                  </a>
                </div>

                <div className="material-card">
                  <h3>Past Papers</h3>
                  <p>Practice with previous examination papers.</p>
                  <a href="/schools?resource=past-papers" className="material-button">
                    View Past Papers →
                  </a>
                </div>

                <div className="material-card">
                  <h3>Exam Papers</h3>
                  <p>Prepare yourself with available exam resources.</p>
                  <a href="/schools?resource=exam-papers" className="material-button">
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


            {/* NEW SECTION: ACADEMIC ORGANISATION */}

            <section className="sv-advert-section">
              <div className="sv-advert-heading">
                <span>YOUR ACADEMIC WORLD</span>
                <h2>Everything Organised in One Place</h2>
                <p>
                  StudyVault makes it easier to find academic resources
                  by organising learning materials around your CBU
                  academic structure.
                </p>
              </div>

              <div className="sv-advert-grid">

                <div className="sv-advert-card">
                  <div className="sv-advert-icon">🏫</div>
                  <h3>Explore Schools</h3>
                  <p>
                    Discover academic schools and explore the
                    different areas of study available.
                  </p>
                </div>

                <div className="sv-advert-card">
                  <div className="sv-advert-icon">🎓</div>
                  <h3>Find Programmes</h3>
                  <p>
                    Explore programmes and find resources
                    relevant to your academic journey.
                  </p>
                </div>

                <div className="sv-advert-card">
                  <div className="sv-advert-icon">📘</div>
                  <h3>Browse Courses</h3>
                  <p>
                    Find individual courses and the learning
                    resources available for each course.
                  </p>
                </div>

              </div>
            </section>


            {/* NEW SECTION: LEARNING RESOURCES */}

            <section className="sv-resources-section">
              <div className="sv-advert-heading">
                <span>YOUR LEARNING TOOLKIT</span>
                <h2>Resources to Support Your Success</h2>
                <p>
                  Make your academic preparation easier with
                  different types of learning resources.
                </p>
              </div>

              <div className="sv-resources-grid">

                <div className="sv-resource-card">
                  <span>📚</span>
                  <h3>Lecture Notes</h3>
                  <p>
                    Strengthen your understanding of course topics
                    with useful learning notes.
                  </p>
                </div>

                <div className="sv-resource-card">
                  <span>📝</span>
                  <h3>Tests & Quizzes</h3>
                  <p>
                    Practise your knowledge and prepare for
                    continuous assessment activities.
                  </p>
                </div>

                <div className="sv-resource-card">
                  <span>📄</span>
                  <h3>Past Papers</h3>
                  <p>
                    Familiarise yourself with different academic
                    questions and examination formats.
                  </p>
                </div>

                <div className="sv-resource-card">
                  <span>🎥</span>
                  <h3>Learning Videos</h3>
                  <p>
                    Support your studies with additional
                    visual learning resources.
                  </p>
                </div>

              </div>
            </section>


            {/* NEW SECTION: AFFORDABLE ACCESS */}

            <section className="sv-pricing-section">

              <div className="sv-advert-heading">
                <span>STUDENT-FRIENDLY PRICING</span>
                <h2>Affordable Plans for Your Studies</h2>
                <p>
                  Start with a free trial and choose an access plan
                  that suits your academic needs.
                </p>
              </div>

              <div className="sv-pricing-grid">

                <div className="sv-price-card">
                  <div className="sv-price-icon">🎁</div>
                  <h3>Free Trial</h3>
                  <h2>3 Days</h2>
                  <p>
                    New students can explore StudyVault
                    with a three-day free trial.
                  </p>
                </div>

                <div className="sv-price-card sv-price-featured">
                  <div className="sv-price-icon">📅</div>
                  <h3>Monthly Access</h3>
                  <h2>K50</h2>
                  <p>
                    Enjoy 30 days of access to StudyVault
                    academic resources.
                  </p>
                </div>

                <div className="sv-price-card">
                  <div className="sv-price-icon">🎓</div>
                  <h3>Semester Access</h3>
                  <h2>K250</h2>
                  <p>
                    Enjoy six months of access to your
                    academic learning resources.
                  </p>
                </div>

              </div>

            </section>


            {/* NEW SECTION: STUDY ANYWHERE */}

            <section className="sv-anywhere-section">

              <div className="sv-anywhere-content">
                <span>LEARNING WITHOUT LIMITS</span>

                <h2>
                  Your Learning Resources, Wherever You Are
                </h2>

                <p>
                  Whether you are in your room, at the library,
                  on campus or travelling, StudyVault helps you
                  access your academic resources using your
                  internet-connected device.
                </p>

                <div className="sv-benefits">
                  <p>✓ Convenient online access</p>
                  <p>✓ Designed for student learning</p>
                  <p>✓ Access from different devices</p>
                  <p>✓ Academic resources in one place</p>
                </div>
              </div>

              <div className="sv-anywhere-visual">
                <div className="sv-device">
                  <div className="sv-device-logo">SV</div>
                  <h3>STUDYVAULT</h3>
                  <p>Learn. Prepare. Succeed.</p>
                  <div className="sv-device-line"></div>
                  <div className="sv-device-line short"></div>
                  <div className="sv-device-line"></div>
                </div>
              </div>

            </section>


            {/* NEW SECTION: FINAL MESSAGE */}

            <section className="sv-final-section">
              <div>
                <span>YOUR ACADEMIC JOURNEY STARTS HERE</span>
                <h2>Prepare Today. Succeed Tomorrow.</h2>
                <p>
                  Your academic journey deserves the right resources.
                  Make StudyVault part of your learning experience
                  and take another step towards your educational goals.
                </p>
              </div>

              <div className="sv-final-icon">🎓</div>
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