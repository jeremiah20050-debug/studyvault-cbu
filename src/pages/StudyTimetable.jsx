import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import StudyVaultLoader from "../components/StudyVaultLoader";

const days = [
  { id: "monday", name: "Monday" },
  { id: "tuesday", name: "Tuesday" },
  { id: "wednesday", name: "Wednesday" },
  { id: "thursday", name: "Thursday" },
  { id: "friday", name: "Friday" },
  { id: "saturday", name: "Saturday" },
  { id: "sunday", name: "Sunday" },
];

const emptySchedule = {
  monday: [],
  tuesday: [],
  wednesday: [],
  thursday: [],
  friday: [],
  saturday: [],
  sunday: [],
};

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getWeekDates() {
  const today = new Date();
  const monday = new Date(today);

  const day = today.getDay();
  monday.setDate(today.getDate() - (day === 0 ? 6 : day - 1));

  return days.map((item, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);

    return {
      ...item,
      date,
      dateKey: getLocalDateKey(date),
    };
  });
}

function getWeekRange(weekStart, weekEnd) {
  const start = new Date(`${weekStart}T12:00:00`);
  const end = new Date(`${weekEnd}T12:00:00`);

  const startDay = start.getDate();
  const endDay = end.getDate();

  const startMonth = start.toLocaleDateString("en-GB", {
    month: "short",
  });

  const endMonth = end.toLocaleDateString("en-GB", {
    month: "short",
  });

  const startYear = start.getFullYear();
  const endYear = end.getFullYear();

  if (startYear !== endYear) {
    return `${startDay} ${startMonth} ${startYear} – ${endDay} ${endMonth} ${endYear}`;
  }

  if (startMonth === endMonth) {
    return `${startDay}–${endDay} ${endMonth} ${endYear}`;
  }

  return `${startDay} ${startMonth} – ${endDay} ${endMonth} ${endYear}`;
}

// THE SAME CALCULATION IS USED FOR THE REPORT AND HISTORY.
function calculateWeeklyPerformance(schedule, completionLog, weekDates) {
  const plannedDays = weekDates.filter(
    (day) => (schedule?.[day.id] || []).length > 0
  );

  const completedDays = plannedDays.filter(
    (day) => completionLog?.[day.dateKey] === true
  );

  const percentage =
    plannedDays.length > 0
      ? Math.round((completedDays.length / plannedDays.length) * 100)
      : 0;

  return {
    plannedDays: plannedDays.length,
    completedDays: completedDays.length,
    percentage,
  };
}

function StudyTimetable() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [coursesLoading, setCoursesLoading] = useState(false);

  const [studentId, setStudentId] = useState(null);
  const [programmeId, setProgrammeId] = useState(null);
  const [programmeName, setProgrammeName] = useState("");

  const [selectedYear, setSelectedYear] = useState("1");
  const [courses, setCourses] = useState([]);

  const [schedule, setSchedule] = useState(emptySchedule);
  const [completionLog, setCompletionLog] = useState({});

  const [weeklyHistory, setWeeklyHistory] = useState([]);

  const [hasTimetable, setHasTimetable] = useState(false);
  const [showForm, setShowForm] = useState(true);

  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const weekDates = getWeekDates();
  const todayKey = getLocalDateKey();

  const weekStart = weekDates[0].dateKey;
  const weekEnd = weekDates[6].dateKey;

  const weeklyStats = calculateWeeklyPerformance(
    schedule,
    completionLog,
    weekDates
  );

  const weeklyPercentage = weeklyStats.percentage;

  const getWeeklyMessage = () => {
    if (weeklyStats.plannedDays === 0) {
      return "Create your study plan to start tracking your weekly progress.";
    }

    if (weeklyPercentage < 40) {
      return "Don't give up! Every new week is another opportunity to improve. Stay focused!";
    }

    if (weeklyPercentage < 60) {
      return "You're making progress. Try to be more consistent next week!";
    }

    if (weeklyPercentage < 80) {
      return "Good work! You're building a strong study habit. Keep going!";
    }

    if (weeklyPercentage < 100) {
      return "Excellent! You're very close to achieving your weekly goal. Keep pushing!";
    }

    return "Outstanding! You completed your entire weekly study plan. Keep that spirit!";
  };

  // LOAD WEEKLY PERFORMANCE HISTORY
  const loadWeeklyHistory = async (userId) => {
    const { data, error } = await supabase
      .from("student_weekly_performance")
      .select("*")
      .eq("student_id", userId)
      .order("week_start", { ascending: false });

    if (error) throw error;

    setWeeklyHistory(data || []);
  };

  // SAVE OR UPDATE THE CURRENT WEEK'S PERFORMANCE
  const saveWeeklyRecord = async (
    userId,
    currentSchedule,
    currentCompletionLog
  ) => {
    const { data: existingRecord, error: fetchError } =
      await supabase
        .from("student_weekly_performance")
        .select("*")
        .eq("student_id", userId)
        .eq("week_start", weekStart)
        .maybeSingle();

    if (fetchError) throw fetchError;

    // ALWAYS USE THE LATEST TIMETABLE.
    // NEVER USE AN OLD SCHEDULE SNAPSHOT.
    const weeklySchedule = currentSchedule;

    const weeklyCompletionLog = {
      ...(existingRecord?.completion_log || {}),
      ...currentCompletionLog,
    };

    const stats = calculateWeeklyPerformance(
      weeklySchedule,
      weeklyCompletionLog,
      weekDates
    );

    const record = {
      student_id: userId,
      week_start: weekStart,
      week_end: weekEnd,
      planned_days: stats.plannedDays,
      completed_days: stats.completedDays,
      percentage: stats.percentage,
      completion_log: weeklyCompletionLog,
      schedule_snapshot: weeklySchedule,
      updated_at: new Date().toISOString(),
    };

    // UPSERT UPDATES THE EXISTING WEEK INSTEAD OF CREATING ANOTHER.
    const { error: saveError } = await supabase
      .from("student_weekly_performance")
      .upsert(record, {
        onConflict: "student_id,week_start",
      });

    if (saveError) throw saveError;

    await loadWeeklyHistory(userId);
  };

  // LOAD STUDENT, PROGRAMME AND SAVED TIMETABLE
  useEffect(() => {
    const loadStudentTimetable = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;

        if (!user) {
          throw new Error("Please log in to access your timetable.");
        }

        setStudentId(user.id);

        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("id, programme")
            .eq("id", user.id)
            .single();

        if (profileError) throw profileError;

        if (!profile?.programme) {
          throw new Error("Your registered programme could not be found.");
        }

        setProgrammeName(profile.programme);

        const { data: programme, error: programmeError } =
          await supabase
            .from("programmes")
            .select("id, name")
            .ilike("name", profile.programme.trim())
            .maybeSingle();

        if (programmeError) throw programmeError;

        if (!programme) {
          throw new Error("Your programme was not found.");
        }

        setProgrammeId(programme.id);

        const { data: savedTimetable, error: timetableError } =
          await supabase
            .from("student_timetables")
            .select("*")
            .eq("student_id", user.id)
            .maybeSingle();

        if (timetableError) throw timetableError;

        let currentSchedule = { ...emptySchedule };
        let currentCompletionLog = {};

        if (savedTimetable) {
          currentSchedule = {
            ...emptySchedule,
            ...(savedTimetable.schedule || {}),
          };

          currentCompletionLog =
            savedTimetable.completion_log || {};

          if (
            savedTimetable.study_year &&
            Number(savedTimetable.study_year) >= 1 &&
            Number(savedTimetable.study_year) <= 7
          ) {
            setSelectedYear(String(savedTimetable.study_year));
          }

          setHasTimetable(true);
          setShowForm(false);
        } else {
          setHasTimetable(false);
          setShowForm(true);
        }

        setSchedule(currentSchedule);
        setCompletionLog(currentCompletionLog);

        if (savedTimetable) {
          await saveWeeklyRecord(
            user.id,
            currentSchedule,
            currentCompletionLog
          );
        } else {
          await loadWeeklyHistory(user.id);
        }
      } catch (error) {
        console.error("TIMETABLE LOADING ERROR:", error);

        setErrorMessage(
          error.message || "Unable to load your timetable."
        );
      } finally {
        setLoading(false);
      }
    };

    loadStudentTimetable();
  }, []);

  // LOAD ALL COURSES FOR THE REGISTERED PROGRAMME
  useEffect(() => {
    if (!programmeId) return;

    const loadCourses = async () => {
      try {
        setCoursesLoading(true);

        const { data, error } = await supabase
          .from("courses")
          .select(`
            id,
            programme_id,
            course_code,
            course_name,
            study_year
          `)
          .eq("programme_id", programmeId)
          .order("study_year", { ascending: true })
          .order("course_code", { ascending: true });

        if (error) throw error;

        setCourses(data || []);
      } catch (error) {
        console.error("COURSE LOADING ERROR:", error);

        setErrorMessage(
          error.message || "Unable to load courses."
        );

        setCourses([]);
      } finally {
        setCoursesLoading(false);
      }
    };

    loadCourses();
  }, [programmeId]);

  // COURSES FOR THE SELECTED ACADEMIC YEAR
  const visibleCourses = courses.filter(
    (course) =>
      Number(course.study_year) === Number(selectedYear)
  );

  // AVAILABLE ACADEMIC YEARS
  const academicYears = [
    ...new Set(
      courses
        .map((course) => Number(course.study_year))
        .filter((year) => year >= 1 && year <= 7)
    ),
  ].sort((a, b) => a - b);

  // CHANGE YEAR WITHOUT CLEARING COURSE SELECTIONS
  const handleYearChange = (event) => {
    setSelectedYear(event.target.value);
    setMessage("");
    setErrorMessage("");
  };

  // ADD OR REMOVE A COURSE
  const toggleCourse = (day, courseId) => {
    setSchedule((previous) => {
      const currentCourses = previous[day] || [];

      const updatedCourses = currentCourses.includes(courseId)
        ? currentCourses.filter((id) => id !== courseId)
        : [...currentCourses, courseId];

      return {
        ...previous,
        [day]: updatedCourses,
      };
    });

    setMessage("");
  };

  // SAVE TIMETABLE
  const saveTimetable = async () => {
    try {
      setSaving(true);
      setMessage("");
      setErrorMessage("");

      if (!studentId || !programmeId) {
        throw new Error("Student information is missing.");
      }

      const hasSelectedCourses = days.some(
        (day) => (schedule[day.id] || []).length > 0
      );

      if (!hasSelectedCourses) {
        throw new Error(
          "Please select at least one course before saving your timetable."
        );
      }

      const { error } = await supabase
        .from("student_timetables")
        .upsert(
          {
            student_id: studentId,
            programme_id: programmeId,
            study_year: Number(selectedYear),
            schedule,
            completion_log: completionLog,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "student_id",
          }
        );

      if (error) throw error;

      // RECALCULATE AND UPDATE THE CURRENT WEEK'S HISTORY
      // USING THE NEWLY SAVED TIMETABLE.
      await saveWeeklyRecord(
        studentId,
        schedule,
        completionLog
      );

      setHasTimetable(true);
      setShowForm(false);

      setMessage(
        "Your timetable and weekly performance record have been updated successfully!"
      );
    } catch (error) {
      console.error("SAVE TIMETABLE ERROR:", error);

      setErrorMessage(
        error.message || "Unable to save your timetable."
      );
    } finally {
      setSaving(false);
    }
  };

  // MARK TODAY AS STUDIED
 // MARK TODAY AS STUDIED — REQUIRE MATERIAL ACTIVITY
const toggleTodayCompletion = async () => {
  try {
    if (!studentId) return;

    const today = weekDates.find(
      (day) => day.dateKey === todayKey
    );

    if (!today) return;

    const plannedCourseIds = schedule[today.id] || [];

    if (plannedCourseIds.length === 0) {
      throw new Error("You have no courses scheduled for today.");
    }

    const alreadyCompleted = completionLog[todayKey] === true;

    setSaving(true);
    setMessage("");
    setErrorMessage("");

    // CHECK MATERIAL ACTIVITY WHEN MARKING AS STUDIED.
    // UNCHECKING AN ALREADY COMPLETED DAY DOES NOT REQUIRE ACTIVITY.
    if (!alreadyCompleted) {
      const { data: activityRows, error: activityError } =
        await supabase
          .from("student_daily_material_activity")
          .select("course_id")
          .eq("student_id", studentId)
          .eq("activity_date", todayKey)
          .in("course_id", plannedCourseIds);

      if (activityError) throw activityError;

      const studiedCourseIds = new Set(
        (activityRows || []).map((row) => String(row.course_id))
      );

      const missingCourses = plannedCourseIds
        .filter(
          (courseId) =>
            !studiedCourseIds.has(String(courseId))
        )
        .map((courseId) => {
          const course = courseMap[courseId];
          return course?.course_code || "Unknown course";
        });

      if (missingCourses.length > 0) {
        throw new Error(
          `Please open at least one study material for ${missingCourses.join(
            ", "
          )} before marking today as studied.`
        );
      }
    }

    const updatedLog = {
      ...completionLog,
      [todayKey]: !alreadyCompleted,
    };

    const { error } = await supabase
      .from("student_timetables")
      .update({
        completion_log: updatedLog,
        updated_at: new Date().toISOString(),
      })
      .eq("student_id", studentId);

    if (error) throw error;

    await saveWeeklyRecord(
      studentId,
      schedule,
      updatedLog
    );

    setCompletionLog(updatedLog);

    setMessage(
      alreadyCompleted
        ? "Today's study record has been unchecked."
        : "Congratulations! You completed all your scheduled courses today."
    );

  } catch (error) {
    console.error("STUDY TRACKING ERROR:", error);

    setErrorMessage(
      error.message || "Unable to update study progress."
    );

  } finally {
    setSaving(false);
  }
};

  // GET DAY STATUS
  const getDayStatus = (dayId, dateKey) => {
    if ((schedule[dayId] || []).length === 0) {
      return "rest-day";
    }

    if (completionLog[dateKey] === true) {
      return "completed";
    }

    if (dateKey < todayKey) {
      return "missed";
    }

    return "pending";
  };

  // FORMAT DATE
  const formatDate = (date) => {
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    });
  };

  // RESET CURRENT FORM
  const resetTimetable = () => {
    const confirmReset = window.confirm(
      "Are you sure you want to clear all course selections from every academic year?"
    );

    if (!confirmReset) return;

    setSchedule({ ...emptySchedule });
    setMessage("");
    setErrorMessage("");
  };

  if (loading) {
    return <StudyVaultLoader />;
  }

  // COURSE LOOKUP
  const courseMap = {};

  courses.forEach((course) => {
    courseMap[course.id] = course;
  });

  return (
    <div className="study-timetable-page">
      <style>{`
        .study-timetable-page {
          min-height: 85vh;
          padding: 35px 18px 60px;
          background: #f3f6fb;
          color: #172d55;
          box-sizing: border-box;
        }

        .timetable-container {
          max-width: 1150px;
          margin: auto;
        }

        .timetable-heading {
          margin-bottom: 25px;
        }

        .timetable-heading h1 {
          font-size: 29px;
          margin: 0 0 9px;
        }

        .timetable-heading p {
          color: #64748b;
          line-height: 1.6;
          margin: 0;
        }

        .timetable-card {
          background: white;
          padding: 23px;
          border-radius: 15px;
          margin-bottom: 20px;
          box-shadow: 0 5px 20px rgba(23,45,85,0.05);
        }

        .timetable-settings {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 15px;
        }

        .programme-information {
          color: #64748b;
          font-size: 13px;
          margin-top: 10px;
        }

        .year-selector {
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: 100%;
          max-width: 350px;
          margin-top: 20px;
        }

        .year-selector label {
          font-size: 13px;
          font-weight: 800;
          color: #172d55;
        }

        .year-selector select {
          width: 100%;
          padding: 13px;
          border: 1px solid #dbe3ed;
          border-radius: 9px;
          background: white;
          color: #172d55;
          font-size: 14px;
          outline: none;
        }

        .year-selector select:focus {
          border-color: #36ad70;
        }

        .year-description {
          color: #64748b;
          font-size: 12px;
          line-height: 1.5;
        }

        .day-form-card {
          background: white;
          padding: 22px;
          border-radius: 14px;
          margin-bottom: 15px;
          border: 1px solid #e8edf4;
          box-shadow: 0 4px 14px rgba(23,45,85,0.04);
        }

        .day-form-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 17px;
          padding-bottom: 13px;
          border-bottom: 1px solid #edf1f6;
        }

        .day-form-heading h2 {
          margin: 0;
          font-size: 19px;
        }

        .day-form-heading span {
          font-size: 12px;
          color: #64748b;
          background: #f1f5f9;
          padding: 6px 10px;
          border-radius: 20px;
        }

        .year-course-heading {
          font-size: 14px;
          font-weight: 800;
          color: #172d55;
          background: #f1f5f9;
          padding: 11px 13px;
          border-radius: 8px;
          margin-bottom: 10px;
        }

        .course-option {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 13px;
          margin-bottom: 9px;
          border: 1px solid #e8edf4;
          border-radius: 9px;
          cursor: pointer;
          transition: 0.2s;
        }

        .course-option:hover {
          background: #f0fff6;
          border-color: #36ad70;
        }

        .course-option input {
          width: 18px;
          height: 18px;
          accent-color: #36ad70;
          flex-shrink: 0;
        }

        .course-option strong {
          color: #172d55;
          margin-right: 7px;
        }

        .course-option span {
          font-size: 14px;
          line-height: 1.5;
        }

        .course-year-tag {
          display: inline-block;
          margin-left: 8px;
          padding: 3px 7px;
          border-radius: 20px;
          background: #e8eef7;
          color: #475569;
          font-size: 10px;
          font-weight: 700;
        }

        .empty-day {
          padding: 14px;
          background: #f8fafc;
          border-radius: 9px;
          color: #94a3b8;
          font-size: 13px;
        }

        .timetable-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 22px;
        }

        .primary-button,
        .secondary-button {
          padding: 13px 22px;
          border: none;
          border-radius: 9px;
          font-weight: 700;
          font-size: 14px;
          cursor: pointer;
          transition: 0.2s;
        }

        .primary-button {
          background: #36ad70;
          color: white;
        }

        .primary-button:hover {
          background: #26935b;
        }

        .secondary-button {
          background: #e8eef7;
          color: #172d55;
        }

        .primary-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .calendar-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 15px;
        }

        .calendar-top h2 {
          margin: 0 0 6px;
          font-size: 21px;
        }

        .calendar-top p {
          margin: 0;
          color: #64748b;
          font-size: 13px;
        }

        .calendar-table-wrapper {
          overflow-x: auto;
          background: white;
          border-radius: 13px;
          box-shadow: 0 5px 20px rgba(23,45,85,0.05);
        }

        .calendar-table {
          width: 100%;
          min-width: 700px;
          border-collapse: collapse;
          table-layout: fixed;
        }

        .calendar-table th,
        .calendar-table td {
          box-sizing: border-box;
          text-align: left;
          vertical-align: middle;
        }

        .calendar-table th {
          background: #172d55;
          color: white;
          padding: 16px 12px;
          font-size: 13px;
        }

        .calendar-table td {
          padding: 17px 12px;
          border-bottom: 1px solid #edf1f6;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .calendar-table th:nth-child(1),
        .calendar-table td:nth-child(1) {
          width: 15%;
        }

        .calendar-table th:nth-child(2),
        .calendar-table td:nth-child(2) {
          width: 40%;
        }

        .calendar-table th:nth-child(3),
        .calendar-table td:nth-child(3) {
          width: 25%;
        }

        .calendar-table th:nth-child(4),
        .calendar-table td:nth-child(4) {
          width: 20%;
        }

        .calendar-table tr:last-child td {
          border-bottom: none;
        }

        .calendar-day {
          font-weight: 800;
          color: #172d55;
        }

        .calendar-date {
          display: block;
          color: #94a3b8;
          font-size: 11px;
          margin-top: 5px;
        }

        .calendar-course {
          display: block;
          margin-bottom: 6px;
          color: #475569;
        }

        .calendar-course strong {
          color: #172d55;
          margin-right: 5px;
        }

        .null-course {
          color: #94a3b8;
          font-style: italic;
        }

        .status-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 11px;
          border-radius: 30px;
          font-weight: 700;
          font-size: 12px;
          white-space: nowrap;
        }

        .status-completed {
          color: #166534;
          background: #dcfce7;
        }

        .status-missed {
          color: #b91c1c;
          background: #fee2e2;
        }

        .status-pending {
          color: #92400e;
          background: #fef3c7;
        }

        .status-rest-day {
          color: #475569;
          background: #e2e8f0;
        }

        .study-check-button {
          padding: 8px 12px;
          border: 1px solid #36ad70;
          border-radius: 8px;
          background: white;
          color: #26935b;
          font-weight: 700;
          font-size: 12px;
          cursor: pointer;
          white-space: nowrap;
        }

        .study-check-button.checked {
          background: #36ad70;
          color: white;
        }

        .study-check-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
          .study-action-error {
            margin-top: 8px;
            padding: 9px 10px;
            background: #fee2e2;
            color: #b91c1c;
            border: 1px solid #fecaca;
            border-radius: 8px;
            font-size: 11px;
            line-height: 1.5;
            width: 190px;
            max-width: 100%;
          }

        .calendar-legend {
          display: flex;
          flex-wrap: wrap;
          gap: 18px;
          margin-top: 20px;
          color: #64748b;
          font-size: 12px;
        }

        .legend-item {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .legend-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
        }

        .weekly-performance,
        .history-card {
          margin-top: 28px;
          padding: 25px;
          background: white;
          border-radius: 16px;
          border: 1px solid #e5eaf1;
          box-shadow: 0 5px 20px rgba(23,45,85,0.05);
        }

        .weekly-performance-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 22px;
        }

        .weekly-label {
          color: #36ad70;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.2px;
        }

        .weekly-performance-header h2 {
          color: #172d55;
          font-size: 22px;
          margin: 9px 0 5px;
        }

        .weekly-performance-header p {
          color: #64748b;
          font-size: 13px;
          margin: 0;
        }

        .weekly-percentage {
          font-size: 35px;
          font-weight: 900;
          color: #36ad70;
        }

        .weekly-progress-background {
          width: 100%;
          height: 14px;
          background: #e9eef5;
          border-radius: 20px;
          overflow: hidden;
        }

        .weekly-progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #36ad70, #72d69d);
          border-radius: 20px;
          transition: width 0.5s ease;
        }

        .weekly-progress-details {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 12px;
          color: #64748b;
          font-size: 12px;
        }

        .weekly-encouragement {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 22px;
          padding: 16px;
          background: #f0fff6;
          border-left: 4px solid #36ad70;
          border-radius: 9px;
        }

        .weekly-encouragement span {
          font-size: 25px;
        }

        .weekly-encouragement p {
          color: #24543a;
          font-size: 13px;
          line-height: 1.6;
          margin: 0;
          font-weight: 600;
        }

        .history-card {
          margin-top: 22px;
        }

        .history-heading {
          margin-bottom: 20px;
        }

        .history-heading h2 {
          margin: 0 0 7px;
          font-size: 21px;
          color: #172d55;
        }

        .history-heading p {
          color: #64748b;
          margin: 0;
          font-size: 13px;
          line-height: 1.6;
        }

        .history-table-wrapper {
          width: 100%;
          overflow-x: auto;
        }

        .history-table {
          width: 100%;
          min-width: 650px;
          border-collapse: collapse;
          table-layout: fixed;
        }

        .history-table th,
        .history-table td {
          box-sizing: border-box;
          text-align: left;
          vertical-align: middle;
        }

        .history-table th:nth-child(1),
        .history-table td:nth-child(1) {
          width: 12%;
        }

        .history-table th:nth-child(2),
        .history-table td:nth-child(2) {
          width: 30%;
        }

        .history-table th:nth-child(3),
        .history-table td:nth-child(3) {
          width: 25%;
        }

        .history-table th:nth-child(4),
        .history-table td:nth-child(4) {
          width: 33%;
        }

        .history-table th {
          background: #f1f5f9;
          color: #475569;
          padding: 15px 12px;
          font-size: 12px;
        }

        .history-table td {
          padding: 16px 12px;
          border-bottom: 1px solid #edf1f6;
          font-size: 13px;
          color: #475569;
        }

        .history-table tr:last-child td {
          border-bottom: none;
        }

        .history-percentage {
          color: #26935b;
          font-weight: 800;
        }

        .history-progress {
          width: 100%;
          max-width: 130px;
          height: 8px;
          background: #e9eef5;
          border-radius: 20px;
          overflow: hidden;
          margin-top: 7px;
        }

        .history-progress-fill {
          height: 100%;
          background: #36ad70;
          border-radius: 20px;
        }

        .history-empty {
          padding: 22px;
          text-align: center;
          color: #94a3b8;
          background: #f8fafc;
          border-radius: 10px;
          font-size: 13px;
        }

        .timetable-message,
        .timetable-error {
          padding: 13px;
          border-radius: 9px;
          margin-top: 18px;
          font-size: 13px;
        }

        .timetable-message {
          background: #dcfce7;
          color: #166534;
        }

        .timetable-error {
          background: #fee2e2;
          color: #b91c1c;
        }

        @media (max-width: 600px) {
          .study-timetable-page {
            padding: 24px 11px 45px;
          }

          .timetable-heading h1 {
            font-size: 24px;
          }

          .timetable-card,
          .day-form-card,
          .weekly-performance,
          .history-card {
            padding: 16px;
          }

          .timetable-actions button {
            width: 100%;
          }

          .calendar-top button {
            width: 100%;
          }

          .weekly-performance-header h2 {
            font-size: 19px;
          }

          .weekly-percentage {
            font-size: 28px;
          }

          .weekly-progress-details {
            flex-direction: column;
          }
        }
      `}</style>

      <div className="timetable-container">
        <div className="timetable-heading">
          <h1>📅 Student Study Calendar</h1>

          <p>
            Plan your weekly studies, select courses from different
            academic years and monitor your daily study progress.
          </p>
        </div>

        {/* CREATE OR EDIT TIMETABLE */}
        {showForm ? (
          <>
            <div className="timetable-card timetable-settings">
              <div style={{ width: "100%" }}>
                <h2 style={{ margin: "0 0 7px" }}>
                  {hasTimetable
                    ? "✏️ Edit Timetable"
                    : "📝 Create Timetable"}
                </h2>

                <p style={{
                  color: "#64748b",
                  fontSize: "13px",
                  margin: 0
                }}>
                  Select the courses you plan to study each day.
                  Switch academic years whenever you want. Your
                  previous selections will remain saved.
                </p>

                <div className="programme-information">
                  Programme: <strong>{programmeName}</strong>
                </div>

                <div className="year-selector">
                  <label htmlFor="studyYear">
                    Select Academic Year
                  </label>

                  <select
                    id="studyYear"
                    value={selectedYear}
                    onChange={handleYearChange}
                  >
                    {(academicYears.length > 0
                      ? academicYears
                      : [1, 2, 3, 4, 5, 6, 7]
                    ).map((year) => (
                      <option key={year} value={String(year)}>
                        Year {year}
                      </option>
                    ))}
                  </select>

                  <span className="year-description">
                    All selected courses remain visible and checked,
                    even when you switch academic years. Only
                    unselected courses from the chosen year are added
                    to the list.
                  </span>
                </div>
              </div>
            </div>

            {coursesLoading ? (
              <StudyVaultLoader />
            ) : courses.length === 0 ? (
              <div className="day-form-card">
                <div className="empty-day">
                  No courses are available for your registered programme.
                  Please contact the administrator.
                </div>
              </div>
            ) : (
              days.map((day) => {
                const selectedCourseIds = schedule[day.id] || [];

                /*
                  IMPORTANT COURSE DISPLAY RULE:

                  1. Every selected course from every academic year stays visible.
                  2. Every unselected course from the currently selected year is visible.
                  3. Unselected courses from other years stay hidden.
                  4. All courses remain in their original course-list order.
                  5. Selected courses do not move into another section.
                */

                const coursesToDisplay = courses.filter(
                  (course) =>
                    selectedCourseIds.includes(course.id) ||
                    Number(course.study_year) === Number(selectedYear)
                );

                return (
                  <div className="day-form-card" key={day.id}>
                    <div className="day-form-heading">
                      <h2>{day.name}</h2>

                      <span>
                        {selectedCourseIds.length} selected
                      </span>
                    </div>

                    {coursesToDisplay.length === 0 ? (
                      <div className="empty-day">
                        No courses are available for this day and academic year.
                      </div>
                    ) : (
                      coursesToDisplay.map((course) => {
                        const isSelected =
                          selectedCourseIds.includes(course.id);

                        const isFromAnotherYear =
                          Number(course.study_year) !==
                          Number(selectedYear);

                        return (
                          <label
                            className="course-option"
                            key={course.id}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() =>
                                toggleCourse(day.id, course.id)
                              }
                            />

                            <span>
                              <strong>{course.course_code}</strong>
                              {course.course_name}

                              {isFromAnotherYear && (
                                <small className="course-year-tag">
                                  Year {course.study_year}
                                </small>
                              )}
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                );
              })
            )}

            <div className="timetable-actions">
              <button
                className="primary-button"
                onClick={saveTimetable}
                disabled={
                  saving ||
                  coursesLoading ||
                  courses.length === 0
                }
              >
                {saving ? "Saving..." : "💾 Save My Timetable"}
              </button>

              <button
                className="secondary-button"
                onClick={resetTimetable}
              >
                Clear Selections
              </button>

              {hasTimetable && (
                <button
                  className="secondary-button"
                  onClick={() => {
                    setShowForm(false);
                    setMessage("");
                  }}
                >
                  Cancel Editing
                </button>
              )}
            </div>
          </>
        ) : (
          /* SAVED STUDENT CALENDAR */
          <>
            <div className="timetable-card calendar-top">
              <div>
                <h2>📖 My Weekly Study Timetable</h2>

                <p>
                  {programmeName} · Courses from your selected academic years
                </p>
              </div>

              <button
                className="primary-button"
                onClick={() => {
                  setShowForm(true);
                  setMessage("");
                  setErrorMessage("");
                }}
              >
                ✏️ Edit Timetable
              </button>
            </div>

            <div className="calendar-table-wrapper">
              <table className="calendar-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Courses to Study</th>
                    <th>Study Progress</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {weekDates.map((day) => {
                    const status = getDayStatus(
                      day.id,
                      day.dateKey
                    );

                    const selectedCourses =
                      schedule[day.id] || [];

                    return (
                      <tr key={day.id}>
                        <td>
                          <span className="calendar-day">
                            {day.name}
                          </span>

                          <span className="calendar-date">
                            {formatDate(day.date)}
                          </span>
                        </td>

                        <td>
                          {selectedCourses.length === 0 ? (
                            <span className="null-course">
                              NULL
                            </span>
                          ) : (
                            selectedCourses.map((courseId) => {
                              const course = courseMap[courseId];

                              return (
                                <span
                                  className="calendar-course"
                                  key={courseId}
                                >
                                  {course ? (
                                    <>
                                      <strong>
                                        {course.course_code}
                                      </strong>

                                      {course.course_name}

                                      <small style={{
                                        display: "block",
                                        color: "#94a3b8",
                                        marginTop: "3px"
                                      }}>
                                        Year {course.study_year}
                                      </small>
                                    </>
                                  ) : (
                                    "Course"
                                  )}
                                </span>
                              );
                            })
                          )}
                        </td>

                        <td>
                          {status === "completed" && (
                            <span className="status-badge status-completed">
                              ✓ Studied
                            </span>
                          )}

                          {status === "missed" && (
                            <span className="status-badge status-missed">
                              ✗ Missed
                            </span>
                          )}

                          {status === "pending" && (
                            <span className="status-badge status-pending">
                              ◷ Pending
                            </span>
                          )}

                          {status === "rest-day" && (
                            <span className="status-badge status-rest-day">
                              ☕ Rest Day
                            </span>
                          )}
                        </td>

                        <td>
                          {status === "rest-day" ? (
                            <span style={{ color: "#64748b" }}>
                              Rest Day
                            </span>
                          ) : day.dateKey === todayKey ? (
                            <div>
                              <button
                                className={`study-check-button ${
                                  status === "completed" ? "checked" : ""
                                }`}
                                onClick={toggleTodayCompletion}
                                disabled={saving}
                              >
                                {status === "completed"
                                  ? "✓ Studied"
                                  : "☐ Mark Studied"}
                              </button>

                              {errorMessage && (
                                <div className="study-action-error">
                                  ⚠️ {errorMessage}
                                </div>
                              )}
                            </div>
                          ) : day.dateKey < todayKey ? (
                            <span style={{ color: "#94a3b8" }}>
                              Day ended
                            </span>
                          ) : (
                            <span style={{ color: "#94a3b8" }}>
                              Upcoming
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* CALENDAR LEGEND */}
            <div className="calendar-legend">
              <div className="legend-item">
                <span
                  className="legend-dot"
                  style={{ background: "#36ad70" }}
                />
                Studied
              </div>

              <div className="legend-item">
                <span
                  className="legend-dot"
                  style={{ background: "#ef4444" }}
                />
                Missed
              </div>

              <div className="legend-item">
                <span
                  className="legend-dot"
                  style={{ background: "#f59e0b" }}
                />
                Pending
              </div>

              <div className="legend-item">
                <span
                  className="legend-dot"
                  style={{ background: "#94a3b8" }}
                />
                Rest Day
              </div>
            </div>

            {/* WEEKLY PERFORMANCE REPORT */}
            <div className="weekly-performance">
              <div className="weekly-performance-header">
                <div>
                  <span className="weekly-label">
                    WEEKLY STUDY PERFORMANCE
                  </span>

                  <h2>📊 Your Weekly Report</h2>

                  <p>
                    Week: {getWeekRange(weekStart, weekEnd)}
                  </p>
                </div>

                <div className="weekly-percentage">
                  {weeklyPercentage}%
                </div>
              </div>

              <div className="weekly-progress-background">
                <div
                  className="weekly-progress-fill"
                  style={{
                    width: `${weeklyPercentage}%`,
                  }}
                />
              </div>

              <div className="weekly-progress-details">
                <span>
                  {weeklyStats.completedDays} of{" "}
                  {weeklyStats.plannedDays} study days completed
                </span>

                <span>
                  {weeklyStats.plannedDays === 0
                    ? "No study days planned"
                    : weeklyPercentage === 100
                    ? "Weekly goal achieved!"
                    : "Keep improving!"}
                </span>
              </div>

              <div className="weekly-encouragement">
                <span>💬</span>
                <p>{getWeeklyMessage()}</p>
              </div>
            </div>

            {/* WEEKLY HISTORY */}
            <div className="history-card">
              <div className="history-heading">
                <h2>📚 Study Performance History</h2>

                <p>
                  Your previous weekly study records are saved here.
                  You can review your performance over time.
                </p>
              </div>

              {weeklyHistory.length === 0 ? (
                <div className="history-empty">
                  Your weekly study history will appear here.
                </div>
              ) : (
                <div className="history-table-wrapper">
                  <table className="history-table">
                    <thead>
                      <tr>
                        <th>Week</th>
                        <th>Date Range</th>
                        <th>Completed Days</th>
                        <th>Performance</th>
                      </tr>
                    </thead>

                    <tbody>
                      {weeklyHistory.map((record, index) => {
                        /*
                          IMPORTANT:

                          For the current week, display the same
                          live calculation used by the report above.

                          Older weeks continue using their saved records.
                        */

                        const isCurrentWeek =
                          record.week_start === weekStart;

                        const displayedStats = isCurrentWeek
                          ? weeklyStats
                          : {
                              plannedDays: Number(record.planned_days || 0),
                              completedDays: Number(record.completed_days || 0),
                              percentage: Number(record.percentage || 0),
                            };

                        const displayedPercentage =
                          displayedStats.percentage;

                        return (
                          <tr key={record.id}>
                            <td>
                              Week {weeklyHistory.length - index}
                            </td>

                            <td>
                              {getWeekRange(
                                record.week_start,
                                record.week_end
                              )}
                            </td>

                            <td>
                              {displayedStats.completedDays} /{" "}
                              {displayedStats.plannedDays}
                            </td>

                            <td>
                              <span className="history-percentage">
                                {displayedPercentage}%
                              </span>

                              <div className="history-progress">
                                <div
                                  className="history-progress-fill"
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      Math.max(
                                        0,
                                        displayedPercentage
                                      )
                                    )}%`,
                                  }}
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {message && (
          <div className="timetable-message">
            {message}
          </div>
        )}
      </div>
    </div>
  );
}

export default StudyTimetable;