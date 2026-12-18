import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";


function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [timeLeft, setTimeLeft] = useState("");

  // NOTIFICATION STATES
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState(null);

  // MESSAGE SELECTION STATES
  const [selectedMessageIds, setSelectedMessageIds] = useState([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [deletingMessages, setDeletingMessages] = useState(false);

  const longPressTimer = useRef(null);
  const longPressTriggered = useRef(false);
  const notificationRef = useRef(null);
  const navigate = useNavigate();

  const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;

  // SELECT OR DESELECT A MESSAGE
  const toggleMessageSelection = (id) => {
    setSelectedMessageIds((previous) => {
      const updated = previous.includes(id)
        ? previous.filter((messageId) => messageId !== id)
        : [...previous, id];

      setSelectionMode(updated.length > 0);
      return updated;
    });
  };

  // START LONG PRESS
  const startMessageLongPress = (id) => {
    longPressTriggered.current = false;

    longPressTimer.current = setTimeout(() => {
      longPressTriggered.current = true;
      setSelectionMode(true);

      setSelectedMessageIds((previous) =>
        previous.includes(id) ? previous : [...previous, id]
      );
    }, 500);
  };

  // CANCEL LONG PRESS
  const cancelMessageLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  // SELECT ALL MESSAGES
  const selectAllConversationMessages = () => {
    const messageIds =
      selectedConversation?.messages?.map((message) => message.id) || [];

    setSelectedMessageIds(messageIds);
    setSelectionMode(messageIds.length > 0);
  };

  // CANCEL SELECTION
  const cancelMessageSelection = () => {
    setSelectedMessageIds([]);
    setSelectionMode(false);
    cancelMessageLongPress();
  };

  // DELETE SELECTED MESSAGES
  const deleteSelectedMessages = async () => {
    if (!selectedMessageIds.length || !selectedConversation) return;

    try {
      setDeletingMessages(true);

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Please log in again.");

      const idsToDelete = [...selectedMessageIds];

      const { error } = await supabase
        .from("notifications")
        .delete()
        .in("id", idsToDelete)
        .eq("user_id", user.id);

      if (error) throw error;

      setNotifications((previous) =>
        previous.filter((message) => !idsToDelete.includes(message.id))
      );

      setSelectedConversation((previous) => {
        if (!previous) return null;

        const remainingMessages = previous.messages.filter(
          (message) => !idsToDelete.includes(message.id)
        );

        if (remainingMessages.length === 0) return null;

        return {
          ...previous,
          messages: remainingMessages,
        };
      });

      cancelMessageSelection();
    } catch (error) {
      console.error("Delete messages error:", error);
      alert(error.message || "Failed to delete selected messages.");
    } finally {
      setDeletingMessages(false);
    }
  };

  // NOTIFICATION CONVERSATION CATEGORIES
  const conversations = [
    {
      id: "subscription",
      name: "Subscription",
      description: "Payments and subscription updates",
      icon: "S",
    },
    {
      id: "account",
      name: "Account Update",
      description: "Password and account information",
      icon: "A",
    },
    {
      id: "registration",
      name: "Registration",
      description: "Welcome messages and free trials",
      icon: "R",
    },
    {
      id: "announcement",
      name: "StudyVault Announcement",
      description: "News and important updates",
      icon: "N",
    },
  ];

  // DETERMINE CONVERSATION CATEGORY
  const getConversationId = (notification) => {
    const title = (notification.title || "").toLowerCase();
    const category = (notification.category || "").toLowerCase();

    if (category === "subscription") return "subscription";
    if (category === "announcement") return "announcement";
    if (category === "account") return "account";
    if (category === "registration") return "registration";

    if (
      title.includes("registration") ||
      title.includes("account created") ||
      title.includes("welcome") ||
      title.includes("trial")
    ) {
      return "registration";
    }

    return "account";
  };

  // GROUP NOTIFICATIONS
  const groupedConversations = conversations
    .map((conversation) => {
      const messages = notifications
        .filter(
          (notification) =>
            getConversationId(notification) === conversation.id
        )
        .sort(
          (a, b) =>
            new Date(a.created_at) - new Date(b.created_at)
        );

      return {
        ...conversation,
        messages,
        unreadCount: messages.filter(
          (message) => !message.is_read
        ).length,
        latestMessage: messages[messages.length - 1] || null,
      };
    })
    .filter((conversation) => conversation.messages.length > 0)
    .sort(
      (a, b) =>
        new Date(b.latestMessage.created_at) -
        new Date(a.latestMessage.created_at)
    );

  // TOTAL UNREAD MESSAGES
  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  // LOAD LOGGED-IN USER FROM EXISTING SESSION
  const loadUser = () => {
    try {
      const sessionUser = JSON.parse(
        sessionStorage.getItem("studyvaultLoggedIn") || "null"
      );

      setLoggedInUser(sessionUser);
    } catch (error) {
      console.error("LOAD USER ERROR:", error);
      setLoggedInUser(null);
    }
  };

  // LOAD STUDENT NOTIFICATIONS
  const loadNotifications = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setNotifications([]);
        return;
      }

      setNotificationLoading(true);

      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;

      setNotifications(data || []);
    } catch (error) {
      console.error("Notification loading error:", error);
    } finally {
      setNotificationLoading(false);
    }
  };

  // MARK NOTIFICATION AS READ
  const markNotificationRead = async (notificationId) => {
    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notificationId);

      if (error) throw error;

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === notificationId
            ? { ...notification, is_read: true }
            : notification
        )
      );

      setSelectedNotification((previous) =>
        previous?.id === notificationId
          ? { ...previous, is_read: true }
          : previous
      );

      setSelectedConversation((previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          messages: previous.messages.map((message) =>
            message.id === notificationId
              ? { ...message, is_read: true }
              : message
          ),
          unreadCount: previous.messages.filter(
            (message) =>
              message.id !== notificationId && !message.is_read
          ).length,
        };
      });
    } catch (error) {
      console.error("Mark notification read error:", error);
    }
  };

  // OPEN ONE MESSAGE
  const handleNotificationClick = async (notification) => {
    setSelectedNotification(notification);

    if (!notification.is_read) {
      await markNotificationRead(notification.id);
    }
  };

  // RETURN TO CONVERSATION
  const handleBackToConversation = () => {
    setSelectedNotification(null);
  };

  // RETURN TO ALL MESSAGES
  const handleBackToNotifications = () => {
    setSelectedNotification(null);
    setSelectedConversation(null);
    cancelMessageSelection();
  };

  // CLOSE NOTIFICATION WINDOW
  const closeNotifications = () => {
    setNotificationOpen(false);
    setSelectedNotification(null);
    setSelectedConversation(null);
    cancelMessageSelection();
  };

  // CLOSE WHEN CLICKING OUTSIDE
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        notificationOpen &&
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        closeNotifications();
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, [notificationOpen]);

  // LOAD USER WHEN NAVBAR STARTS
  useEffect(() => {
    loadUser();

    const interval = setInterval(loadUser, 1000);

    return () => clearInterval(interval);
  }, []);

  // AUTOMATICALLY LOAD NOTIFICATIONS
  useEffect(() => {
    if (!loggedInUser) {
      setNotifications([]);
      setNotificationOpen(false);
      setSelectedNotification(null);
      setSelectedConversation(null);
      return;
    }

    loadNotifications();

    const interval = setInterval(loadNotifications, 30000);

    return () => clearInterval(interval);
  }, [Boolean(loggedInUser)]);

  // PREVENT PAGE SCROLL WHEN DRAWER OR NOTIFICATIONS ARE OPEN
  useEffect(() => {
    const shouldLockScroll = menuOpen || notificationOpen;

    document.body.style.overflow = shouldLockScroll ? "hidden" : "";

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        closeNotifications();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen, notificationOpen]);

  // START FREE TRIAL
  const startFreeTrial = async () => {
    if (!loggedInUser) {
      alert("Please log in first.");
      navigate("/login");
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke(
        "student-start-trial"
      );

      if (error) {
        console.error("START TRIAL ERROR:", error);

        alert(
          error.context?.message ||
          error.message ||
          "Could not start your free trial."
        );
        return;
      }

      if (data?.error) {
        alert(data.error);
        return;
      }

      const updatedUser = {
        ...loggedInUser,
        trialUsed: true,
        trialStart: data.trialStartDate,
        trialStartDate: data.trialStartDate,
        trialEndDate: data.trialEndDate,
        subscriptionStatus: data.subscriptionStatus,
        subscriptionActive: false,
      };

      sessionStorage.setItem(
        "studyvaultLoggedIn",
        JSON.stringify(updatedUser)
      );

      setLoggedInUser(updatedUser);

      alert("Your 3-day free trial has started!");

      navigate("/");
    } catch (error) {
      console.error("TRIAL ERROR:", error);
      alert("Something went wrong. Please try again.");
    }
  };

  // LOGOUT
  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("SUPABASE LOGOUT ERROR:", error);
        alert("Unable to log out. Please try again.");
        return;
      }

      sessionStorage.removeItem("studyvaultLoggedIn");
      sessionStorage.removeItem("studyvaultLoginTime");

      setNotifications([]);
      setSelectedNotification(null);
      setSelectedConversation(null);
      setNotificationOpen(false);
      setMenuOpen(false);
      setLoggedInUser(null);

      navigate("/", { replace: true });
      window.location.reload();
    } catch (error) {
      console.error("LOGOUT ERROR:", error);
      alert("Something went wrong while logging out.");
    }
  };

  // OPEN REGISTERED STUDENT'S COURSES
  const openMyCourses = async () => {
    // Logged-out visitors go to Schools
    if (!loggedInUser) {
      navigate("/schools");
      return;
    }

    try {
      const programmeName = loggedInUser.programme;

      if (!programmeName) {
        console.error("Programme missing from student session.");
        navigate("/schools");
        return;
      }

      const { data: programme, error } = await supabase
        .from("programmes")
        .select("id")
        .ilike("name", programmeName.trim())
        .maybeSingle();

      if (error) throw error;

      if (!programme) {
        alert("Your registered programme could not be found.");
        return;
      }

      setMenuOpen(false);
      navigate(`/courses?programme=${programme.id}`);
    } catch (error) {
      console.error("OPEN COURSES ERROR:", error);
      alert(error.message || "Unable to open your courses.");
    }
  };

  // CHECK TRIAL STATUS
  const trialActive =
    loggedInUser?.trialStart &&
    Date.now() <
      new Date(loggedInUser.trialStart).getTime() + THREE_DAYS;

  // CHECK SUBSCRIPTION STATUS
  const subscriptionActive =
    loggedInUser?.subscriptionActive &&
    loggedInUser?.subscriptionExpiry &&
    Date.now() <
      new Date(loggedInUser.subscriptionExpiry).getTime();

  // MESSAGE PREVIEW
  const getMessagePreview = (message) => {
    if (!message) return "";

    return message.length > 85
      ? message.substring(0, 85) + "..."
      : message;
  };

  // FORMAT DATE
  const formatNotificationDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-ZM", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // GET DATE HEADING
  const getDateHeading = (date) => {
    const notificationDate = new Date(date);
    const today = new Date();
    const yesterday = new Date();

    yesterday.setDate(today.getDate() - 1);

    const sameDay = (first, second) =>
      first.getDate() === second.getDate() &&
      first.getMonth() === second.getMonth() &&
      first.getFullYear() === second.getFullYear();

    if (sameDay(notificationDate, today)) return "Today";
    if (sameDay(notificationDate, yesterday)) return "Yesterday";

    return notificationDate.toLocaleDateString("en-ZM", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // GROUP MESSAGES BY DATE
  const groupMessagesByDate = (messages) => {
    return messages.reduce((groups, notification) => {
      const heading = getDateHeading(notification.created_at);

      if (!groups[heading]) groups[heading] = [];

      groups[heading].push(notification);

      return groups;
    }, {});
  };

  return (
    <>
      <style>{`
        .top-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: relative;
        }

        .logged-in-topbar {
          min-height: 100px;
          padding: 10px 25px;
          box-sizing: border-box;
          background: #172b50;
          color: white;
        }

        .logged-in-topbar .top-phone {
          margin: auto;
        }

        .top-bar .top-right {
          display: flex;
          align-items: center;
          gap: 15px;
        }

        .drawer-hamburger {
          width: 55px;
          height: 50px;
          border: none;
          border-radius: 7px;
          background: rgba(255,255,255,0.08);
          color: white;
          font-size: 34px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          z-index: 10003;
        }

        .drawer-hamburger:hover {
          background: rgba(255,255,255,0.08);
        }

        .navbar {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          min-height: 95px;
          padding: 10px 25px;
          box-sizing: border-box;
        }

        .nav-links {
          display: flex;
          align-items: center;
          gap: 25px;
        }

        .notification-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .notification-bell {
          position: relative;
          background: transparent;
          border: none;
          color: white;
          font-size: 27px;
          cursor: pointer;
          padding: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .notification-badge {
          position: absolute;
          top: 0;
          right: 0;
          background: #ef4444;
          color: white;
          font-size: 10px;
          font-weight: bold;
          min-width: 17px;
          height: 17px;
          padding: 0 3px;
          border-radius: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-sizing: border-box;
        }

        .notification-dropdown {
          position: absolute;
          top: 55px;
          right: 0;
          width: 420px;
          max-width: calc(100vw - 24px);
          max-height: calc(100vh - 110px);
          background: white;
          color: #172d55;
          border-radius: 16px;
          box-shadow: 0 12px 40px rgba(0,0,0,0.18);
          z-index: 10005;
          overflow: hidden;
        }

        .conversation-avatar img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          border-radius: 50%;
        }

        .notification-header {
          padding: 22px 20px;
          font-weight: bold;
          border-bottom: 1px solid #edf0f4;
          display: flex;
          align-items: center;
          gap: 12px;
          background: #ffffff;
        }

        .notification-header-content {
          flex: 1;
        }

        .notification-header-title {
          font-size: 21px;
          font-weight: 700;
          color: #172d55;
        }

        .notification-header-subtitle {
          font-size: 12px;
          color: #94a3b8;
          font-weight: normal;
          margin-top: 5px;
        }

        .notification-unread-count {
          background: #16a34a;
          color: white;
          border-radius: 20px;
          padding: 4px 9px;
          font-size: 11px;
        }

        .notification-list {
          max-height: min(460px, 65vh);
          overflow-y: auto;
          overflow-x: hidden;
          padding-bottom: 20px;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior: contain;
        }

        .conversation-item {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 17px 18px;
          background: #ffffff;
          border-bottom: 1px solid #f0f2f5;
          cursor: pointer;
          text-align: left;
          width: 100%;
          box-sizing: border-box;
          border-top: none;
          border-left: none;
          border-right: none;
        }

        .conversation-item:hover {
          background: #f8fafc;
        }

        .conversation-item.unread {
          background: #f4fff7;
        }

        .conversation-avatar {
          width: 49px;
          height: 49px;
          min-width: 49px;
          border-radius: 50%;
          background: #edf5ff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
          font-weight: bold;
          color: #172d55;
          overflow: hidden;
        }

        .conversation-content {
          flex: 1;
          min-width: 0;
        }

        .conversation-name {
          font-size: 14px;
          font-weight: 700;
          color: #172d55;
          margin-bottom: 5px;
        }

        .conversation-preview {
          font-size: 12px;
          color: #64748b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 260px;
        }

        .conversation-time {
          font-size: 10px;
          color: #94a3b8;
          margin-top: 6px;
        }

        .conversation-unread {
          background: #16a34a;
          color: white;
          min-width: 19px;
          height: 19px;
          padding: 0 5px;
          border-radius: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: bold;
        }

        .conversation-empty {
          padding: 35px 20px;
          text-align: center;
          color: #94a3b8;
          font-size: 13px;
        }

        .notification-detail {
          background: white;
          padding: 18px;
          max-height: min(520px, 70vh);
          overflow-y: auto;
          overscroll-behavior: contain;
          box-sizing: border-box;
        }

        .notification-back {
          display: block;
          border: none;
          background: transparent;
          color: #172d55;
          font-size: 26px;
          font-weight: bold;
          cursor: pointer;
          padding: 0 0 10px;
        }

        .notification-back:hover {
          color: #16a34a;
        }

        .notification-detail-title {
          font-size: 18px;
          font-weight: bold;
          color: #172d55;
          margin-bottom: 12px;
        }

        .notification-detail-date {
          display: block;
          color: #94a3b8;
          font-size: 10.5px;
          margin-bottom: 18px;
        }

        .notification-detail-message {
          font-size: 14px;
          line-height: 1.7;
          color: #475569;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
        }

        .notification-unread-dot {
          width: 9px;
          height: 9px;
          min-width: 9px;
          background: #16a34a;
          border-radius: 50%;
          margin-top: 5px;
        }

        .chat-message-list {
          padding: 10px 14px 30px;
          max-height: calc(100vh - 290px);
          overflow-y: auto;
          overflow-x: hidden;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior: contain;
          box-sizing: border-box;
        }

        .chat-date-separator {
          display: flex;
          justify-content: center;
          margin: 18px 0;
        }

        .chat-date-separator span {
          background: #e8edf3;
          color: #64748b;
          font-size: 11px;
          padding: 6px 13px;
          border-radius: 20px;
        }

        .conversation-selection-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
          padding: 12px 14px;
          background: #f8fafc;
          border-bottom: 1px solid #e2e8f0;
        }

        .selection-count {
          font-size: 12px;
          font-weight: 600;
          color: #172d55;
        }

        .selection-actions {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .selection-actions button {
          border: none;
          border-radius: 7px;
          padding: 8px 11px;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }

        .select-all-button {
          background: #e8f0ff;
          color: #172d55;
        }

        .delete-selected-button {
          background: #dc2626;
          color: white;
        }

        .delete-selected-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .cancel-selection-button {
          background: #e2e8f0;
          color: #334155;
        }

        .chat-message-row {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          margin-bottom: 14px;
          cursor: pointer;
          width: 100%;
          box-sizing: border-box;
          user-select: none;
          -webkit-user-select: none;
          touch-action: pan-y;
        }

        .message-select-circle {
          width: 23px;
          height: 23px;
          min-width: 23px;
          border: 2px solid #94a3b8;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 13px;
          font-weight: bold;
          box-sizing: border-box;
          background: white;
          cursor: pointer;
        }

        .message-select-circle.active {
          background: #16a34a;
          border-color: #16a34a;
        }

        .chat-message-row.selected .chat-message-bubble {
          border: 2px solid #16a34a;
          background: #f0fdf4;
        }

        .chat-message-bubble {
          background: #f0f5ff;
          border: 1px solid #dce7f7;
          border-radius: 15px;
          padding: 13px 15px;
          width: 100%;
          max-width: 340px;
          min-width: 0;
          box-sizing: border-box;
          box-shadow: 0 2px 6px rgba(0,0,0,0.04);
          overflow-wrap: anywhere;
        }

        .chat-message-bubble strong {
          display: block;
          color: #172d55;
          font-size: 13px;
          margin-bottom: 7px;
        }

        .chat-message-bubble p {
          color: #475569;
          font-size: 13px;
          line-height: 1.6;
          margin: 0;
          white-space: pre-wrap;
        }

        .chat-message-footer {
          display: flex;
          justify-content: flex-end;
          align-items: center;
          gap: 8px;
          margin-top: 9px;
        }

        .chat-message-footer small {
          color: #94a3b8;
          font-size: 10px;
        }

        .drawer-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100vh;
          background: rgba(0,0,0,0.45);
          z-index: 10000;
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
          transition: opacity 0.4s ease, visibility 0.4s ease;
        }

        .drawer-overlay.open {
          opacity: 1;
          visibility: visible;
          pointer-events: auto;
        }

        .side-drawer {
          position: fixed;
          top: 0;
          left: 5.8vw;
          bottom: 0;
          width: 285px;
          max-width: calc(100vw - 5.8vw);
          background: white;
          border-radius: 0 15px 0 0;
          z-index: 10001;
          padding: 15px;
          box-sizing: border-box;
          overflow-y: auto;
          overflow-x: hidden;
          transform: translateX(-110%);
          visibility: hidden;
          pointer-events: none;
          transition: transform 0.4s ease, visibility 0.4s ease;
        }

        .side-drawer.open {
          transform: translateX(0);
          visibility: visible;
          pointer-events: auto;
        }

        .drawer-heading {
          color: #10234f;
          font-size: 18px;
          font-weight: bold;
          padding: 3px 10px 12px;
          border-bottom: 1px solid #e2e8f0;
          margin-bottom: 8px;
          line-height: 1.3;
        }

        .drawer-link,
        .drawer-logout {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 15px;
          margin-bottom: 7px;
          border: none;
          border-radius: 9px;
          background: white;
          color: #10234f;
          text-decoration: none;
          font-size: 15px;
          text-align: left;
          cursor: pointer;
          box-sizing: border-box;
          transition: 0.25s ease;
        }

        .drawer-link:hover,
        .drawer-logout:hover {
          background: #eaf8ef;
          color: #16a34a;
          padding-left: 24px;
        }

        .drawer-logout {
          color: #dc2626;
          border-top: 1px solid #e2e8f0;
          margin-top: 15px;
        }

        .drawer-logout:hover {
          background: #fef2f2;
          color: #dc2626;
        }

        .drawer-close {
          float: right;
          border: none;
          background: transparent;
          font-size: 22px;
          color: #64748b;
          cursor: pointer;
          padding: 0;
          line-height: 1;
        }

        .trial-status {
          font-size: 12px;
          color: #16a34a;
          font-weight: bold;
          white-space: nowrap;
        }

        .trial-button {
          background: #16a34a;
          color: white;
          border: none;
          border-radius: 8px;
          padding: 11px 14px;
          font-weight: bold;
          cursor: pointer;
        }

        .trial-button:hover {
          background: #15803d;
        }

        .trial-expired {
          color: #dc2626;
          font-size: 12px;
          font-weight: bold;
        }

        @media (max-width: 850px) {
          .navbar {
            flex-wrap: wrap;
          }

          .nav-links {
            gap: 12px;
            flex-wrap: wrap;
          }

          .logged-in-topbar {
            padding: 10px;
          }

          .logged-in-topbar .top-phone {
            font-size: 13px;
          }

          .side-drawer {
            left: 0;
            width: 285px;
            max-width: 85vw;
          }

          .notification-dropdown {
            position: absolute;
            top: 55px;
            right: 0;
            width: 420px;
            max-width: calc(100vw - 24px);
            max-height: calc(100vh - 80px);
            background: white;
            border-radius: 16px;
            box-shadow: 0 10px 35px rgba(0,0,0,0.18);
            z-index: 10005;
            overflow: hidden;
          }

          .notification-list {
            max-height: 65vh;
          }

          .notification-detail {
            max-height: 70vh;
          }
        }

        @media (max-width: 500px) {
          .notification-dropdown {
            width: calc(100vw - 20px);
            right: -5px;
          }

          .conversation-preview {
            max-width: 190px;
          }
        }
      `}</style>

      {/* TOP BAR */}
      {loggedInUser ? (
        <div className="top-bar logged-in-topbar">
          <button
            className="drawer-hamburger"
            onClick={() => {
              setMenuOpen(!menuOpen);
              closeNotifications();
            }}
            aria-label="Open navigation menu"
          >
            ☰
          </button>

          <div className="top-phone">
            <span>Tel</span>
            <span>+260 771-179-560</span>
          </div>

          <div className="top-right">
            <div className="notification-wrapper" ref={notificationRef}>
              <button
                type="button"
                className="notification-bell"
                onClick={() => {
                  if (notificationOpen) {
                    closeNotifications();
                  } else {
                    setNotificationOpen(true);
                    setSelectedNotification(null);
                    setSelectedConversation(null);
                    cancelMessageSelection();
                    setMenuOpen(false);
                  }
                }}
                aria-label="Notifications"
                aria-expanded={notificationOpen}
              >
                🔔

                {unreadCount > 0 && (
                  <span className="notification-badge">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <div className="notification-dropdown">
                  {/* CONVERSATION VIEW */}
                  {selectedConversation ? (
                    <div>
                      <div className="notification-header">
                        <button
                          type="button"
                          className="notification-back"
                          onClick={handleBackToNotifications}
                          aria-label="Back to messages"
                        >
                          ←
                        </button>
                      </div>

                      <div className="notification-header">
                        <div className="conversation-avatar">
                          <img
                            src="/studyvault-logo.png"
                            alt="StudyVault CBU"
                          />
                        </div>

                        <div className="notification-header-content">
                          <div className="notification-header-title">
                            {selectedConversation.name}
                          </div>

                          <div className="notification-header-subtitle">
                            {selectedConversation.description}
                          </div>
                        </div>
                      </div>

                      {selectedConversation.messages.length > 0 && (
                        <div className="conversation-selection-toolbar">
                          <span className="selection-count">
                            {selectionMode
                              ? `${selectedMessageIds.length} selected`
                              : `${selectedConversation.messages.length} messages`}
                          </span>

                          <div className="selection-actions">
                            <button
                              type="button"
                              className="select-all-button"
                              onClick={() => {
                                const allIds =
                                  selectedConversation.messages.map(
                                    (message) => message.id
                                  );

                                const allSelected = allIds.every((id) =>
                                  selectedMessageIds.includes(id)
                                );

                                if (allSelected) {
                                  cancelMessageSelection();
                                } else {
                                  selectAllConversationMessages();
                                }
                              }}
                            >
                              {selectedConversation.messages.every((message) =>
                                selectedMessageIds.includes(message.id)
                              )
                                ? "Deselect All"
                                : "Select All"}
                            </button>

                            {selectionMode && (
                              <>
                                <button
                                  type="button"
                                  className="delete-selected-button"
                                  onClick={deleteSelectedMessages}
                                  disabled={
                                    selectedMessageIds.length === 0 ||
                                    deletingMessages
                                  }
                                >
                                  {deletingMessages
                                    ? "Deleting..."
                                    : `Delete (${selectedMessageIds.length})`}
                                </button>

                                <button
                                  type="button"
                                  className="cancel-selection-button"
                                  onClick={cancelMessageSelection}
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="chat-message-list">
                        {Object.entries(
                          groupMessagesByDate(selectedConversation.messages)
                        ).map(([dateHeading, messages]) => (
                          <div key={dateHeading}>
                            <div className="chat-date-separator">
                              <span>{dateHeading}</span>
                            </div>

                            {messages.map((notification) => (
                              <div
                                key={notification.id}
                                className={`chat-message-row ${
                                  selectedMessageIds.includes(notification.id)
                                    ? "selected"
                                    : ""
                                }`}
                                onPointerDown={() =>
                                  startMessageLongPress(notification.id)
                                }
                                onPointerUp={cancelMessageLongPress}
                                onPointerLeave={cancelMessageLongPress}
                                onPointerCancel={cancelMessageLongPress}
                                onDoubleClick={(event) => {
                                  event.preventDefault();
                                  longPressTriggered.current = true;
                                  setSelectionMode(true);
                                  setSelectedMessageIds((previous) =>
                                    previous.includes(notification.id)
                                      ? previous
                                      : [...previous, notification.id]
                                  );
                                }}
                                onClick={() => {
                                  if (longPressTriggered.current) {
                                    longPressTriggered.current = false;
                                    return;
                                  }

                                  if (selectionMode) {
                                    toggleMessageSelection(notification.id);
                                  } else {
                                    handleNotificationClick(notification);
                                  }
                                }}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(event) => {
                                  if (
                                    event.key === "Enter" ||
                                    event.key === " "
                                  ) {
                                    event.preventDefault();
                                    handleNotificationClick(notification);
                                  }
                                }}
                              >
                                {selectionMode && (
                                  <button
                                    type="button"
                                    className={`message-select-circle ${
                                      selectedMessageIds.includes(
                                        notification.id
                                      )
                                        ? "active"
                                        : ""
                                    }`}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      toggleMessageSelection(notification.id);
                                    }}
                                    aria-label={
                                      selectedMessageIds.includes(
                                        notification.id
                                      )
                                        ? "Deselect message"
                                        : "Select message"
                                    }
                                  >
                                    {selectedMessageIds.includes(
                                      notification.id
                                    )
                                      ? "✓"
                                      : ""}
                                  </button>
                                )}

                                <div className="chat-message-bubble">
                                  <strong>{notification.title}</strong>

                                  <p>{notification.message}</p>

                                  <div className="chat-message-footer">
                                    <small>
                                      {formatNotificationDate(
                                        notification.created_at
                                      )}
                                    </small>

                                    {!notification.is_read && (
                                      <span className="notification-unread-dot" />
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : selectedNotification ? (
                    /* INDIVIDUAL MESSAGE VIEW */
                    <div className="notification-detail">
                      <button
                        type="button"
                        className="notification-back"
                        onClick={handleBackToConversation}
                        aria-label="Back to conversation"
                      >
                        ←
                      </button>

                      <div className="notification-detail-title">
                        {selectedNotification.title}
                      </div>

                      <div className="notification-detail-date">
                        {formatNotificationDate(
                          selectedNotification.created_at
                        )}
                      </div>

                      <div className="notification-detail-message">
                        {selectedNotification.message}
                      </div>
                    </div>
                  ) : (
                    /* MAIN MESSAGES LIST */
                    <>
                      <div className="notification-header">
                        <div className="notification-header-content">
                          <div className="notification-header-title">
                            Messages
                          </div>

                          <div className="notification-header-subtitle">
                            Your StudyVault messages
                          </div>
                        </div>

                        {unreadCount > 0 && (
                          <span className="notification-unread-count">
                            {unreadCount} new
                          </span>
                        )}
                      </div>

                      <div className="notification-list">
                        {notificationLoading &&
                        notifications.length === 0 ? (
                          <div className="conversation-empty">
                            Loading messages...
                          </div>
                        ) : groupedConversations.length === 0 ? (
                          <div className="conversation-empty">
                            No messages yet.
                          </div>
                        ) : (
                          groupedConversations.map((conversation) => (
                            <button
                              type="button"
                              key={conversation.id}
                              className={`conversation-item ${
                                conversation.unreadCount > 0 ? "unread" : ""
                              }`}
                              onClick={async () => {
                                const unreadMessages =
                                  conversation.messages.filter(
                                    (message) => !message.is_read
                                  );

                                if (unreadMessages.length > 0) {
                                  await Promise.all(
                                    unreadMessages.map((message) =>
                                      supabase
                                        .from("notifications")
                                        .update({ is_read: true })
                                        .eq("id", message.id)
                                    )
                                  );

                                  setNotifications((previous) =>
                                    previous.map((notification) =>
                                      unreadMessages.some(
                                        (message) =>
                                          message.id === notification.id
                                      )
                                        ? {
                                            ...notification,
                                            is_read: true,
                                          }
                                        : notification
                                    )
                                  );
                                }

                                cancelMessageSelection();
                                setSelectedNotification(null);
                                setSelectedConversation({
                                  ...conversation,
                                  messages: conversation.messages.map(
                                    (message) => ({
                                      ...message,
                                      is_read: true,
                                    })
                                  ),
                                  unreadCount: 0,
                                });
                              }}
                            >
                              <div className="conversation-avatar">
                                <img
                                  src="/studyvault-logo.png"
                                  alt="StudyVault CBU"
                                />
                              </div>

                              <div className="conversation-content">
                                <div className="conversation-name">
                                  {conversation.name}
                                </div>

                                <div className="conversation-preview">
                                  {conversation.latestMessage.title}:{" "}
                                  {getMessagePreview(
                                    conversation.latestMessage.message
                                  )}
                                </div>

                                <div className="conversation-time">
                                  {formatNotificationDate(
                                    conversation.latestMessage.created_at
                                  )}
                                </div>
                              </div>

                              {conversation.unreadCount > 0 && (
                                <span className="conversation-unread">
                                  {conversation.unreadCount}
                                </span>
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            <span className="social-icon">f</span>
            <span className="social-icon">X</span>
          </div>
        </div>
      ) : (
        <div className="top-bar">
          <div className="top-brand">
          <Link to="/" className="home-icon" aria-label="Home">
            🏠
          </Link>

          <span>Studyvault-CBU</span>
        </div>
          <div className="top-phone">
            <span>Tel</span>
            <span>+260 771-179-560</span>
          </div>

          <div className="top-right">
            <span className="social-icon">f</span>
            <span className="social-icon">X</span>

            <Link to="/help" className="help-button">
              Help
            </Link>
          </div>
        </div>
      )}

      {/* MAIN NAVIGATION */}
      <nav className="navbar">
        <div className="logo">
          <img
            src="/studyvault-logo.png"
            alt="StudyVault CBU"
          />

          <span className="logo-text">
            STUDYVAULT-CBU
          </span>
        </div>

        <div className="nav-links">
          <Link to="/">Home</Link>

          <Link to="/schools">Schools</Link>

          <Link
            to="/schools"
            onClick={(event) => {
              event.preventDefault();
              openMyCourses();
            }}
          >
            Courses
          </Link>

          <Link
            to="/schools"
            onClick={(event) => {
              event.preventDefault();
              openMyCourses();
            }}
          >
            Materials
          </Link>

          {!loggedInUser && (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )}

          {loggedInUser && (
            <>
              {!loggedInUser.trialUsed && !subscriptionActive && (
                <button
                  className="trial-button"
                  onClick={startFreeTrial}
                >
                  Start 3-Day Free Trial
                </button>
              )}

              {trialActive && (
                <span className="trial-status">
                  {timeLeft}
                </span>
              )}

              {loggedInUser.trialUsed &&
                !trialActive &&
                !subscriptionActive && (
                  <Link
                    to="/payments"
                    className="trial-expired"
                  >
                    Trial Expired
                  </Link>
                )}
            </>
          )}
        </div>
      </nav>

      {/* SIDE DRAWER */}
      {loggedInUser && (
        <>
          <div
            className={`drawer-overlay ${menuOpen ? "open" : ""}`}
            onClick={() => setMenuOpen(false)}
          />

          <div
            className={`side-drawer ${menuOpen ? "open" : ""}`}
          >
            <div className="drawer-heading">
              <button
                className="drawer-close"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
              >
                ×
              </button>

              StudyVault Menu
            </div>

            <Link
              to="/profile"
              className="drawer-link"
              onClick={() => setMenuOpen(false)}
            >
              Account Information
            </Link>
            <Link
              to="/study-timetable"
              className="drawer-link"
              onClick={() => setMenuOpen(false)}
            >
              📅 My Study Timetable
            </Link>
            <Link
              to="/settings"
              className="drawer-link"
              onClick={() => setMenuOpen(false)}
            >
              Settings
            </Link>

            <Link
              to="/payments"
              className="drawer-link"
              onClick={() => setMenuOpen(false)}
            >
              Payments
            </Link>

            <Link
              to="/subscription"
              className="drawer-link"
              onClick={() => setMenuOpen(false)}
            >
              Subscription
            </Link>

            <Link
              to="/help"
              className="drawer-link"
              onClick={() => setMenuOpen(false)}
            >
              Help & Support
            </Link>

            <button
              className="drawer-logout"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </>
      )}
    </>
  );
}

export default Navbar;