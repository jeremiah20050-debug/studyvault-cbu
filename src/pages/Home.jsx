import "./Home.css";

function Home() {
  return (
    <div className="home-page">

      {/* TOP CONTACT BAR */}
      <div className="top-bar">
        <div className="top-brand">⌂ Studyvault-CBU</div>

        <div className="top-phone">
          ☎ +260 771-179-560
        </div>

        <div className="top-links">
          <span>Facebook</span>
          <span>Twitter</span>
          <a href="#">Help</a>
        </div>
      </div>

      {/* MAIN NAVIGATION */}
      <nav className="home-navbar">

        <div className="home-logo">
          <img src="/studyvault-logo.png" alt="StudyVault Logo" />
          <h1>STUDYVAULT</h1>
        </div>

        <div className="home-nav-links">
          <a href="/">HOME</a>
          <a href="/about">About Us</a>
          <a href="/register">Register</a>
          <a href="/login">Login</a>
        </div>

      </nav>

      {/* HERO SECTION */}
      <section className="home-hero">

        <div className="hero-content">

          <h3>The Best Website for Studying</h3>

          <h1>
            STUDY
            <span>VAULT</span>
          </h1>

          <p>
            Your academic journey, your resources, your success.
            Everything you need to prepare for your studies at CBU.
          </p>

        </div>

        <img
          src="/A_young_woman_with_glasses_and_a_ponytail_is_holding_a_stack_of_books-removebg-preview.png"
          alt="Student holding books"
          className="hero-student"
        />

      </section>

      {/* FEATURE CARDS */}
      <section className="home-features">

        <div className="feature-card">
          <h2>📚 Study Materials</h2>
          <p>
            Access lecture notes, videos, tests, past papers
            and other learning materials.
          </p>
        </div>

        <div className="feature-card">
          <h2>🎓 Courses</h2>
          <p>
            Find your courses and explore the study materials
            available for each course.
          </p>
        </div>

        <div className="feature-card">
          <h2>🚀 Learn & Prepare</h2>
          <p>
            Prepare for your tests and examinations with useful
            resources all in one place.
          </p>
        </div>

      </section>

      {/* STUDYVAULT PROMOTION */}
      <section className="home-promotion">

        <h2>Everything You Need to Succeed at CBU</h2>

        <p>
          StudyVault CBU brings your academic resources together
          in one convenient place. Spend less time searching for
          materials and more time preparing for your success.
        </p>

        <div className="home-promotion-grid">

          <div className="home-promotion-card">
            <h3>📖 Access Learning Resources</h3>
            <p>
              Find lecture notes, past papers, tests, videos
              and other useful academic resources organised
              according to your courses.
            </p>
          </div>

          <div className="home-promotion-card">
            <h3>🎁 Enjoy a 3-Day Free Trial</h3>
            <p>
              New students can explore StudyVault with a
              3-day free trial before choosing a subscription.
            </p>
          </div>

          <div className="home-promotion-card">
            <h3>💳 Affordable Subscriptions</h3>
            <p>
              Choose a subscription that suits your academic
              needs and enjoy convenient access to your
              study resources.
            </p>
          </div>

        </div>

        {/* SUBSCRIPTION PLANS */}
        <div className="home-subscription-info">

          <h2>Simple Plans for Every Student</h2>

          <div className="home-promotion-grid">

            <div className="home-promotion-card">
              <h3>Monthly Plan</h3>
              <h2>K50</h2>
              <p>
                Enjoy 30 days of access to StudyVault resources.
              </p>
            </div>

            <div className="home-promotion-card">
              <h3>Semester Plan</h3>
              <h2>K250</h2>
              <p>
                Enjoy 6 months of access to StudyVault resources.
              </p>
            </div>

          </div>

        </div>

        <a href="/register" className="promotion-button">
          Join StudyVault Today
        </a>

        <p className="promotion-footer-text">
          Your studies deserve the right resources.
          Start your journey with StudyVault CBU today!
        </p>

      </section>

      {/* NEW SECTION: ORGANISATION */}
      <section className="home-organisation">

        <div className="section-heading">
          <span>STUDY SMARTER</span>
          <h2>Everything Organised for Your Academic Journey</h2>
          <p>
            Finding the right study material should not be difficult.
            StudyVault makes it easier to explore academic resources
            based on your academic structure.
          </p>
        </div>

        <div className="organisation-grid">

          <div className="organisation-card">
            <div className="organisation-icon">🏫</div>
            <h3>Schools</h3>
            <p>
              Explore academic schools and discover the programmes
              available within your area of study.
            </p>
          </div>

          <div className="organisation-card">
            <div className="organisation-icon">🎓</div>
            <h3>Programmes</h3>
            <p>
              Find your academic programme and access resources
              relevant to your course of study.
            </p>
          </div>

          <div className="organisation-card">
            <div className="organisation-icon">📘</div>
            <h3>Courses</h3>
            <p>
              Browse individual courses and find the materials
              prepared to support your learning.
            </p>
          </div>

        </div>

      </section>

      {/* NEW SECTION: LEARNING RESOURCES */}
      <section className="home-resources">

        <div className="section-heading">
          <span>YOUR LEARNING TOOLKIT</span>
          <h2>Resources That Support Your Success</h2>
          <p>
            Prepare for your academic activities with different
            types of learning materials available on StudyVault.
          </p>
        </div>

        <div className="resources-grid">

          <div className="resource-card">
            <div className="resource-icon">📚</div>
            <h3>Lecture Notes</h3>
            <p>
              Strengthen your understanding of course topics
              with useful learning notes.
            </p>
          </div>

          <div className="resource-card">
            <div className="resource-icon">📝</div>
            <h3>Tests & Quizzes</h3>
            <p>
              Practise your knowledge and prepare for
              continuous assessment activities.
            </p>
          </div>

          <div className="resource-card">
            <div className="resource-icon">📄</div>
            <h3>Past Papers</h3>
            <p>
              Familiarise yourself with different academic
              questions and examination formats.
            </p>
          </div>

          <div className="resource-card">
            <div className="resource-icon">🎥</div>
            <h3>Learning Videos</h3>
            <p>
              Support your studies with additional visual
              learning resources.
            </p>
          </div>

        </div>

      </section>

      {/* NEW SECTION: STUDY ANYWHERE */}
      <section className="home-anywhere">

        <div className="anywhere-content">

          <span>LEARNING WITHOUT LIMITS</span>

          <h2>Your Learning Resources, Wherever You Are</h2>

          <p>
            Whether you are in your room, at the library, on campus
            or travelling, StudyVault helps you access your academic
            resources using your internet-connected device.
          </p>

          <div className="anywhere-benefits">
            <div>✓ Convenient online access</div>
            <div>✓ Designed for student learning</div>
            <div>✓ Access from different devices</div>
            <div>✓ Academic resources in one place</div>
          </div>

        </div>

        <div className="anywhere-visual">
          <div className="device-circle">
            <div className="device-screen">
              <div className="device-logo">SV</div>
              <h3>STUDYVAULT</h3>
              <p>Learn. Prepare. Succeed.</p>
              <div className="device-lines"></div>
              <div className="device-lines short"></div>
              <div className="device-lines"></div>
            </div>
          </div>
        </div>

      </section>

      {/* NEW SECTION: WHY STUDYVAULT */}
      <section className="home-why">

        <div className="section-heading">
          <span>WHY STUDYVAULT CBU?</span>
          <h2>More Than Just Study Materials</h2>
          <p>
            We aim to make academic preparation more convenient
            by bringing useful learning resources closer to students.
          </p>
        </div>

        <div className="why-grid">

          <div className="why-card">
            <h3>01. Convenience</h3>
            <p>
              Spend less time looking for academic resources
              and more time focusing on your studies.
            </p>
          </div>

          <div className="why-card">
            <h3>02. Organisation</h3>
            <p>
              Explore learning materials arranged around
              schools, programmes and courses.
            </p>
          </div>

          <div className="why-card">
            <h3>03. Affordability</h3>
            <p>
              Access affordable subscription options designed
              with students in mind.
            </p>
          </div>

          <div className="why-card">
            <h3>04. Preparation</h3>
            <p>
              Use available learning resources to support
              your preparation for tests and examinations.
            </p>
          </div>

        </div>

      </section>

      {/* FINAL PROMOTIONAL BANNER */}
      <section className="home-final-banner">

        <div>
          <span>YOUR ACADEMIC JOURNEY STARTS HERE</span>
          <h2>Prepare Today. Succeed Tomorrow.</h2>
          <p>
            Make your academic journey easier with StudyVault CBU.
            Discover a convenient way to access your learning resources
            and take another step towards your educational goals.
          </p>
        </div>

        <div className="final-banner-icon">
          🎓
        </div>

      </section>

      {/* FOOTER */}
      <footer className="home-footer">

        <div className="footer-content">

          <div className="footer-brand">
            <h2>STUDYVAULT CBU</h2>
            <p>
              Your academic journey, your resources, your success.
            </p>
          </div>

          <div className="footer-links">
            <h3>Quick Links</h3>
            <a href="/">Home</a>
            <a href="/about">About Us</a>
            <a href="/register">Register</a>
            <a href="/login">Login</a>
          </div>

          <div className="footer-contact">
            <h3>Contact Us</h3>
            <p>☎ +260 771-179-560</p>
            <p>StudyVault CBU</p>
          </div>

        </div>

        <div className="footer-bottom">
          © 2026 StudyVault CBU. All Rights Reserved.
        </div>

      </footer>

    </div>
  );
}

export default Home;