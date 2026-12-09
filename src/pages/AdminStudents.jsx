import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./AdminStudents.css";

function AdminStudents() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("studyvaultAdmin") || "{}");
    } catch {
      return {};
    }
  });

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedStudent, setSelectedStudent] = useState(null);

  // EDIT STUDENT STATES
  const [isEditing, setIsEditing] = useState(false);
  const [savingStudent, setSavingStudent] = useState(false);

  const [editForm, setEditForm] = useState({
    full_name: "",
    phone: "",
    programme: "",
  });

  // =====================================
  // ADMIN PERMISSIONS
  // =====================================

  useEffect(() => {
    const refreshAdmin = async () => {
      try {
        const { data, error } = await supabase.functions.invoke(
          "admin-check-permission",
          {
            body: { requiredPermission: "students" },
          }
        );

        if (error) throw error;

        if (data?.success && data?.allowed && data?.admin) {
          const updatedAdmin = {
            ...data.admin,
            roles: data.admin.roles || [],
            permissions: data.permissions || [],
          };

          setAdmin(updatedAdmin);

          sessionStorage.setItem(
            "studyvaultAdmin",
            JSON.stringify(updatedAdmin)
          );
        } else {
          alert("You are not authorised to access Students.");
          navigate("/admin-dashboard", { replace: true });
        }
      } catch (error) {
        console.error("Admin permission refresh failed:", error);
      }
    };

    refreshAdmin();
  }, [navigate]);

  const assignedRoles =
    admin.role === "owner"
      ? ["Owner"]
      : Array.isArray(admin.roles)
        ? admin.roles
        : [];

  const isOwner = admin.role === "owner";
  const hasAdminRole = assignedRoles.includes("Admin");

  const canAccess = (section) => {
    if (isOwner) return true;

    if (hasAdminRole) {
      return section !== "Administrators";
    }

    const permissions = {
      "Upload Materials": ["Content Manager", "Academic Manager"],
      "Manage Materials": ["Content Manager", "Academic Manager"],
      Students: ["Support", "Academic Manager"],
      Payments: ["Finance Manager"],
      Announcements: ["Moderator"],
      Settings: ["Admin"],
      Administrators: [],
    };

    return (permissions[section] || []).some((role) =>
      assignedRoles.includes(role)
    );
  };

  // EDIT PERMISSION
  const canEditStudents =
    isOwner ||
    hasAdminRole ||
    assignedRoles.includes("Support") ||
    assignedRoles.includes("Academic Manager");

  // =====================================
  // FETCH STUDENTS
  // =====================================

  const fetchStudents = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("profiles")
      .select(`
        id,
        student_id,
        full_name,
        email,
        phone,
        programme,
        profile_photo,
        subscription_status,
        subscription_plan,
        subscription_start_date,
        subscription_end_date,
        trial_used,
        trial_start_date,
        trial_end_date,
        payment_amount,
        payment_method,
        transaction_id,
        payment_date,
        created_at
      `)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("STUDENTS ERROR:", error.message);
      setStudents([]);
    } else {
      setStudents(data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  // =====================================
  // STUDENT STATUS
  // =====================================

  const getStatus = (student) => {
    const status = student.subscription_status?.toLowerCase();

    if (
      status === "active" &&
      student.subscription_end_date &&
      new Date(student.subscription_end_date) > new Date()
    ) {
      return "Active";
    }

    if (
      status === "trial" &&
      student.subscription_end_date &&
      new Date(student.subscription_end_date) > new Date()
    ) {
      return "Trial";
    }

    return "Expired";
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatMoney = (amount) => {
    if (amount === null || amount === undefined) return "Not available";
    return `K${Number(amount).toFixed(2)}`;
  };

  // =====================================
  // OPEN EDIT FORM
  // =====================================

  const startEditing = () => {
    setEditForm({
      full_name: selectedStudent.full_name || "",
      phone: selectedStudent.phone || "",
      programme: selectedStudent.programme || "",
    });

    setIsEditing(true);
  };

  // =====================================
  // CANCEL EDITING
  // =====================================

  const cancelEditing = () => {
    setIsEditing(false);

    setEditForm({
      full_name: selectedStudent.full_name || "",
      phone: selectedStudent.phone || "",
      programme: selectedStudent.programme || "",
    });
  };

  // =====================================
  // SAVE STUDENT DETAILS
  // =====================================

  const handleStudentUpdate = async (e) => {
    e.preventDefault();

    if (!selectedStudent) return;

    if (!editForm.full_name.trim()) {
      alert("Please enter the student's full name.");
      return;
    }

    if (!editForm.programme.trim()) {
      alert("Please enter the student's programme.");
      return;
    }

    setSavingStudent(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-update-student",
        {
          body: {
            studentId: selectedStudent.id,
            full_name: editForm.full_name.trim(),
            phone: editForm.phone.trim(),
            programme: editForm.programme.trim(),
          },
        }
      );

      if (error) {
        let message = error.message;

        try {
          const errorBody = await error.context?.json();
          if (errorBody?.error) {
            message = errorBody.error;
          }
        } catch {
          // Keep the original error message.
        }

        throw new Error(message);
      }

      if (!data?.success) {
        throw new Error(data?.error || "Unable to update student details.");
      }

      const updatedStudent = {
        ...selectedStudent,
        ...data.student,
      };

      // UPDATE TABLE DATA
      setStudents((previousStudents) =>
        previousStudents.map((student) =>
          student.id === updatedStudent.id
            ? { ...student, ...updatedStudent }
            : student
        )
      );

      // UPDATE OPEN PROFILE
      setSelectedStudent(updatedStudent);

      setIsEditing(false);

      alert("Student information updated successfully!");

    } catch (error) {
      console.error("STUDENT UPDATE ERROR:", error);
      alert(error.message || "Something went wrong while updating the student.");
    } finally {
      setSavingStudent(false);
    }
  };

  // =====================================
  // SEARCH AND FILTER
  // =====================================

  const filteredStudents = students.filter((student) => {
    const searchValue = search.toLowerCase();

    const matchesSearch =
      student.full_name?.toLowerCase().includes(searchValue) ||
      student.student_id?.toLowerCase().includes(searchValue) ||
      student.email?.toLowerCase().includes(searchValue);

    const status = getStatus(student).toLowerCase();

    return matchesSearch && (filter === "all" || status === filter);
  });

  const activeCount = students.filter(
    (student) => getStatus(student) === "Active"
  ).length;

  const trialCount = students.filter(
    (student) => getStatus(student) === "Trial"
  ).length;

  const expiredCount = students.filter(
    (student) => getStatus(student) === "Expired"
  ).length;

  // =====================================
  // PAGE
  // =====================================

  return (
    <div className="admin-students-page">

      {/* SIDEBAR */}

      <aside className="admin-students-sidebar">

        <div className="admin-students-logo">
          <h2>
            StudyVault<span>CBU</span>
          </h2>
          <p>ADMIN PANEL</p>
        </div>

        <p className="sidebar-heading">MAIN MENU</p>

        <nav className="admin-students-menu">

          <button onClick={() => navigate("/admin-dashboard")}>
            Dashboard
          </button>

          {canAccess("Upload Materials") && (
            <button onClick={() => navigate("/admin-upload-materials")}>
              Upload Materials
            </button>
          )}

          {canAccess("Manage Materials") && (
            <button onClick={() => navigate("/admin-manage-materials")}>
              Manage Materials
            </button>
          )}

          {canAccess("Students") && (
            <button className="active">Students</button>
          )}

          {canAccess("Payments") && (
            <button onClick={() => navigate("/admin-payments")}>
              Payments
            </button>
          )}

          {canAccess("Announcements") && (
            <button onClick={() => navigate("/admin-announcements")}>
              Announcements
            </button>
          )}

          {isOwner && (
            <button onClick={() => navigate("/admin-administrators")}>
              Administrators
            </button>
          )}

          {canAccess("Settings") && (
            <button onClick={() => navigate("/admin-settings")}>
              Settings
            </button>
          )}

        </nav>

        <button
          className="admin-logout"
          onClick={async () => {
            await supabase.auth.signOut();
            sessionStorage.removeItem("studyvaultAdmin");
            navigate("/admin-login");
          }}
        >
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}

      <main className="admin-students-main">

        <header className="admin-students-header">
          <div>
            <h1>Students</h1>
            <p>Manage registered StudyVault CBU students.</p>
          </div>

          <button onClick={fetchStudents}>
            ↻ Refresh
          </button>
        </header>

        {/* STATISTICS */}

        <section className="student-statistics">

          <div className="student-stat-card">
            <p>Total Students</p>
            <h2>{students.length}</h2>
          </div>

          <div className="student-stat-card">
            <p>Active Subscriptions</p>
            <h2>{activeCount}</h2>
          </div>

          <div className="student-stat-card">
            <p>Free Trials</p>
            <h2>{trialCount}</h2>
          </div>

          <div className="student-stat-card">
            <p>Expired</p>
            <h2>{expiredCount}</h2>
          </div>

        </section>

        {/* STUDENTS TABLE */}

        <section className="students-table-section">

          <div className="students-table-heading">
            <div>
              <h2>Registered Students</h2>
              <p>View and search student accounts.</p>
            </div>
          </div>

          <div className="students-controls">

            <input
              type="text"
              placeholder="Search name, Student ID or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All Students</option>
              <option value="active">Active</option>
              <option value="trial">Trial</option>
              <option value="expired">Expired</option>
            </select>

          </div>

          <div className="students-table-wrapper">

            {loading ? (
              <div className="students-message">
                Loading students...
              </div>
            ) : (

              <table className="students-table">

                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Student ID</th>
                    <th>Programme</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Expiry Date</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="students-empty">
                        No students found.
                      </td>
                    </tr>
                  ) : (

                    filteredStudents.map((student) => {
                      const status = getStatus(student);

                      return (
                        <tr key={student.id}>

                          <td>
                            <div className="student-name-cell">

                              {student.profile_photo ? (
                                <img
                                  src={student.profile_photo}
                                  alt="Student"
                                  className="student-avatar student-photo"
                                />
                              ) : (
                                <div className="student-avatar">
                                  {student.full_name?.charAt(0)?.toUpperCase() || "S"}
                                </div>
                              )}

                              <div>
                                <strong>
                                  {student.full_name || "Unknown"}
                                </strong>
                                <small>
                                  {student.email || "No email"}
                                </small>
                              </div>

                            </div>
                          </td>

                          <td>{student.student_id || "N/A"}</td>
                          <td>{student.programme || "N/A"}</td>
                          <td>{student.phone || "N/A"}</td>

                          <td>
                            <span className={`student-status ${status.toLowerCase()}`}>
                              {status}
                            </span>
                          </td>

                          <td>
                            {formatDate(student.subscription_end_date)}
                          </td>

                          <td>
                            <button
                              className="student-view-button"
                              onClick={() => {
                                setSelectedStudent(student);
                                setIsEditing(false);
                              }}
                            >
                              View Profile
                            </button>
                          </td>

                        </tr>
                      );
                    })
                  )}

                </tbody>

              </table>
            )}

          </div>

          <div className="students-table-footer">
            Showing {filteredStudents.length} of {students.length} students
          </div>

        </section>

      </main>

      {/* STUDENT PROFILE MODAL */}

      {selectedStudent && (

        <div
          className="student-profile-overlay"
          onClick={() => {
            setSelectedStudent(null);
            setIsEditing(false);
          }}
        >

          <div
            className="student-profile-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="student-profile-header">

              <div>
                <h2>Student Profile</h2>
                <p>Student account information and subscription details.</p>
              </div>

              <button
                className="student-profile-close"
                onClick={() => {
                  setSelectedStudent(null);
                  setIsEditing(false);
                }}
              >
                ×
              </button>

            </div>

            <div className="student-profile-content">

              {/* STUDENT IDENTITY */}

              <div className="student-profile-identity">

                {selectedStudent.profile_photo ? (
                  <img
                    src={selectedStudent.profile_photo}
                    alt="Student"
                    className="student-profile-photo"
                  />
                ) : (
                  <div className="student-profile-photo student-profile-initial">
                    {selectedStudent.full_name?.charAt(0)?.toUpperCase() || "S"}
                  </div>
                )}

                <div>
                  <h3>{selectedStudent.full_name || "Unknown Student"}</h3>
                  <p>Student ID: {selectedStudent.student_id || "N/A"}</p>

                  <span className={`student-status ${getStatus(selectedStudent).toLowerCase()}`}>
                    {getStatus(selectedStudent)}
                  </span>
                </div>

              </div>

              {/* EDIT STUDENT DETAILS */}

              {isEditing ? (

                <form
                  className="student-edit-form"
                  onSubmit={handleStudentUpdate}
                >

                  <div className="student-profile-section">

                    <h3>Edit Student Details</h3>

                    <div className="student-edit-field">

                      <label>Full Name</label>

                      <input
                        type="text"
                        value={editForm.full_name}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            full_name: e.target.value,
                          })
                        }
                        maxLength="100"
                        required
                      />

                    </div>

                    <div className="student-edit-field">

                      <label>Phone Number</label>

                      <input
                        type="text"
                        value={editForm.phone}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            phone: e.target.value,
                          })
                        }
                        maxLength="20"
                      />

                    </div>

                    <div className="student-edit-field">

                      <label>Programme</label>

                      <input
                        type="text"
                        value={editForm.programme}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            programme: e.target.value,
                          })
                        }
                        maxLength="150"
                        required
                      />

                    </div>

                    <div className="student-edit-field">

                      <label>Student ID</label>

                      <input
                        type="text"
                        value={selectedStudent.student_id || "N/A"}
                        disabled
                      />

                    </div>

                    <div className="student-edit-field">

                      <label>Email Address</label>

                      <input
                        type="email"
                        value={selectedStudent.email || ""}
                        disabled
                      />

                    </div>

                  </div>

                  <div className="student-edit-actions">

                    <button
                      type="button"
                      className="student-edit-cancel"
                      onClick={cancelEditing}
                      disabled={savingStudent}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="student-edit-save"
                      disabled={savingStudent}
                    >
                      {savingStudent ? "Saving Changes..." : "Save Changes"}
                    </button>

                  </div>

                </form>

              ) : (

                <>

                  {/* PERSONAL INFORMATION */}

                  <div className="student-profile-section">

                    <h3>Personal Information</h3>

                    <div className="student-profile-grid">

                      <div>
                        <label>Full Name</label>
                        <strong>{selectedStudent.full_name || "N/A"}</strong>
                      </div>

                      <div>
                        <label>Email Address</label>
                        <strong>{selectedStudent.email || "N/A"}</strong>
                      </div>

                      <div>
                        <label>Phone Number</label>
                        <strong>{selectedStudent.phone || "N/A"}</strong>
                      </div>

                      <div>
                        <label>Student ID</label>
                        <strong>{selectedStudent.student_id || "N/A"}</strong>
                      </div>

                    </div>

                  </div>

                  {/* ACADEMIC INFORMATION */}

                  <div className="student-profile-section">

                    <h3>Academic Information</h3>

                    <div className="student-profile-grid">

                      <div>
                        <label>Programme</label>
                        <strong>{selectedStudent.programme || "N/A"}</strong>
                      </div>

                      <div>
                        <label>Registration Date</label>
                        <strong>{formatDate(selectedStudent.created_at)}</strong>
                      </div>

                    </div>

                  </div>

                  {/* SUBSCRIPTION INFORMATION */}

                  <div className="student-profile-section">

                    <h3>Subscription Information</h3>

                    <div className="student-profile-grid">

                      <div>
                        <label>Subscription Plan</label>
                        <strong>{selectedStudent.subscription_plan || "N/A"}</strong>
                      </div>

                      <div>
                        <label>Subscription Status</label>
                        <strong>{getStatus(selectedStudent)}</strong>
                      </div>

                      <div>
                        <label>Subscription Start</label>
                        <strong>{formatDate(selectedStudent.subscription_start_date)}</strong>
                      </div>

                      <div>
                        <label>Subscription Expiry</label>
                        <strong>{formatDate(selectedStudent.subscription_end_date)}</strong>
                      </div>

                    </div>

                  </div>

                  {/* TRIAL INFORMATION */}

                  <div className="student-profile-section">

                    <h3>Free Trial Information</h3>

                    <div className="student-profile-grid">

                      <div>
                        <label>Trial Used</label>
                        <strong>
                          {selectedStudent.trial_used === true ? "Yes" : "No"}
                        </strong>
                      </div>

                      <div>
                        <label>Trial Start Date</label>
                        <strong>{formatDate(selectedStudent.trial_start_date)}</strong>
                      </div>

                      <div>
                        <label>Trial Expiry Date</label>
                        <strong>{formatDate(selectedStudent.trial_end_date)}</strong>
                      </div>

                    </div>

                  </div>

                  {/* LATEST PAYMENT INFORMATION */}

                  <div className="student-profile-section">

                    <h3>Latest Payment Information</h3>

                    <div className="student-profile-grid">

                      <div>
                        <label>Payment Amount</label>
                        <strong>{formatMoney(selectedStudent.payment_amount)}</strong>
                      </div>

                      <div>
                        <label>Payment Method</label>
                        <strong>{selectedStudent.payment_method || "N/A"}</strong>
                      </div>

                      <div>
                        <label>Transaction ID</label>
                        <strong>{selectedStudent.transaction_id || "N/A"}</strong>
                      </div>

                      <div>
                        <label>Payment Date</label>
                        <strong>{formatDate(selectedStudent.payment_date)}</strong>
                      </div>

                    </div>

                  </div>

                </>

              )}

            </div>

            {!isEditing && (

              <div className="student-profile-footer">

                {canEditStudents && (
                  <button
                    className="student-edit-button"
                    onClick={startEditing}
                  >
                    ✎ Edit Details
                  </button>
                )}

                <button
                  onClick={() => setSelectedStudent(null)}
                >
                  Close Profile
                </button>

              </div>

            )}

          </div>

        </div>

      )}

    </div>
  );
}

export default AdminStudents;