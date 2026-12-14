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
          <img
            src="/studyvault-logo.png"
            alt="StudyVault Logo"
          />
          <h1>STUDYVAULT</h1>
        </div>

        <div className="home-nav-links">
          <a href="/">HOME</a>
          <a href="/about">About Us</a>
          <a href="/register">Register</a>
          <a href="/login">Login</a>
        </div>

      </nav>

      {/* HERO */}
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

        {/* STUDENT IMAGE */}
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

    </div>
  );
}

export default Home;