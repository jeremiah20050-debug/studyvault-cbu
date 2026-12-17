import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { supabase } from "../supabaseClient";
import StudyVaultLoader from "../components/StudyVaultLoader";

function Programs() {
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);

  const selectedSchool = searchParams.get("school");
  const selectedResource = searchParams.get("resource");

  const [school, setSchool] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const normalize = (value) =>
    (value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

  const getProgramIcon = (name) => {
    const value = name.toLowerCase();

    if (value.includes("information system")) return "💻";
    if (value.includes("computer science")) return "🖥️";
    if (value.includes("engineering")) return "⚙️";
    if (value.includes("business")) return "📊";
    if (value.includes("accounting")) return "📈";
    if (value.includes("finance")) return "💰";
    if (value.includes("education")) return "📚";

    return "🎓";
  };

  useEffect(() => {
    let mounted = true;

    const fetchPrograms = async () => {
      setLoading(true);
      setError("");
      setSchool(null);
      setPrograms([]);

      try {
        if (!selectedSchool) {
          throw new Error("No school was selected.");
        }

        // Fetch schools from Supabase.
        const { data: schoolsData, error: schoolsError } =
          await supabase
            .from("schools")
            .select("id, name, code")
            .order("name");

        if (schoolsError) throw schoolsError;

        // Match the selected school using its database code or name.
        const selectedKey = normalize(selectedSchool);

        const matchedSchool = (schoolsData || []).find((item) => {
          return (
            normalize(item.code) === selectedKey ||
            normalize(item.name) === selectedKey
          );
        });

        if (!matchedSchool) {
          throw new Error("The selected school could not be found.");
        }

        if (!mounted) return;

        setSchool(matchedSchool);

        // Fetch programmes belonging to the selected school.
        const { data: programmesData, error: programmesError } =
          await supabase
            .from("programmes")
            .select("id, name, school_id")
            .eq("school_id", matchedSchool.id)
            .order("name");

        if (programmesError) throw programmesError;

        if (mounted) {
          setPrograms(programmesData || []);
        }
      } catch (err) {
        console.error("Programme loading error:", err);

        if (mounted) {
          setError(err.message || "Could not load programmes.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchPrograms();

    return () => {
      mounted = false;
    };
  }, [selectedSchool]);

  // Keep the selected resource when moving to Courses.
  const getProgramLink = (programId) => {
    const params = new URLSearchParams();

    params.set("programme", programId);

    if (selectedResource) {
      params.set("resource", selectedResource);
    }

    return `/courses?${params.toString()}`;
  };

  return (
    <div className="programs-page">
      <style>{`
        .programs-page {
          padding: 50px 7%;
          min-height: 80vh;
          background: #f5f7fc;
        }

        .programs-header {
          text-align: center;
          background: #172d55;
          padding: 40px 25px;
          border-radius: 20px;
          margin: 0 auto 50px;
          max-width: 1000px;
          border-bottom: 5px solid #36ad70;
        }

        .programs-eyebrow {
          display: inline-block;
          color: #172d55;
          background: #ffffff;
          padding: 9px 18px;
          border-radius: 30px;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 1.5px;
          margin-bottom: 15px;
        }

        .programs-header h1 {
          font-size: 32px;
          color: #ffffff;
          margin-bottom: 15px;
          font-weight: 800;
        }

        .programs-header p {
          color: #ffffff;
          font-size: 16px;
          line-height: 1.8;
          max-width: 700px;
          margin: 0 auto;
        }

        .programs-content {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 30px;
          max-width: 1100px;
          margin: auto;
        }

        .program-link {
          display: block;
          text-decoration: none;
          color: inherit;
        }

        .program-card {
          position: relative;
          overflow: hidden;
          background: white;
          padding: 35px 28px;
          min-height: 240px;
          border-radius: 20px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 8px 25px rgba(23, 45, 85, 0.07);
          transition: 0.3s ease;
        }

        .program-card:hover {
          transform: translateY(-10px);
          box-shadow: 0 20px 40px rgba(23, 45, 85, 0.15);
          border-color: #36ad70;
        }

        .program-number {
          position: absolute;
          top: 22px;
          right: 25px;
          font-size: 13px;
          font-weight: bold;
          color: #94a3b8;
        }

        .program-icon {
          width: 65px;
          height: 65px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #eef4ff;
          border-radius: 16px;
          font-size: 30px;
          margin-bottom: 25px;
        }

        .program-card h2 {
          color: #172d55;
          font-size: 20px;
          margin-bottom: 12px;
        }

        .program-card p {
          color: #64748b;
          font-size: 14px;
          line-height: 1.7;
        }

        .program-arrow {
          display: inline-block;
          margin-top: 22px;
          color: #36ad70;
          font-weight: bold;
        }

        .no-programs {
          text-align: center;
          padding: 60px 20px;
          background: #ffffff;
          border-radius: 18px;
          max-width: 700px;
          margin: auto;
          box-shadow: 0 8px 25px rgba(23, 45, 85, 0.05);
        }

        .no-programs h2 {
          color: #172d55;
          margin-bottom: 12px;
        }

        .no-programs p {
          color: #64748b;
          line-height: 1.7;
        }

        .back-schools {
          display: inline-block;
          margin-bottom: 25px;
          color: #172d55;
          text-decoration: none;
          font-weight: bold;
        }

        .back-schools:hover {
          color: #36ad70;
        }

        @media (max-width: 600px) {
          .programs-page {
            padding: 35px 5%;
          }

          .programs-header {
            padding: 30px 18px;
          }

          .programs-header h1 {
            font-size: 25px;
          }

          .programs-header p {
            font-size: 14px;
          }

          .programs-content {
            grid-template-columns: 1fr;
            gap: 18px;
          }
        }
      `}</style>

      <Link to="/schools" className="back-schools">
        ← Back to Schools
      </Link>

      {loading ? (
        <StudyVaultLoader />
      ) : error ? (
        <div className="no-programs">
          <h2>Unable to Load Programmes</h2>
          <p>{error}</p>
        </div>
      ) : school ? (
        <>
          <div className="programs-header">
            <span className="programs-eyebrow">
              STUDYVAULT CBU
            </span>

            <h1>{school.name}</h1>

            <p>
              Explore the Bachelor's degree programmes offered by
              this school. Select a programme to discover its courses
              and study materials.
            </p>
          </div>

          {programs.length === 0 ? (
            <div className="no-programs">
              <h2>No Programmes Yet</h2>

              <p>
                Programmes for this school have not been added yet.
                Please check back later.
              </p>
            </div>
          ) : (
            <div className="programs-content">
              {programs.map((program, index) => (
                <Link
                  to={getProgramLink(program.id)}
                  className="program-link"
                  key={program.id}
                >
                  <div className="program-card">
                    <span className="program-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div className="program-icon">
                      {getProgramIcon(program.name)}
                    </div>

                    <h2>{program.name}</h2>

                    <p>
                      Explore the courses and study materials
                      available in this programme.
                    </p>

                    <span className="program-arrow">
                      Explore Courses →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}

export default Programs;