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

        const { data: schoolsData, error: schoolsError } =
          await supabase
            .from("schools")
            .select("id, name, code")
            .order("name");

        if (schoolsError) throw schoolsError;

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
          padding: 35px 7%;
          min-height: 80vh;
          background: #f5f7fc;
        }

        .programs-header {
          text-align: center;
          background: #172d55;
          padding: 30px 20px;
          border-radius: 16px;
          margin: 0 auto 35px;
          max-width: 900px;
          border-bottom: 4px solid #36ad70;
        }

        .programs-eyebrow {
          display: inline-block;
          color: #172d55;
          background: #ffffff;
          padding: 7px 14px;
          border-radius: 30px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1.2px;
          margin-bottom: 12px;
        }

        .programs-header h1 {
          font-size: 27px;
          color: #ffffff;
          margin-bottom: 10px;
          font-weight: 800;
        }

        .programs-header p {
          color: #ffffff;
          font-size: 14px;
          line-height: 1.6;
          max-width: 650px;
          margin: 0 auto;
        }

        .programs-content {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(230px, 280px));
        justify-content: start;
        gap: 20px;
        max-width: 1100px;
        margin: 0 auto;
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
          padding: 22px 20px;
          min-height: 185px;
          border-radius: 14px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 5px 16px rgba(23, 45, 85, 0.06);
          transition: 0.3s ease;
        }

        .program-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 12px 25px rgba(23, 45, 85, 0.12);
          border-color: #36ad70;
        }

        .program-number {
          position: absolute;
          top: 15px;
          right: 18px;
          font-size: 11px;
          font-weight: bold;
          color: #94a3b8;
        }

        .program-icon {
          width: 48px;
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #eef4ff;
          border-radius: 12px;
          font-size: 23px;
          margin-bottom: 16px;
        }

        .program-card h2 {
          color: #172d55;
          font-size: 17px;
          margin-bottom: 8px;
          line-height: 1.4;
        }

        .program-card p {
          color: #64748b;
          font-size: 13px;
          line-height: 1.6;
        }

        .program-arrow {
          display: inline-block;
          margin-top: 15px;
          color: #36ad70;
          font-size: 13px;
          font-weight: bold;
        }

        .no-programs {
          text-align: center;
          padding: 40px 20px;
          background: #ffffff;
          border-radius: 16px;
          max-width: 650px;
          margin: auto;
          box-shadow: 0 5px 16px rgba(23, 45, 85, 0.05);
        }

        .no-programs h2 {
          color: #172d55;
          margin-bottom: 10px;
        }

        .no-programs p {
          color: #64748b;
          line-height: 1.6;
        }

        .back-schools {
          display: inline-block;
          margin-bottom: 20px;
          color: #172d55;
          text-decoration: none;
          font-weight: bold;
          font-size: 14px;
        }

        .back-schools:hover {
          color: #36ad70;
        }

        @media (max-width: 600px) {
          .programs-page {
            padding: 25px 5%;
          }

          .programs-header {
            padding: 25px 16px;
            margin-bottom: 25px;
          }

          .programs-header h1 {
            font-size: 23px;
          }

          .programs-header p {
            font-size: 13px;
          }

          .programs-content {
            grid-template-columns: 1fr;
            gap: 14px;
          }

          .program-card {
            min-height: auto;
            padding: 20px;
          }

          .program-icon {
            width: 43px;
            height: 43px;
            font-size: 21px;
            margin-bottom: 12px;
          }

          .program-card h2 {
            font-size: 16px;
          }

          .program-arrow {
            margin-top: 12px;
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