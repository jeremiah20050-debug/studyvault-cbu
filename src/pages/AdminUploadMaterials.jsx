import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import "./AdminUploadMaterials.css";

const MAX_FILE_SIZE = 50 * 1024 * 1024;

const MATERIAL_CATEGORIES = [
  { value: "lecture_notes", label: "Lecture Notes" },
  { value: "videos", label: "Videos" },
  { value: "other_materials", label: "Other Materials" },
  { value: "tests", label: "Tests" },
  { value: "past_papers", label: "Past Papers" },
  { value: "exam_papers", label: "Exam Papers" },
];

function AdminUploadMaterials() {
  const [schools, setSchools] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [courses, setCourses] = useState([]);
  const [intakes, setIntakes] = useState([]);

  const [schoolId, setSchoolId] = useState("");
  const [programmeId, setProgrammeId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [intakeId, setIntakeId] = useState("");

  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);

  const [addNewIntake, setAddNewIntake] = useState(false);
  const [newIntakeName, setNewIntakeName] = useState("");

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const requiresIntake = ["tests", "exam_papers"].includes(category);

  useEffect(() => {
    loadSchools();
    loadIntakes();
  }, []);

  useEffect(() => {
    if (schoolId) {
      loadProgrammes(schoolId);
    } else {
      setProgrammes([]);
      setProgrammeId("");
      setCourses([]);
      setCourseId("");
    }
  }, [schoolId]);

  useEffect(() => {
    if (programmeId) {
      loadCourses(programmeId);
    } else {
      setCourses([]);
      setCourseId("");
    }
  }, [programmeId]);

  const loadSchools = async () => {
    setLoading(true);
    const { data: sessionData } = await supabase.auth.getSession();

console.log("CURRENT AUTH USER:", sessionData.session?.user?.id);
console.log("CURRENT AUTH EMAIL:", sessionData.session?.user?.email);

    const { data, error } = await supabase
      .from("schools")
      .select("id, name, code")
      .order("name");
    console.log("SCHOOLS DATA:", data);
    console.log("SCHOOLS ERROR:", error);
    if (error) {
      setError("Could not load schools: " + error.message);
    } else {
      setSchools(data || []);
    }

    setLoading(false);
  };

  const loadProgrammes = async (selectedSchoolId) => {
    const { data, error } = await supabase
      .from("programmes")
      .select("id, name")
      .eq("school_id", selectedSchoolId)
      .order("name");

    if (error) {
      setError("Could not load programmes: " + error.message);
      return;
    }

    setProgrammes(data || []);

    const informationSystems = data?.find(
      (programme) => programme.name === "Information Systems"
    );

    if (informationSystems) {
      setProgrammeId(informationSystems.id);
    } else {
      setProgrammeId("");
    }
  };

  const loadCourses = async (selectedProgrammeId) => {
    const { data, error } = await supabase
      .from("courses")
      .select("id, course_code, course_name")
      .eq("programme_id", selectedProgrammeId)
      .order("course_code");

    if (error) {
      setError("Could not load courses: " + error.message);
      return;
    }

    setCourses(data || []);
  };

  const loadIntakes = async () => {
    const { data, error } = await supabase
      .from("intakes")
      .select("id, name")
      .order("name", { ascending: false });

    if (error) {
      setError("Could not load intakes: " + error.message);
      return;
    }

    setIntakes(data || []);
  };

  const handleFileChange = (event) => {
    setError("");
    setMessage("");

    const selectedFile = event.target.files?.[0];

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("The selected file exceeds the 50 MB upload limit.");
      event.target.value = "";
      setFile(null);
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "video/mp4",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      setError(
        "Currently, the Storage bucket accepts PDF and MP4 files only."
      );
      event.target.value = "";
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  const getOrCreateIntake = async () => {
    if (!requiresIntake) return null;

    if (addNewIntake) {
      const name = newIntakeName.trim();

      if (!name) {
        throw new Error("Please enter the new intake name.");
      }

      const { data: existingIntake } = await supabase
        .from("intakes")
        .select("id")
        .eq("name", name)
        .maybeSingle();

      if (existingIntake) {
        return existingIntake.id;
      }

      const { data, error } = await supabase
        .from("intakes")
        .insert([{ name }])
        .select("id")
        .single();

      if (error) throw error;

      await loadIntakes();

      return data.id;
    }

    if (!intakeId) {
      throw new Error("Please select an intake.");
    }

    return intakeId;
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!schoolId || !programmeId || !courseId) {
      setError("Please select a school, programme and course.");
      return;
    }

    if (!category) {
      setError("Please select a material category.");
      return;
    }

    if (!title.trim()) {
      setError("Please enter the material title.");
      return;
    }

    if (!file) {
      setError("Please select a file to upload.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("The file exceeds the 50 MB upload limit.");
      return;
    }

    setUploading(true);

    let uploadedFilePath = null;

    try {
      const selectedIntakeId = await getOrCreateIntake();
      const selectedCourse = courses.find(
  (course) => course.id === courseId
);

const selectedIntake = intakes.find(
  (intake) => intake.id === selectedIntakeId
);

console.log("UPLOAD SELECTION CHECK:", {
  schoolId,
  programmeId,
  courseId,
  selectedCourseCode: selectedCourse?.course_code,
  category,
  intakeId: selectedIntakeId,
  intakeName: selectedIntake?.name || newIntakeName,
});

      const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

      const uniqueFileName = `${Date.now()}-${safeFileName}`;

      const filePath = `${courseId}/${category}/${uniqueFileName}`;

      const { error: storageError } = await supabase.storage
        .from("study-materials")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (storageError) throw storageError;

      uploadedFilePath = filePath;

      const { error: databaseError } = await supabase
        .from("materials")
        .insert([
          {
            course_id: courseId,
            intake_id: selectedIntakeId,
            title: title.trim(),
            description: description.trim(),
            category,
            file_name: file.name,
            file_path: filePath,
            file_type: file.type,
            file_size: file.size,
            is_published: true,
          },
        ]);

      if (databaseError) throw databaseError;

      setMessage("Material uploaded and published successfully!");

      setTitle("");
      setDescription("");
      setCategory("");
      setFile(null);
      setIntakeId("");
      setNewIntakeName("");
      setAddNewIntake(false);

      const fileInput = document.getElementById("material-file");

      if (fileInput) fileInput.value = "";
    } catch (err) {
      console.error("Material upload error:", err);

      if (uploadedFilePath) {
        await supabase.storage
          .from("study-materials")
          .remove([uploadedFilePath]);
      }

      setError(err.message || "Something went wrong while uploading.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="admin-upload-page">
      <div className="admin-upload-header">
        <div>
          <h1>Upload Study Materials</h1>
          <p>
            Add lecture notes, videos, tests and past examination papers.
          </p>
        </div>

        <div className="upload-header-badge">
          <span>●</span> Admin Upload
        </div>
      </div>

      {error && <div className="upload-alert upload-error">{error}</div>}

      {message && (
        <div className="upload-alert upload-success">{message}</div>
      )}

      {loading ? (
        <div className="upload-loading">Loading upload information...</div>
      ) : (
        <form className="upload-form" onSubmit={handleUpload}>
          <div className="upload-section">
            <div className="upload-section-heading">
              <span className="section-number">01</span>
              <div>
                <h2>Academic Information</h2>
                <p>Select where this material belongs.</p>
              </div>
            </div>

            <div className="upload-grid">
              <div className="upload-field">
                <label>School *</label>
                <select
                  value={schoolId}
                  onChange={(e) => {
                    setSchoolId(e.target.value);
                    setProgrammeId("");
                    setCourseId("");
                  }}
                  required
                >
                  <option value="">Select school</option>
                  {schools.map((school) => (
                    <option key={school.id} value={school.id}>
                      {school.code} - {school.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="upload-field">
                <label>Programme *</label>
                <select
                  value={programmeId}
                  onChange={(e) => {
                    setProgrammeId(e.target.value);
                    setCourseId("");
                  }}
                  disabled={!schoolId}
                  required
                >
                  <option value="">Select programme</option>
                  {programmes.map((programme) => (
                    <option key={programme.id} value={programme.id}>
                      {programme.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="upload-field upload-full-width">
                <label>Course *</label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  disabled={!programmeId}
                  required
                >
                  <option value="">Select course</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.course_code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="upload-section">
            <div className="upload-section-heading">
              <span className="section-number">02</span>
              <div>
                <h2>Material Details</h2>
                <p>Describe the material you are uploading.</p>
              </div>
            </div>

            <div className="upload-grid">
              <div className="upload-field">
                <label>Material Category *</label>
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setIntakeId("");
                    setAddNewIntake(false);
                    setNewIntakeName("");
                  }}
                  required
                >
                  <option value="">Select category</option>
                  {MATERIAL_CATEGORIES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="upload-field">
                <label>Material Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Introduction to Database Systems"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="upload-field upload-full-width">
                <label>Description</label>
                <textarea
                  placeholder="Enter a short description of this material..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows="4"
                />
              </div>
            </div>

            {requiresIntake && (
              <div className="intake-box">
                <div className="intake-heading">
                  <h3>Academic Intake *</h3>
                  <p>
                    Select the intake this test or examination paper belongs
                    to.
                  </p>
                </div>

                {!addNewIntake ? (
                  <>
                    <div className="upload-field">
                      <label>Select Existing Intake</label>
                      <select
                        value={intakeId}
                        onChange={(e) => setIntakeId(e.target.value)}
                        required
                      >
                        <option value="">Select intake</option>
                        {intakes.map((intake) => (
                          <option key={intake.id} value={intake.id}>
                            {intake.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      className="add-intake-button"
                      onClick={() => {
                        setAddNewIntake(true);
                        setIntakeId("");
                      }}
                    >
                      + Add New Intake
                    </button>
                  </>
                ) : (
                  <>
                    <div className="upload-field">
                      <label>New Intake Name</label>
                      <input
                        type="text"
                        placeholder="e.g. 2026-2027"
                        value={newIntakeName}
                        onChange={(e) => setNewIntakeName(e.target.value)}
                        required
                      />
                    </div>

                    <button
                      type="button"
                      className="add-intake-button"
                      onClick={() => {
                        setAddNewIntake(false);
                        setNewIntakeName("");
                      }}
                    >
                      Choose Existing Intake Instead
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="upload-section">
            <div className="upload-section-heading">
              <span className="section-number">03</span>
              <div>
                <h2>Upload File</h2>
                <p>Select the document or video you want to publish.</p>
              </div>
            </div>

            <label htmlFor="material-file" className="file-drop-area">
              <div className="file-upload-icon">↑</div>
              <strong>
                {file ? file.name : "Choose a file to upload"}
              </strong>
              <span>
                {file
                  ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
                  : "PDF and MP4 currently supported · Maximum 50 MB"}
              </span>
              <span className="file-browse-text">Browse Files</span>
              <input
                id="material-file"
                type="file"
                accept=".pdf,.mp4,application/pdf,video/mp4"
                onChange={handleFileChange}
              />
            </label>
          </div>

          <div className="upload-publish-note">
            <div className="publish-indicator">✓</div>
            <div>
              <strong>Publish Material</strong>
              <p>
                This material will be saved as published after a successful
                upload.
              </p>
            </div>
          </div>

          <div className="upload-actions">
            <button
              type="submit"
              className="publish-upload-button"
              disabled={uploading || loading}
            >
              {uploading ? "Uploading Material..." : "Upload & Publish Material"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default AdminUploadMaterials;