import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import "./AdminAcademicStructure.css";

function AdminAcademicStructure() {
  const [activeTab, setActiveTab] = useState("schools");

  const [schools, setSchools] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [courses, setCourses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [editingItem, setEditingItem] = useState(null);

  const [form, setForm] = useState({
    name: "",
    code: "",
    school_id: "",
    programme_id: "",
    course_code: "",
    course_name: "",
    study_year: "1",
  });

  useEffect(() => {
    fetchAcademicStructure();
  }, []);

  // LOAD ALL ACADEMIC STRUCTURE DATA
  const fetchAcademicStructure = async () => {
    setLoading(true);
    setError("");

    try {
      const [schoolResult, programmeResult, courseResult] =
        await Promise.all([
          supabase.from("schools").select("*").order("name"),
          supabase.from("programmes").select("*").order("name"),
          supabase.from("courses").select("*").order("course_code"),
        ]);

      if (
        schoolResult.error ||
        programmeResult.error ||
        courseResult.error
      ) {
        throw new Error(
          schoolResult.error?.message ||
          programmeResult.error?.message ||
          courseResult.error?.message
        );
      }

      setSchools(schoolResult.data || []);
      setProgrammes(programmeResult.data || []);
      setCourses(courseResult.data || []);
    } catch (err) {
      console.error("Academic structure loading error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // RESET FORM
  const resetForm = () => {
    setForm({
      name: "",
      code: "",
      school_id: "",
      programme_id: "",
      course_code: "",
      course_name: "",
      study_year: "1",
    });

    setEditingItem(null);
  };

  // START EDITING
  const editItem = (item) => {
    setEditingItem(item);

    if (activeTab === "schools") {
      setForm({
        name: item.name || "",
        code: item.code || "",
        school_id: "",
        programme_id: "",
        course_code: "",
        course_name: "",
        study_year: "1",
      });
    }

    if (activeTab === "programmes") {
      setForm({
        name: item.name || "",
        code: "",
        school_id: item.school_id || "",
        programme_id: "",
        course_code: "",
        course_name: "",
        study_year: "1",
      });
    }

    if (activeTab === "courses") {
      const selectedProgramme = programmes.find(
        (programme) => programme.id === item.programme_id
      );

      setForm({
        name: "",
        code: "",
        school_id: selectedProgramme?.school_id || "",
        programme_id: item.programme_id || "",
        course_code: item.course_code || "",
        course_name: item.course_name || "",
        study_year: String(item.study_year || 1),
      });
    }

    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: "smooth",
    });
  };

  // DELETE SCHOOL, PROGRAMME OR COURSE
  const handleDelete = async (item) => {
    let table = "";
    let itemName = "";
    let displayName = "";
    let relatedCount = 0;
    let relatedName = "";

    if (activeTab === "schools") {
      table = "schools";
      itemName = "School";
      displayName = item.name;

      relatedCount = programmes.filter(
        (programme) => programme.school_id === item.id
      ).length;

      relatedName = "programmes";
    } else if (activeTab === "programmes") {
      table = "programmes";
      itemName = "Programme";
      displayName = item.name;

      relatedCount = courses.filter(
        (course) => course.programme_id === item.id
      ).length;

      relatedName = "courses";
    } else {
      table = "courses";
      itemName = "Course";
      displayName = `${item.course_code} - ${item.course_name}`;

      // Check whether this course has uploaded materials.
      const { count, error: countError } = await supabase
        .from("materials")
        .select("*", { count: "exact", head: true })
        .eq("course_id", item.id);

      if (countError) {
        alert("Could not check course materials: " + countError.message);
        return;
      }

      relatedCount = count || 0;
      relatedName = "uploaded materials";
    }

    // PREVENT DELETING PARENT RECORDS WITH CHILD RECORDS
    if (relatedCount > 0) {
      alert(
        `This ${itemName.toLowerCase()} cannot be deleted yet.\n\n` +
        `It still has ${relatedCount} ${relatedName}.\n\n` +
        `Please remove or reassign those records first.`
      );

      return;
    }

    // CONFIRM DELETION
    const confirmed = window.confirm(
      `Are you sure you want to delete this ${itemName}?\n\n` +
      `${displayName}\n\n` +
      `This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(item.id);

    try {
      const { data, error: deleteError } = await supabase
        .from(table)
        .delete()
        .eq("id", item.id)
        .select("id");

      if (deleteError) {
        throw new Error(deleteError.message);
      }

      if (!data || data.length === 0) {
        throw new Error(
          "No record was deleted. Please check your Supabase DELETE permissions."
        );
      }

      alert(`${itemName} deleted successfully!`);

      if (editingItem?.id === item.id) {
        resetForm();
      }

      await fetchAcademicStructure();
    } catch (err) {
      console.error("Academic structure deletion error:", err);
      alert("Could not delete: " + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  // SAVE SCHOOL
  const saveSchool = async () => {
    if (!form.name.trim() || !form.code.trim()) {
      throw new Error("Please enter the school name and school code.");
    }

    const payload = {
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
    };

    return editingItem
      ? supabase
          .from("schools")
          .update(payload)
          .eq("id", editingItem.id)
      : supabase.from("schools").insert(payload);
  };

  // SAVE PROGRAMME
  const saveProgramme = async () => {
    if (!form.name.trim() || !form.school_id) {
      throw new Error("Please enter the programme name and select a school.");
    }

    const payload = {
      name: form.name.trim(),
      school_id: form.school_id,
    };

    return editingItem
      ? supabase
          .from("programmes")
          .update(payload)
          .eq("id", editingItem.id)
      : supabase.from("programmes").insert(payload);
  };

  // SAVE COURSE
  const saveCourse = async () => {
    if (
      !form.course_code.trim() ||
      !form.course_name.trim() ||
      !form.school_id ||
      !form.programme_id ||
      !form.study_year
    ) {
      throw new Error("Please complete all course details.");
    }

    const selectedProgramme = programmes.find(
      (programme) => programme.id === form.programme_id
    );

    if (
      !selectedProgramme ||
      selectedProgramme.school_id !== form.school_id
    ) {
      throw new Error(
        "Please select a valid programme belonging to the selected school."
      );
    }

    const payload = {
      course_code: form.course_code.trim().toUpperCase(),
      course_name: form.course_name.trim(),
      programme_id: form.programme_id,
      study_year: Number(form.study_year),
    };

    return editingItem
      ? supabase
          .from("courses")
          .update(payload)
          .eq("id", editingItem.id)
      : supabase.from("courses").insert(payload);
  };

  // SAVE FORM
  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);

    try {
      let result;

      if (activeTab === "schools") {
        result = await saveSchool();
      } else if (activeTab === "programmes") {
        result = await saveProgramme();
      } else {
        result = await saveCourse();
      }

      if (result.error) {
        throw new Error(result.error.message);
      }

      const itemName =
        activeTab === "schools"
          ? "School"
          : activeTab === "programmes"
            ? "Programme"
            : "Course";

      alert(
        `${itemName} ${editingItem ? "updated" : "created"} successfully!`
      );

      resetForm();

      await fetchAcademicStructure();
    } catch (err) {
      console.error("Academic structure save error:", err);
      alert("Could not save: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // GET SCHOOL NAME
  const getSchoolName = (schoolId) => {
    return (
      schools.find((school) => school.id === schoolId)?.name ||
      "Unknown School"
    );
  };

  // GET PROGRAMME NAME
  const getProgrammeName = (programmeId) => {
    return (
      programmes.find((programme) => programme.id === programmeId)?.name ||
      "Unknown Programme"
    );
  };

  // SEARCH FILTERS
  const filteredSchools = schools.filter((school) =>
    `${school.name} ${school.code}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredProgrammes = programmes.filter((programme) =>
    `${programme.name} ${getSchoolName(programme.school_id)}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredCourses = courses.filter((course) =>
    `${course.course_code} ${course.course_name} ${getProgrammeName(
      course.programme_id
    )} Year ${course.study_year}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // PROGRAMMES BELONGING TO SELECTED SCHOOL
  const availableProgrammes = programmes.filter(
    (programme) => programme.school_id === form.school_id
  );

  // ACTION BUTTONS
  const renderActions = (item) => (
    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
      <button
        type="button"
        className="academic-edit-btn"
        onClick={() => editItem(item)}
      >
        Edit
      </button>

      <button
        type="button"
        className="academic-delete-btn"
        onClick={() => handleDelete(item)}
        disabled={deletingId === item.id}
        style={{
          backgroundColor: "#dc3545",
          color: "#ffffff",
          border: "none",
          padding: "8px 12px",
          borderRadius: "5px",
          cursor: deletingId === item.id ? "not-allowed" : "pointer",
          opacity: deletingId === item.id ? 0.6 : 1,
        }}
      >
        {deletingId === item.id ? "Deleting..." : "Delete"}
      </button>
    </div>
  );

  return (
    <div className="academic-page">
      {/* HEADER */}
      <div className="academic-header">
        <div>
          <h1>Academic Structure</h1>
          <p>Manage schools, programmes and courses.</p>
        </div>

        <button
          className="academic-refresh-btn"
          onClick={fetchAcademicStructure}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* SUMMARY */}
      <div className="academic-summary">
        <div className="academic-summary-card">
          <h3>{schools.length}</h3>
          <p>Total Schools</p>
        </div>

        <div className="academic-summary-card">
          <h3>{programmes.length}</h3>
          <p>Total Programmes</p>
        </div>

        <div className="academic-summary-card">
          <h3>{courses.length}</h3>
          <p>Total Courses</p>
        </div>
      </div>

      {/* TABS */}
      <div className="academic-tabs">
        <button
          className={activeTab === "schools" ? "active" : ""}
          onClick={() => {
            setActiveTab("schools");
            resetForm();
            setSearch("");
          }}
        >
          Schools
        </button>

        <button
          className={activeTab === "programmes" ? "active" : ""}
          onClick={() => {
            setActiveTab("programmes");
            resetForm();
            setSearch("");
          }}
        >
          Programmes
        </button>

        <button
          className={activeTab === "courses" ? "active" : ""}
          onClick={() => {
            setActiveTab("courses");
            resetForm();
            setSearch("");
          }}
        >
          Courses
        </button>
      </div>

      {/* CONTENT */}
      <div className="academic-content">
        <div className="academic-section-header">
          <h2>
            {activeTab === "schools"
              ? "Schools"
              : activeTab === "programmes"
                ? "Programmes"
                : "Courses"}
          </h2>

          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <p className="academic-message">
            Loading academic structure...
          </p>
        ) : error ? (
          <div className="academic-error">
            <p>{error}</p>
            <button onClick={fetchAcademicStructure}>Try Again</button>
          </div>
        ) : (
          <div className="academic-table-wrapper">
            {/* SCHOOLS TABLE */}
            {activeTab === "schools" && (
              <table className="academic-table">
                <thead>
                  <tr>
                    <th>School Name</th>
                    <th>School Code</th>
                    <th>Programmes</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredSchools.map((school) => (
                    <tr key={school.id}>
                      <td>{school.name}</td>
                      <td>{school.code}</td>
                      <td>
                        {
                          programmes.filter(
                            (programme) => programme.school_id === school.id
                          ).length
                        }
                      </td>
                      <td>{renderActions(school)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* PROGRAMMES TABLE */}
            {activeTab === "programmes" && (
              <table className="academic-table">
                <thead>
                  <tr>
                    <th>Programme Name</th>
                    <th>School</th>
                    <th>Courses</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredProgrammes.map((programme) => (
                    <tr key={programme.id}>
                      <td>{programme.name}</td>
                      <td>{getSchoolName(programme.school_id)}</td>
                      <td>
                        {
                          courses.filter(
                            (course) =>
                              course.programme_id === programme.id
                          ).length
                        }
                      </td>
                      <td>{renderActions(programme)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* COURSES TABLE */}
            {activeTab === "courses" && (
              <table className="academic-table">
                <thead>
                  <tr>
                    <th>Course Code</th>
                    <th>Course Name</th>
                    <th>Programme</th>
                    <th>Academic Year</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCourses.map((course) => (
                    <tr key={course.id}>
                      <td>{course.course_code}</td>
                      <td>{course.course_name}</td>
                      <td>{getProgrammeName(course.programme_id)}</td>
                      <td>Year {course.study_year}</td>
                      <td>{renderActions(course)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* EMPTY STATE */}
            {(
              activeTab === "schools"
                ? filteredSchools
                : activeTab === "programmes"
                  ? filteredProgrammes
                  : filteredCourses
            ).length === 0 && (
              <p className="academic-message">
                No {activeTab} found.
              </p>
            )}
          </div>
        )}
      </div>

      {/* FORM */}
      <div className="academic-form-section">
        <h2>
          {editingItem ? "Edit" : "Add New"}{" "}
          {activeTab === "schools"
            ? "School"
            : activeTab === "programmes"
              ? "Programme"
              : "Course"}
        </h2>

        <form onSubmit={handleSubmit}>
          {/* SCHOOL FORM */}
          {activeTab === "schools" && (
            <>
              <label>School Name</label>

              <input
                type="text"
                placeholder="e.g. School of Information and Communication Technology"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                required
              />

              <label>School Code</label>

              <input
                type="text"
                placeholder="e.g. SICT"
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value })
                }
                required
              />
            </>
          )}

          {/* PROGRAMME FORM */}
          {activeTab === "programmes" && (
            <>
              <label>Programme Name</label>

              <input
                type="text"
                placeholder="e.g. Information Systems"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                required
              />

              <label>Select School</label>

              <select
                value={form.school_id}
                onChange={(e) =>
                  setForm({ ...form, school_id: e.target.value })
                }
                required
              >
                <option value="">Select School</option>

                {schools.map((school) => (
                  <option key={school.id} value={school.id}>
                    {school.name}
                  </option>
                ))}
              </select>
            </>
          )}

          {/* COURSE FORM */}
          {activeTab === "courses" && (
            <>
              <label>Select School</label>

              <select
                value={form.school_id}
                onChange={(e) =>
                  setForm({
                    ...form,
                    school_id: e.target.value,
                    programme_id: "",
                  })
                }
                required
              >
                <option value="">Select School</option>

                {schools.map((school) => (
                  <option key={school.id} value={school.id}>
                    {school.name}
                  </option>
                ))}
              </select>

              <label>Select Programme</label>

              <select
                value={form.programme_id}
                onChange={(e) =>
                  setForm({
                    ...form,
                    programme_id: e.target.value,
                  })
                }
                required
                disabled={!form.school_id}
              >
                <option value="">Select Programme</option>

                {availableProgrammes.map((programme) => (
                  <option key={programme.id} value={programme.id}>
                    {programme.name}
                  </option>
                ))}
              </select>

              <label>Course Code</label>

              <input
                type="text"
                placeholder="e.g. IS212"
                value={form.course_code}
                onChange={(e) =>
                  setForm({
                    ...form,
                    course_code: e.target.value,
                  })
                }
                required
              />

              <label>Course Name</label>

              <input
                type="text"
                placeholder="e.g. Database Management Systems"
                value={form.course_name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    course_name: e.target.value,
                  })
                }
                required
              />

              <label>Academic Year</label>

              <select
                value={form.study_year}
                onChange={(e) =>
                  setForm({
                    ...form,
                    study_year: e.target.value,
                  })
                }
                required
              >
                <option value="1">Year 1</option>
                <option value="2">Year 2</option>
                <option value="3">Year 3</option>
                <option value="4">Year 4</option>
                <option value="5">Year 5</option>
                <option value="6">Year 6</option>
                <option value="7">Year 7</option>
              </select>
            </>
          )}

          {/* FORM BUTTONS */}
          <div className="academic-form-actions">
            {editingItem && (
              <button
                type="button"
                className="academic-cancel-btn"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              className="academic-save-btn"
              disabled={saving || loading}
            >
              {saving
                ? "Saving..."
                : editingItem
                  ? "Save Changes"
                  : `Add ${
                      activeTab === "schools"
                        ? "School"
                        : activeTab === "programmes"
                          ? "Programme"
                          : "Course"
                    }`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AdminAcademicStructure;