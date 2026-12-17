import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../supabaseClient";
import StudyVaultLoader from "../components/StudyVaultLoader";
import "./CourseMaterialContent.css";

function CourseMaterialContent() {
  const { courseCode, type, intake } = useParams();

  const [materials, setMaterials] = useState([]);
  const [intakes, setIntakes] = useState([]);
  const [selectedIntakeName, setSelectedIntakeName] = useState("");
  const [viewerUrl, setViewerUrl] = useState("");
  const [viewerTitle, setViewerTitle] = useState("");
  const [viewerType, setViewerType] = useState("");
  const [viewerLoading, setViewerLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const categoryMap = {
    notes: "lecture_notes",
    videos: "videos",
    other: "other_materials",
    tests: "tests",
    past: "past_papers",
    exams: "exam_papers",
  };

  const titles = {
    notes: "Lecture Notes",
    videos: "Videos",
    other: "Other Materials",
    tests: "Tests",
    past: "Past Papers",
    exams: "Exam Papers",
  };

  const descriptions = {
    notes: "Lecture notes and learning materials for this course.",
    videos: "Video lessons and learning content for this course.",
    other: "Additional learning materials and resources.",
    tests: "Practice tests and assessment materials.",
    past: "Previous papers for revision and practice.",
    exams: "Previous examination papers for this course.",
  };

  const title = titles[type] || "Study Materials";

  const safeCourseCode = courseCode
    ? courseCode.toUpperCase()
    : "COURSE";

  const requiresIntake = type === "tests" || type === "exams";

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
      setSelectedIntakeName("");

      try {
        const category = categoryMap[type];

        if (!category) {
          throw new Error("This material category is not available.");
        }

        const { data: course, error: courseError } = await supabase
          .from("courses")
          .select("id, course_code")
          .ilike("course_code", courseCode?.trim())
          .maybeSingle();

        if (courseError) throw courseError;

        if (!course) {
          throw new Error("Course not found.");
        }

        // Tests and Exam Papers are grouped by intake.
        if (requiresIntake && !intake) {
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

            if (mounted) {
              setIntakes(intakeRows || []);
            }
          }

          return;
        }

        let selectedIntakeId = null;

        // The intake URL parameter is the intake ID.
        if (requiresIntake && intake) {
          const { data: intakeData, error: intakeError } =
            await supabase
              .from("intakes")
              .select("id, name")
              .eq("id", intake)
              .maybeSingle();

          if (intakeError) throw intakeError;

          if (!intakeData) {
            throw new Error("Academic intake not found.");
          }

          selectedIntakeId = intakeData.id;

          if (mounted) {
            setSelectedIntakeName(intakeData.name);
          }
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

        if (requiresIntake) {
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
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadMaterials();

    return () => {
      mounted = false;
    };
  }, [courseCode, type, intake]);

  // Open material inside StudyVault CBU.
  const openMaterial = async (material) => {
    setViewerLoading(true);
    setViewerTitle(material.title);
    setViewerUrl("");
    setViewerType(material.file_type);

    const { data, error } = await supabase.storage
      .from("study-materials")
      .createSignedUrl(material.file_path, 300);

    if (error || !data?.signedUrl) {
      alert("Unable to open this document. Please try again.");
      setViewerLoading(false);
      return;
    }

    setViewerUrl(data.signedUrl);
    setViewerLoading(false);
  };

  // Close the material viewer.
  const closeViewer = () => {
    setViewerUrl("");
    setViewerTitle("");
    setViewerType("");
    setViewerLoading(false);
  };

  return (
    <div className="materials-page">
      <div className="materials-header">
        <p>STUDYVAULT CBU</p>

        <h1>
          {safeCourseCode} — {title}
        </h1>

        <span>
          {descriptions[type]}
          {selectedIntakeName
            ? ` Academic Intake: ${selectedIntakeName}.`
            : ""}
        </span>
      </div>

      <div className="materials-content">
        {loading ? (
          <StudyVaultLoader />
        ) : error ? (
          <div className="material-option">
            <h2>Unable to Load Materials</h2>
            <p>{error}</p>
          </div>
        ) : requiresIntake && !intake ? (
          <>
            <h2>Select Academic Intake</h2>

            {intakes.length === 0 ? (
              <div className="material-option">
                <h2>No Uploads Yet</h2>
                <p>
                  No {title.toLowerCase()} have been uploaded for this course yet.
                </p>
              </div>
            ) : (
              <div className="intake-options">
                {intakes.map((item) => (
                  <Link
                    key={item.id}
                    to={`/materials/${courseCode}/${type}/${item.id}`}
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
            <h2>No Materials Available Yet</h2>

            <p>
              There are currently no {title.toLowerCase()} uploaded
              for {safeCourseCode}
              {selectedIntakeName ? ` (${selectedIntakeName})` : ""}.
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

      {/* IN-PAGE MATERIAL VIEWER */}
      {(viewerUrl || viewerLoading) && (
        <div className="material-viewer-overlay">
          <div className="material-viewer">
            <div className="material-viewer-header">
              <h3>{viewerTitle}</h3>

              <button
                type="button"
                onClick={closeViewer}
                aria-label="Close material"
              >
                ✕
              </button>
            </div>

            {viewerLoading ? (
              <div className="material-viewer-loading">
                <StudyVaultLoader />
              </div>
            ) : viewerType === "video/mp4" ? (
              <video
                className="material-viewer-frame"
                src={viewerUrl}
                controls
                controlsList="nodownload"
                onContextMenu={(event) => event.preventDefault()}
              >
                Your browser does not support video playback.
              </video>
            ) : (
              <iframe
                src={`${viewerUrl}#toolbar=0&navpanes=0`}
                title={viewerTitle}
                className="material-viewer-frame"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default CourseMaterialContent;