import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../supabaseClient";
import StudyVaultLoader from "../components/StudyVaultLoader";

function CourseMaterials() {
  const { courseCode } = useParams();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const materials = [
    {
      title: "Lecture Notes",
      path: "notes",
      description: "Access uploaded lecture notes and study guides.",
    },
    {
      title: "Videos",
      path: "videos",
      description: "Watch educational videos for this course.",
    },
    {
      title: "Other Materials",
      path: "other",
      description: "Find additional learning resources and materials.",
    },
    {
      title: "Tests",
      path: "tests",
      description: "Practice with tests and assess your understanding.",
    },

    {
      title: "Exam Papers",
      path: "exams",
      description: "Prepare for examinations using previous exam papers.",
    },
  ];

  useEffect(() => {
    let mounted = true;

    const loadCourse = async () => {
      setLoading(true);
      setError("");

      try {
        const { data, error } = await supabase
          .from("courses")
          .select("id, course_code, course_name")
          .ilike("course_code", courseCode?.trim())
          .maybeSingle();

        if (error) throw error;

        if (!data) {
          throw new Error("Course not found.");
        }

        if (mounted) {
          setCourse(data);
        }
      } catch (err) {
        console.error("Course loading error:", err);

        if (mounted) {
          setError(err.message || "Unable to load this course.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadCourse();

    return () => {
      mounted = false;
    };
  }, [courseCode]);

  if (loading) {
  return <StudyVaultLoader />;
}

  if (error || !course) {
    return (
      <div className="materials-page">
        <div className="materials-content">
          <div className="material-option">
            <h2>Unable to Load Course</h2>
            <p>{error || "Course not found."}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="materials-page">
      <div className="materials-header">
        <p>STUDYVAULT CBU</p>

        <h1>
          {course.course_code} — {course.course_name}
        </h1>

        <span>
          Choose the type of study material you want to access.
        </span>
      </div>

      <div className="materials-content materials-options">
        {materials.map((item) => (
          <div className="material-option" key={item.path}>
            <h2>{item.title}</h2>

            <p>{item.description}</p>

            <Link
              to={`/materials/${course.course_code}/${item.path}`}
              className="material-button"
            >
              View {item.title} →
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export default CourseMaterials;