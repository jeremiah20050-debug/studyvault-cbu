import { useEffect, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { supabase } from "../supabaseClient";

function CourseMaterialContent() {
  const { courseCode, type, intake } = useParams();
  const location = useLocation();

  const resolvedCourseCode =
    courseCode || location.pathname.split("/")[2];

  const [materials, setMaterials] = useState([]);
  const [intakes, setIntakes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const titles = {
    notes: "Lecture Notes",
    videos: "Videos",
    tests: "Tests",
    exams: "Exam Past Papers",
    other: "Other Materials",
  };

  const title = titles[type] || "Study Materials";

  const safeCourseCode = resolvedCourseCode
    ? resolvedCourseCode.toUpperCase()
    : "COURSE";

  const categoryMap = {
    notes: "lecture_notes",
    videos: "videos",
    tests: "tests",
    exams: "past_papers",
  };

  const formatSize = (bytes) => {
    if (!bytes) return "Size unavailable";
    return bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(0)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  useEffect(() => {
    let mounted = true;

    const loadMaterials = async () => {
      setLoading(true);
      setError("");
      setMaterials([]);
      setIntakes([]);

      try {
        if (!categoryMap[type]) {
          throw new Error("This material category is not available yet.");
        }

        const { data: course, error: courseError } = await supabase
          .from("courses")
          .select("id, course_code")
          .ilike("course_code", resolvedCourseCode?.trim())
          .maybeSingle();

        if (courseError) throw courseError;

        if (!course) {
          throw new Error("Course not found.");
        }

        const category = categoryMap[type];

        if ((type === "tests" || type === "exams") && !intake) {
          const { data: materialRows, error: materialError } =
            await supabase
              .from("materials")
              .select("intake_id")
              .eq("course_id", course.id)
              .eq("category", category)
              .eq("is_published", true)
              .not("intake_id", "is", null);

          if (materialError) throw materialError;

          const intakeIds = [
            ...new Set(
              (materialRows || [])
                .map((item) => item.intake_id)
                .filter(Boolean)
            ),
          ];

          if (intakeIds.length > 0) {
            const { data: intakeRows, error: intakeError } =
              await supabase
                .from("intakes")
                .select("id, name")
                .in("id", intakeIds)
                .order("name", { ascending: false });

            if (intakeError) throw intakeError;

            if (mounted) setIntakes(intakeRows || []);
          }

          return;
        }

        let selectedIntakeId = null;

        if (intake) {
          const { data: intakeData, error: intakeError } =
            await supabase
              .from("intakes")
              .select("id")
              .eq("name", intake)
              .maybeSingle();

          if (intakeError) throw intakeError;

          if (!intakeData) {
            throw new Error("Academic year not found.");
          }

          selectedIntakeId = intakeData.id;
        }

        let query = supabase
          .from("materials")
          .select(`
            id,
            title,
            description,
            category,
            file_name,
            file_path,
            file_type,
            file_size,
            created_at
          `)
          .eq("course_id", course.id)
          .eq("category", category)
          .eq("is_published", true);

        if (selectedIntakeId) {
          query = query.eq("intake_id", selectedIntakeId);
        } else {
          query = query.is("intake_id", null);
        }

        const { data: materialRows, error: materialsError } =
          await query.order("created_at", { ascending: false });

        if (materialsError) throw materialsError;

        if (mounted) {
          setMaterials(materialRows || []);
        }
      } catch (err) {
        console.error("Student materials error:", err);

        if (mounted) {
          setError(err.message || "Unable to load study materials.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadMaterials();

    return () => {
      mounted = false;
    };
  }, [resolvedCourseCode, type, intake]);

  const openMaterial = async (material) => {
    const { data, error } = await supabase.storage
      .from("study-materials")
      .createSignedUrl(material.file_path, 300);

    if (error || !data?.signedUrl) {
      alert("Unable to open this document. Please try again.");
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="materials-page">

      <div className="materials-header">
        <p>STUDYVAULT CBU</p>

        <h1>{safeCourseCode} — {title}</h1>

        <span>
          {title === "Videos"
            ? "Video lessons and learning content for this course."
            : title === "Lecture Notes"
            ? "Lecture notes and learning materials for this course."
            : title === "Tests"
            ? "Practice tests and assessment materials for this course."
            : title === "Exam Past Papers"
            ? "Previous examination papers for this course."
            : "Additional learning materials and resources for this course."}
        </span>
      </div>

      <div className="materials-content">

        {loading ? (
          <div className="material-option">
            <p>Loading materials...</p>
          </div>
        ) : error ? (
          <div className="material-option">
            <h2>Unable to Load Materials</h2>
            <p>{error}</p>
          </div>
        ) : (type === "tests" || type === "exams") && !intake ? (
          <>
            <h2>Select Academic Year</h2>

            {intakes.length === 0 ? (
              <div className="material-option">
                <h2>No Uploads</h2>
                <p>No {title.toLowerCase()} have been uploaded yet.</p>
              </div>
            ) : (
              <div className="intake-options">
                {intakes.map((item) => (
                  <Link
                    key={item.id}
                    to={`/materials/${resolvedCourseCode}/${type}/${item.name}`}
                    className="intake-card"
                  >
                    <h3>{item.name}</h3>
                  </Link>
                ))}
              </div>
            )}
          </>
        ) : materials.length === 0 ? (
          <div className="material-option">
            <h2>No Uploads</h2>
            <p>
              There are currently no {title.toLowerCase()} uploaded
              for {safeCourseCode}{intake ? ` (${intake})` : ""}.
            </p>
          </div>
        ) : (
          <div className="uploaded-materials">

            {materials.map((material) => (
              <div className="document-row" key={material.id}>

                <div className="document-icon">
                  {material.file_type === "video/mp4" ? "VIDEO" : "PDF"}
                </div>

                <div className="document-info">
                  <h3>{material.title}</h3>

                  <p>
                    {material.file_type === "application/pdf"
                      ? "PDF Document"
                      : material.file_type === "video/mp4"
                      ? "Video"
                      : "Study Material"}
                    {" · "}
                    {formatSize(material.file_size)}
                  </p>
                </div>

                <button
                  className="document-view-btn"
                  onClick={() => openMaterial(material)}
                >
                  View
                </button>

              </div>
            ))}

          </div>
        )}

      </div>
    </div>
  );
}

export default CourseMaterialContent;