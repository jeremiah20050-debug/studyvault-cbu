import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import "./AdminManageMaterials.css";

function AdminManageMaterials() {
  const [materials, setMaterials] = useState([]);
  const [courses, setCourses] = useState([]);
  const [intakes, setIntakes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [editingMaterial, setEditingMaterial] = useState(null);
  const [saving, setSaving] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    fetchMaterials();
    fetchOptions();
  }, []);

  // LOAD MATERIALS
  const fetchMaterials = async () => {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("materials")
      .select(`
        *,
        courses (
          course_code,
          course_name
        ),
        intakes (
          name
        )
      `)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Materials loading error:", error);
      setError(error.message);
      setMaterials([]);
    } else {
      setMaterials(data || []);
    }

    setLoading(false);
  };

  // LOAD COURSES AND INTAKES FOR EDITING
  const fetchOptions = async () => {
    const [courseResult, intakeResult] = await Promise.all([
      supabase
        .from("courses")
        .select("id, course_code, course_name")
        .order("course_code"),

      supabase
        .from("intakes")
        .select("id, name")
        .order("name", { ascending: false }),
    ]);

    if (courseResult.error) {
      console.error("Courses loading error:", courseResult.error);
    } else {
      setCourses(courseResult.data || []);
    }

    if (intakeResult.error) {
      console.error("Intakes loading error:", intakeResult.error);
    } else {
      setIntakes(intakeResult.data || []);
    }
  };

  // VIEW MATERIAL
  const viewMaterial = async (material) => {
    const { data, error } = await supabase.storage
      .from("study-materials")
      .createSignedUrl(material.file_path, 300);

    if (error) {
      alert("Unable to open this material: " + error.message);
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  // EDIT MATERIAL
  const openEditModal = (material) => {
    setEditingMaterial({
      ...material,
      title: material.title || "",
      description: material.description || "",
      course_id: material.course_id || "",
      category: material.category || "lecture_notes",
      intake_id: material.intake_id || "",
    });
  };

  const saveMaterial = async (e) => {
    e.preventDefault();

    if (!editingMaterial.title.trim()) {
      alert("Please enter a material title.");
      return;
    }

    if (!editingMaterial.course_id) {
      alert("Please select a course.");
      return;
    }

    if (
      ["tests", "past_papers"].includes(editingMaterial.category) &&
      !editingMaterial.intake_id
    ) {
      alert("Please select an intake for Tests and Past Papers.");
      return;
    }

    setSaving(true);

    const { error } = await supabase
      .from("materials")
      .update({
        title: editingMaterial.title.trim(),
        description: editingMaterial.description.trim(),
        course_id: editingMaterial.course_id,
        category: editingMaterial.category,
        intake_id: editingMaterial.intake_id || null,
      })
      .eq("id", editingMaterial.id);

    setSaving(false);

    if (error) {
      console.error("Material update error:", error);
      alert("Could not update material: " + error.message);
      return;
    }

    alert("Material updated successfully!");

    setEditingMaterial(null);
    fetchMaterials();
  };

  // PUBLISH / UNPUBLISH
  const togglePublish = async (material) => {
    const newStatus = !material.is_published;

    const action = newStatus ? "publish" : "unpublish";

    if (!window.confirm(`Are you sure you want to ${action} this material?`)) {
      return;
    }

    setProcessingId(material.id);

    const { error } = await supabase
      .from("materials")
      .update({ is_published: newStatus })
      .eq("id", material.id);

    setProcessingId(null);

    if (error) {
      console.error("Publication update error:", error);
      alert("Could not change publication status: " + error.message);
      return;
    }

    alert(`Material ${newStatus ? "published" : "unpublished"} successfully!`);

    fetchMaterials();
  };

  // DELETE MATERIAL
  const deleteMaterial = async (material) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${material.title}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setProcessingId(material.id);

    // First remove the uploaded file from Storage.
    const { error: storageError } = await supabase.storage
      .from("study-materials")
      .remove([material.file_path]);

    if (storageError) {
      setProcessingId(null);
      console.error("Storage deletion error:", storageError);
      alert("Could not delete the uploaded file: " + storageError.message);
      return;
    }

    // Then remove its database record.
    const { error: databaseError } = await supabase
      .from("materials")
      .delete()
      .eq("id", material.id);

    setProcessingId(null);

    if (databaseError) {
      console.error("Database deletion error:", databaseError);
      alert(
        "The file was removed, but its database record could not be deleted: " +
        databaseError.message
      );
      return;
    }

    alert("Material deleted successfully!");

    fetchMaterials();
  };

  const formatSize = (bytes) => {
    if (!bytes) return "Unknown size";

    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  };

  const formatCategory = (category) => {
    const categories = {
      lecture_notes: "Lecture Notes",
      videos: "Videos",
      tests: "Tests",
      past_papers: "Past Papers",
    };

    return categories[category] || category;
  };

  const filteredMaterials = materials.filter((material) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      material.title?.toLowerCase().includes(searchText) ||
      material.courses?.course_code?.toLowerCase().includes(searchText) ||
      material.courses?.course_name?.toLowerCase().includes(searchText);

    const matchesCategory =
      categoryFilter === "all" ||
      material.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="admin-manage-page">

      <div className="manage-header">
        <div>
          <h1>Manage Materials</h1>
          <p>View and manage uploaded study materials.</p>
        </div>

        <button onClick={fetchMaterials} className="manage-refresh-btn">
          Refresh
        </button>
      </div>

      <div className="manage-summary">

        <div className="manage-summary-card">
          <h3>{materials.length}</h3>
          <p>Total Materials</p>
        </div>

        <div className="manage-summary-card">
          <h3>
            {materials.filter((item) => item.is_published).length}
          </h3>
          <p>Published</p>
        </div>

        <div className="manage-summary-card">
          <h3>
            {materials.filter((item) => !item.is_published).length}
          </h3>
          <p>Unpublished</p>
        </div>

      </div>

      <div className="manage-filters">

        <input
          type="text"
          placeholder="Search by title or course code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">All Categories</option>
          <option value="lecture_notes">Lecture Notes</option>
          <option value="videos">Videos</option>
          <option value="tests">Tests</option>
          <option value="past_papers">Past Papers</option>
        </select>

      </div>

      {loading ? (
        <p className="manage-message">Loading materials...</p>
      ) : error ? (
        <div className="manage-error">
          <p>Could not load materials.</p>
          <p>{error}</p>
          <button onClick={fetchMaterials}>Try Again</button>
        </div>
      ) : filteredMaterials.length === 0 ? (
        <p className="manage-message">No materials found.</p>
      ) : (

        <div className="manage-table-wrapper">
          <table className="manage-table">

            <thead>
              <tr>
                <th>Material</th>
                <th>Course</th>
                <th>Category</th>
                <th>Intake</th>
                <th>File Size</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredMaterials.map((material) => (

                <tr key={material.id}>

                  <td>
                    <strong>{material.title}</strong>
                    <small>{material.file_name}</small>
                  </td>

                  <td>
                    {material.courses?.course_code || "N/A"}
                  </td>

                  <td>
                    {formatCategory(material.category)}
                  </td>

                  <td>
                    {material.intakes?.name || "General"}
                  </td>

                  <td>
                    {formatSize(material.file_size)}
                  </td>

                  <td>
                    <span
                      className={
                        material.is_published
                          ? "manage-status published"
                          : "manage-status unpublished"
                      }
                    >
                      {material.is_published ? "Published" : "Unpublished"}
                    </span>
                  </td>

                  <td>
                    <div className="manage-actions">

                      <button
                        className="manage-view-btn"
                        onClick={() => viewMaterial(material)}
                      >
                        View
                      </button>

                      <button
                        className="manage-edit-btn"
                        onClick={() => openEditModal(material)}
                      >
                        Edit
                      </button>

                      <button
                        className="manage-publish-btn"
                        disabled={processingId === material.id}
                        onClick={() => togglePublish(material)}
                      >
                        {processingId === material.id
                          ? "Please wait..."
                          : material.is_published
                            ? "Unpublish"
                            : "Publish"}
                      </button>

                      <button
                        className="manage-delete-btn"
                        disabled={processingId === material.id}
                        onClick={() => deleteMaterial(material)}
                      >
                        Delete
                      </button>

                    </div>
                  </td>

                </tr>

              ))}
            </tbody>

          </table>
        </div>

      )}

      {/* EDIT MATERIAL MODAL */}

      {editingMaterial && (

        <div className="manage-modal-overlay">

          <div className="manage-modal">

            <div className="manage-modal-header">
              <h2>Edit Material</h2>

              <button
                type="button"
                onClick={() => setEditingMaterial(null)}
              >
                ×
              </button>
            </div>

            <form onSubmit={saveMaterial}>

              <label>Material Title</label>

              <input
                type="text"
                value={editingMaterial.title}
                onChange={(e) =>
                  setEditingMaterial({
                    ...editingMaterial,
                    title: e.target.value,
                  })
                }
                required
              />

              <label>Description</label>

              <textarea
                value={editingMaterial.description}
                onChange={(e) =>
                  setEditingMaterial({
                    ...editingMaterial,
                    description: e.target.value,
                  })
                }
                rows="3"
              />

              <label>Course</label>

              <select
                value={editingMaterial.course_id}
                onChange={(e) =>
                  setEditingMaterial({
                    ...editingMaterial,
                    course_id: e.target.value,
                  })
                }
                required
              >
                <option value="">Select Course</option>

                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.course_code} - {course.course_name}
                  </option>
                ))}
              </select>

              <label>Category</label>

              <select
                value={editingMaterial.category}
                onChange={(e) =>
                  setEditingMaterial({
                    ...editingMaterial,
                    category: e.target.value,
                  })
                }
              >
                <option value="lecture_notes">Lecture Notes</option>
                <option value="videos">Videos</option>
                <option value="tests">Tests</option>
                <option value="past_papers">Past Papers</option>
              </select>

              <label>Intake</label>

              <select
                value={editingMaterial.intake_id}
                onChange={(e) =>
                  setEditingMaterial({
                    ...editingMaterial,
                    intake_id: e.target.value,
                  })
                }
              >
                <option value="">General / No Intake</option>

                {intakes.map((intake) => (
                  <option key={intake.id} value={intake.id}>
                    {intake.name}
                  </option>
                ))}
              </select>

              <div className="manage-modal-actions">

                <button
                  type="button"
                  className="manage-cancel-btn"
                  onClick={() => setEditingMaterial(null)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="manage-save-btn"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default AdminManageMaterials;