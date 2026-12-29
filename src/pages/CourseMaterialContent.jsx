import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import StudyVaultLoader from "../components/StudyVaultLoader";
import "./CourseMaterialContent.css";

function CourseMaterialContent() {
  const { courseCode, type, intake } = useParams();
  const navigate = useNavigate();

  const [materials, setMaterials] = useState([]);
  const [intakes, setIntakes] = useState([]);
  const [selectedIntakeName, setSelectedIntakeName] = useState("");
  const [viewerUrl, setViewerUrl] = useState("");
  const [viewerTitle, setViewerTitle] = useState("");
  const [viewerType, setViewerType] = useState("");
  const [courseId, setCourseId] = useState(null);
  const [currentMaterial, setCurrentMaterial] = useState(null);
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


  // =====================================
  // LOAD PUBLIC MATERIAL INFORMATION
  // =====================================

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
        setCourseId(course.id);

        // TESTS AND EXAM PAPERS: SHOW INTAKES FIRST.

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

        // GET SELECTED INTAKE.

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

        // LOAD MATERIALS.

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


  // =====================================
  // CHECK STUDENT SUBSCRIPTION
  // =====================================

  const checkStudentAccess = async () => {
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      // STUDENT MUST BE LOGGED IN.

      if (authError || !user) {
        navigate("/login");
        return false;
      }

      // GET STUDENT SUBSCRIPTION INFORMATION.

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
        console.error("SUBSCRIPTION CHECK ERROR:", profileError);

        alert("Unable to verify your subscription. Please try again.");
        return false;
      }

      if (!profile) {
        navigate("/payments");
        return false;
      }

      const now = Date.now();

      // CHECK FREE TRIAL.

      const trialEnd = profile.trial_end_date
        ? new Date(profile.trial_end_date).getTime()
        : 0;

      const trialActive =
        profile.trial_used === true &&
        profile.subscription_status === "trial" &&
        Number.isFinite(trialEnd) &&
        trialEnd > now;

      // CHECK PAID SUBSCRIPTION.

      const subscriptionEnd = profile.subscription_end_date
        ? new Date(profile.subscription_end_date).getTime()
        : 0;

      const subscriptionActive =
        profile.subscription_status === "active" &&
        Number.isFinite(subscriptionEnd) &&
        subscriptionEnd > now;

      // ALLOW ACTIVE STUDENTS.

      if (trialActive || subscriptionActive) {
        return true;
      }

      // NO ACTIVE ACCESS.

      navigate("/payments");
      return false;

    } catch (error) {
      console.error("STUDENT ACCESS ERROR:", error);

      alert("Unable to verify your access. Please try again.");

      return false;
    }
  };


  // =====================================
  // OPEN MATERIAL
  // =====================================

  const openMaterial = async (material) => {

    setViewerLoading(true);

    setViewerTitle(material.title);
    setCurrentMaterial(material);
    setViewerUrl("");
    setViewerType(material.file_type);

    try {

      // FIRST CHECK LOGIN AND SUBSCRIPTION.

      const hasAccess = await checkStudentAccess();

      if (!hasAccess) {
        setViewerLoading(false);
        return;
      }

      // ONLY AUTHORIZED STUDENTS CAN REQUEST THE FILE.

      const { data, error } = await supabase.storage
        .from("study-materials")
        .createSignedUrl(material.file_path, 300);

      if (error || !data?.signedUrl) {
        console.error("MATERIAL OPEN ERROR:", error);

        alert("Unable to open this document. Please try again.");

        setViewerLoading(false);
        return;
      }

      setViewerUrl(data.signedUrl);

      setViewerLoading(false);

    } catch (error) {
      console.error("OPEN MATERIAL ERROR:", error);

      alert("Something went wrong while opening this material.");

      setViewerLoading(false);
    }
  };
// RECORD DAILY STUDY ACTIVITY
const recordStudyActivity = async (activityType) => {
  try {
    if (!courseId || !currentMaterial?.id) return;

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) return;

    const now = new Date();

    const activityDate = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");

    const { error } = await supabase
      .from("student_daily_material_activity")
      .upsert(
        {
          student_id: user.id,
          course_id: courseId,
          material_id: String(currentMaterial.id),
          activity_date: activityDate,
          activity_type: activityType,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "student_id,course_id,activity_date",
        }
      );

    if (error) throw error;

    console.log("DAILY STUDY ACTIVITY RECORDED:", activityType);

  } catch (error) {
    console.error("DAILY STUDY ACTIVITY ERROR:", error);
  }
};

  // =====================================
  // CLOSE VIEWER
  // =====================================

  const closeViewer = () => {
    setViewerUrl("");
    setViewerTitle("");
    setViewerType("");
    setViewerLoading(false);
  };


  // =====================================
  // PAGE
  // =====================================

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
                  No {title.toLowerCase()} have been uploaded
                  for this course yet.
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


      {/* =====================================
          IN-PAGE MATERIAL VIEWER
      ===================================== */}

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
              disablePictureInPicture
              onContextMenu={(event) => event.preventDefault()}
              onPlay={() => recordStudyActivity("video_played")}
            >
                Your browser does not support video playback.
              </video>

            ) : (

              <iframe
                src={`${viewerUrl}#toolbar=1&navpanes=0&scrollbar=1&view=FitH&zoom=page-width`}
                title={viewerTitle}
                className="material-viewer-frame"
                onLoad={() => recordStudyActivity("pdf_opened")}
              />

            )}

          </div>

        </div>

      )}

    </div>
  );
}

export default CourseMaterialContent;