import React, { useEffect, useState } from "react";
import { Link, useLocation, Navigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import StudyVaultLoader from "../components/StudyVaultLoader";

function Courses() {
  const location = useLocation();
  console.log("WINDOW LOCATION:", window.location.href);
console.log("REACT LOCATION:", location);

  const searchParams = new URLSearchParams(location.search);
  const selectedResource = searchParams.get("resource");
  const selectedProgramme = searchParams.get("programme");
  if (!selectedProgramme) {
    return <Navigate to="/schools" replace />;
  }
    console.log("COURSES URL:", location.search);
  console.log("SELECTED PROGRAMME:", selectedProgramme);
  const [programme, setProgramme] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchCourses = async () => {
      setLoading(true);
      setError("");
      setProgramme(null);
      setCourses([]);

      try {
        if (!selectedProgramme) {
          throw new Error("Please select a programme to view its courses.");
        }

        // FETCH SELECTED PROGRAMME
        const { data: programmeData, error: programmeError } =
          await supabase
            .from("programmes")
            .select("id, name")
            .eq("id", selectedProgramme)
            .single();

        if (programmeError) throw programmeError;

        // FETCH ONLY COURSES BELONGING TO THIS PROGRAMME
        const { data: coursesData, error: coursesError } =
          await supabase
            .from("courses")
            .select(`
              id,
              programme_id,
              course_code,
              course_name,
              study_year
            `)
            .eq("programme_id", selectedProgramme)
            .order("study_year", { ascending: true })
            .order("course_code", { ascending: true });

        if (coursesError) throw coursesError;

        if (cancelled) return;

        setProgramme(programmeData);
        setCourses(coursesData || []);
      } catch (err) {
        console.error("Courses loading error:", err);

        if (!cancelled) {
          setError(err.message || "Could not load courses.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchCourses();

    return () => {
      cancelled = true;
    };
  }, [selectedProgramme]);

  // COURSE MATERIAL LINK
 const getCourseLink = (courseCode) => {
  return `/materials/${courseCode.toLowerCase()}`;
};

  // BUTTON TEXT
  const getButtonText = () => {
    if (selectedResource === "past-papers") {
      return "View Past Papers";
    }

    if (selectedResource === "exam-papers") {
      return "View Exam Papers";
    }

    return "View Materials";
  };

  // GROUP COURSES BY ACADEMIC YEAR
  const groupedCourses = courses.reduce((groups, course) => {
    const year = Number(course.study_year);

    if (!groups[year]) {
      groups[year] = [];
    }

    groups[year].push(course);

    return groups;
  }, {});

  // SORT YEARS: 1, 2, 3, 4...
  const sortedYears = Object.keys(groupedCourses)
    .map(Number)
    .sort((a, b) => a - b);

  const yearNames = {
    1: "First Year",
    2: "Second Year",
    3: "Third Year",
    4: "Fourth Year",
    5: "Fifth Year",
    6: "Sixth Year",
    7: "Seventh Year",
  };

  return (
    <div className="courses-page">

      <style>{`

        .courses-page {
          padding: 50px 7%;
          min-height: 80vh;
          background: #f5f7fc;
          box-sizing: border-box;
        }

        .courses-page * {
          box-sizing: border-box;
        }

        .courses-header {
          text-align: center;
          background: #10234f;
          padding: 40px 25px;
          border-radius: 20px;
          margin: 0 auto 50px;
          max-width: 1100px;
        }

        .courses-header > p {
          display: inline-block;
          background: #ffffff;
          color: #10234f;
          padding: 9px 18px;
          border-radius: 30px;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 1.5px;
        }

        .courses-header h1 {
          font-size: 32px;
          color: #ffffff;
          margin: 15px 0;
          font-weight: 800;
        }

        .courses-header span {
          color: #ffffff;
          font-size: 16px;
          line-height: 1.8;
        }

        .year-section {
          max-width: 1100px;
          margin: 0 auto 45px;
        }

        .year-title {
          margin-bottom: 22px;
          border-left: 5px solid #36ad70;
          padding-left: 18px;
        }

        .year-title h2 {
          color: #10234f;
          font-size: 25px;
          margin-bottom: 7px;
        }

        .year-title p {
          color: #64748b;
          font-size: 14px;
        }

        .courses-page .courses-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, 260px);
          justify-content: start;
          align-items: start;
          gap: 18px;
          width: 100%;
        }

        .courses-page .course-card {
          width: 260px;
          max-width: 260px;
          min-height: 170px;
          padding: 18px 15px;
          margin: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          text-align: center;
          background: #ffffff;
          border-radius: 14px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 5px 18px rgba(16, 35, 79, 0.06);
          transition: 0.3s ease;
        }

        .courses-page .course-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 10px 22px rgba(16, 35, 79, 0.12);
        }

        .courses-page .course-card h2 {
          color: #10234f;
          font-size: 19px;
          margin: 0 0 8px;
        }

        .courses-page .course-card h3 {
          color: #64748b;
          font-size: 14px;
          line-height: 1.5;
          margin: 0 0 15px;
          font-weight: 500;
        }

        .courses-page .course-button {
          display: inline-block;
          background: #36ad70;
          color: #ffffff;
          padding: 10px 15px;
          border-radius: 8px;
          text-decoration: none;
          font-size: 12px;
          font-weight: 700;
          transition: 0.3s;
        }

        .courses-page .course-button:hover {
          background: #258b57;
        }

        .courses-message {
          text-align: center;
          background: #ffffff;
          padding: 55px 20px;
          border-radius: 18px;
          max-width: 750px;
          margin: 30px auto;
          box-shadow: 0 8px 25px rgba(16, 35, 79, 0.05);
        }

        .courses-message h2 {
          color: #10234f;
          margin-bottom: 12px;
        }

        .courses-message p {
          color: #64748b;
          line-height: 1.7;
        }

        .courses-back {
          display: inline-block;
          margin-bottom: 25px;
          color: #2563eb;
          text-decoration: none;
          font-weight: bold;
        }

        @media (max-width: 600px) {
          .courses-page {
            padding: 35px 5%;
          }

          .courses-header {
            padding: 30px 18px;
          }

          .courses-header h1 {
            font-size: 25px;
          }

          .year-title h2 {
            font-size: 21px;
          }

          .courses-page .courses-grid {
            grid-template-columns: 1fr;
          }

          .courses-page .course-card {
            width: 100%;
            max-width: 100%;
            min-height: 160px;
          }
        }

      `}</style>

      <Link to="/programs" className="courses-back">
        ← Back to Programmes
      </Link>

              {loading ? (
          <StudyVaultLoader />
        ) : error ? (
        <div className="courses-message">
          <h2>Unable to Load Courses</h2>
          <p>{error}</p>
          <Link to="/schools">Back to Schools</Link>
        </div>
      ) : programme ? (
        <>
          <div className="courses-header">
            <p>STUDYVAULT CBU</p>

            <h1>{programme.name}</h1>

            <span>
              Explore courses and study materials for the{" "}
              {programme.name} programme.
            </span>
          </div>

          {courses.length === 0 ? (
            <div className="courses-message">
              <h2>No Courses Yet</h2>

              <p>
                Courses for {programme.name} have not been added yet.
                Please check back later.
              </p>
            </div>
          ) : (
            sortedYears.map((year) => (
              <section className="year-section" key={year}>

                <div className="year-title">
                  <h2>{yearNames[year] || `Year ${year}`}</h2>

                  <p>
                    {programme.name} — Year {year} Courses
                  </p>
                </div>

                <div className="courses-grid">

                  {groupedCourses[year].map((course) => (
                    <div className="course-card" key={course.id}>

                      <h2>{course.course_code}</h2>

                      <h3>{course.course_name}</h3>

                      <Link
                        to={getCourseLink(course.course_code)}
                        className="course-button"
                      >
                        {getButtonText()}
                      </Link>

                    </div>
                  ))}

                </div>
              </section>
            ))
          )}
        </>
      ) : null}

    </div>
  );
}

export default Courses;