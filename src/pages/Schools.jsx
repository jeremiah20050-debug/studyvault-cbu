import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import StudyVaultLoader from "../components/StudyVaultLoader";
import "./Schools.css";

function Schools() {
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Default icons and descriptions for the existing schools.
  const schoolDetails = {
    sict: {
      icon: "💻",
      description:
        "Explore Information Systems, Computer Science and Computer Engineering programmes.",
    },
    soe: {
      icon: "⚙️",
      description:
        "Explore engineering degree programmes and their learning materials.",
    },
    engineering: {
      icon: "⚙️",
      description:
        "Explore engineering degree programmes and their learning materials.",
    },
    sbs: {
      icon: "📊",
      description:
        "Explore business, finance, accounting, management and economics programmes.",
    },
    business: {
      icon: "📊",
      description:
        "Explore business, finance, accounting, management and economics programmes.",
    },
  };

  useEffect(() => {
    loadSchools();
  }, []);

  const loadSchools = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase
        .from("schools")
        .select("id, name, code")
        .order("name", { ascending: true });

      if (error) throw error;

      setSchools(data || []);
    } catch (err) {
      console.error("Error loading schools:", err);
      setError("Unable to load schools. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="schools-page">
      <div className="schools-header">
        <span className="schools-eyebrow">STUDYVAULT CBU</span>

        <h1>Explore Schools</h1>

        <p>
          Choose your school to explore programmes, courses and study materials.
        </p>
      </div>

      {loading ? (
        <StudyVaultLoader />
      ) : error ? (
        <div className="schools-message">
          <p>{error}</p>

          <button onClick={loadSchools}>
            Try Again
          </button>
        </div>
      ) : schools.length === 0 ? (
        <div className="schools-message">
          <h2>No Schools Available</h2>
          <p>Schools will appear here when they are added by the administrator.</p>
        </div>
      ) : (
        <div className="schools-grid">
          {schools.map((school) => {
            const code = (school.code || "").toLowerCase();

            const details = schoolDetails[code] || {
              icon: "🎓",
              description:
                "Explore programmes, courses and study materials available in this school.",
            };

            return (
              <Link
                to={`/programs?school=${encodeURIComponent(school.code)}`}
                className="school-card"
                key={school.id}
              >
                <div className="school-icon">{details.icon}</div>

                <span className="school-short-name">
                  {school.code}
                </span>

                <h2>{school.name}</h2>

                <p>{details.description}</p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Schools;