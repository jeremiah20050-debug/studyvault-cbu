import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./AdminAnnouncements.css";

function AdminAnnouncements() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("general");

  const [announcements, setAnnouncements] = useState([]);
  const [showProfile, setShowProfile] = useState(false);

const [profile, setProfile] = useState({
  full_name: "",
  email: "",
  phone_number: "",
  role: "",
  profile_photo: "",
});

const [savingProfile, setSavingProfile] = useState(false);
const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [feedback, setFeedback] = useState("");

  const loadAnnouncements = async () => {
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-list-announcements"
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setAnnouncements(data.announcements || []);
    } catch (error) {
      console.error("Announcements loading error:", error);
      setFeedback(error.message || "Unable to load announcements.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);
  useEffect(() => {
  const loadAdminProfile = async () => {
    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData?.user) {
      console.error("Could not get admin session:", userError);
      return;
    }

    const { data, error } = await supabase
      .from("admins")
      .select("id, full_name, email, phone_number, role, profile_photo")
      .eq("id", userData.user.id)
      .single();

    if (error) {
      console.error("Admin profile error:", error);
      return;
    }

    setProfile(data);
  };

  loadAdminProfile();
  }, []);

  const handlePublish = async (e) => {
    e.preventDefault();
    setFeedback("");

    if (!title.trim() || !message.trim()) {
      setFeedback("Please enter both a title and a message.");
      return;
    }

    try {
      setPublishing(true);

      const { data, error } = await supabase.functions.invoke(
        "admin-publish-announcement",
        {
          body: {
            title: title.trim(),
            message: message.trim(),
            type,
          },
        }
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setFeedback(
        `Announcement published successfully. ${data.notificationsSent ?? 0} student notifications sent.`
      );

      setTitle("");
      setMessage("");
      setType("general");

      await loadAnnouncements();
    } catch (error) {
      console.error("Announcement publishing error:", error);
      setFeedback(error.message || "Unable to publish announcement.");
    } finally {
      setPublishing(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    sessionStorage.removeItem("studyvaultAdmin");
    navigate("/admin-login");
  };
  const saveAdminProfile = async (e) => {
  e.preventDefault();

  setSavingProfile(true);

  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError || !userData?.user) {
    setSavingProfile(false);
    alert("Admin session not found. Please log in again.");
    return;
  }

  const { error } = await supabase
    .from("admins")
    .update({
      full_name: profile.full_name,
      phone_number: profile.phone_number,
    })
    .eq("id", userData.user.id);

  setSavingProfile(false);

  if (error) {
    alert("Could not update profile: " + error.message);
    return;
  }

  const updatedAdmin = {
    ...admin,
    full_name: profile.full_name,
  };

  sessionStorage.setItem(
    "studyvaultAdmin",
    JSON.stringify(updatedAdmin)
  );

  alert("Admin profile updated successfully!");
  setShowProfile(false);
};
const uploadAdminPhoto = async (e) => {
  const file = e.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Please select an image.");
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    alert("Image must not exceed 2MB.");
    return;
  }

  setUploadingPhoto(true);

  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError || !userData?.user) {
    setUploadingPhoto(false);
    alert("Admin session not found. Please log in again.");
    return;
  }

  const filePath =
    `${userData.user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

  const { error: uploadError } = await supabase.storage
    .from("admin-profiles")
    .upload(filePath, file);

  if (uploadError) {
    setUploadingPhoto(false);
    alert("Photo upload failed: " + uploadError.message);
    return;
  }

  const { data: imageData } = supabase.storage
    .from("admin-profiles")
    .getPublicUrl(filePath);

  const photoUrl = imageData.publicUrl;

  const { error: updateError } = await supabase
    .from("admins")
    .update({ profile_photo: photoUrl })
    .eq("id", userData.user.id);

  setUploadingPhoto(false);

  if (updateError) {
    alert("Could not save profile picture: " + updateError.message);
    return;
  }

  setProfile((prev) => ({
    ...prev,
    profile_photo: photoUrl,
  }));

  alert("Profile picture updated successfully!");

  e.target.value = "";
};
  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <div className="dashboard-logo">
          <img src="/studyvault-logo.png" alt="StudyVault Logo" />
          <h2>STUDYVAULT</h2>
        </div>

        <p className="sidebar-heading">MAIN MENU</p>

        <nav className="admin-menu">
          <button onClick={() => navigate("/admin-dashboard")}>
            Dashboard
          </button>
<button onClick={() => navigate("/admin-payments")}>
  Payments
</button>

<button onClick={() => navigate("/admin-upload-materials")}>
  Upload Materials
</button>

<button className="active">
  Announcements
</button>
        </nav>

        <button className="admin-logout" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <h1>Announcements</h1>
            <p>Share important information with StudyVault students.</p>
          </div>
        </header>

        {feedback && (
          <div className="admin-message">
            {feedback}
          </div>
        )}

        <section className="announcement-form-card">
          <h2>Publish New Announcement</h2>

          <form onSubmit={handlePublish}>
            <label>Announcement Title</label>

            <input
              type="text"
              placeholder="Enter announcement title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <label>Announcement Category</label>

            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="general">General Announcement</option>
              <option value="academic">Academic Update</option>
              <option value="maintenance">Maintenance Notice</option>
              <option value="important">Important Announcement</option>
            </select>

            <label>Announcement Message</label>

            <textarea
              placeholder="Write your announcement here..."
              rows="7"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />

            <button type="submit" disabled={publishing}>
              {publishing ? "Publishing..." : "Publish Announcement"}
            </button>
          </form>
        </section>

        <section className="announcement-history">
          <h2>Published Announcements</h2>

          {loading ? (
            <p>Loading announcements...</p>
          ) : announcements.length === 0 ? (
            <p>No announcements have been published yet.</p>
          ) : (
            announcements.map((announcement) => (
              <article
                className="announcement-history-card"
                key={announcement.id}
              >
                <div>
                  <span className={`announcement-tag ${announcement.type}`}>
                    {announcement.type}
                  </span>

                  <h3>{announcement.title}</h3>
                  <p>{announcement.message}</p>

                  <small>
                    {new Date(announcement.created_at).toLocaleString()}
                  </small>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminAnnouncements;