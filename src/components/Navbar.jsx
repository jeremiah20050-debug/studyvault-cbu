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

  const navigate = useNavigate();
  const notificationRef = useRef(null);

  const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;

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

  // DETERMINE WHICH CONVERSATION A MESSAGE BELONGS TO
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

  // GROUP NOTIFICATIONS INTO CONVERSATIONS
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

  // LOAD LOGGED-IN USER
  const loadUser = () => {
    const sessionUser = JSON.parse(
      sessionStorage.getItem("studyvaultLoggedIn") || "null"
    );

    if (!sessionUser) {
      setLoggedInUser(null);
      return;
    }

    setLoggedInUser(sessionUser);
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

  // MARK ONE NOTIFICATION AS READ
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
  };

  // CLOSE NOTIFICATION WINDOW
  const closeNotifications = () => {
    setNotificationOpen(false);
    setSelectedNotification(null);
    setSelectedConversation(null);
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

    const interval = setInterval(
      () => loadNotifications(),
      30000
    );

    return () => clearInterval(interval);
  }, [Boolean(loggedInUser)]);

  // PREVENT PAGE SCROLL WHEN DRAWER OR NOTIFICATION WINDOW IS OPEN
  useEffect(() => {
    const shouldLockScroll = menuOpen || notificationOpen;

    document.body.style.overflow = shouldLockScroll
      ? "hidden"
      : "";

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

        const message =
          error.context?.message ||
          error.message ||
          "Could not start your free trial.";

        alert(message);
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
  const handleLogout = () => {
    sessionStorage.removeItem("studyvaultLoggedIn");
    sessionStorage.removeItem("studyvaultLoginTime");

    setNotifications([]);
    setSelectedNotification(null);
    setSelectedConversation(null);
    setNotificationOpen(false);
    setMenuOpen(false);

    navigate("/");
    window.location.reload();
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

    if (sameDay(notificationDate, today)) {
      return "Today";
    }

    if (sameDay(notificationDate, yesterday)) {
      return "Yesterday";
    }

    return notificationDate.toLocaleDateString("en-ZM", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // GROUP CONVERSATION MESSAGES BY DATE
  const groupMessagesByDate = (messages) => {
    return messages.reduce((groups, notification) => {
      const heading = getDateHeading(notification.created_at);

      if (!groups[heading]) {
        groups[heading] = [];
      }

      groups[heading].push(notification);

      return groups;
    }, {});
  };

  return (
    <>
      <style>{`

        /* TOP BAR */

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

        /* HAMBURGER */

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
          transition: none;
        }

        .drawer-hamburger:hover {
          background: rgba(255,255,255,0.08);
          transform: none;
        }

        /* MAIN NAVIGATION */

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

        /* NOTIFICATION BELL */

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

        /* NOTIFICATION WINDOW */

        .notification-dropdown {
          position: absolute;
          top: 55px;
          right: 0;
          width: 420px;
          max-width: calc(100vw - 24px);
          background: white;
          color: #172d55;
          border-radius: 16px;
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.18);
          z-index: 10005;
          overflow: hidden;
        }

        /* CONVERSATION HEADER */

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

        /* DATE GROUP */

        .notification-date-heading {
          background: #f1f5f9;
          padding: 10px 15px;
          font-size: 12px;
          font-weight: bold;
          color: #64748b;
          border-bottom: 1px solid #e2e8f0;
        }

        /* NOTIFICATION LIST */

        .notification-list {
            max-height: min(460px, 65vh);
            overflow-y: auto;
            overflow-x: hidden;
            padding-bottom: 20px;
            -webkit-overflow-scrolling: touch;
            overscroll-behavior: contain;
          }

        /* CONVERSATION ROW */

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

        /* SINGLE MESSAGE VIEW */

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
          font-size: 14px;
          font-weight: bold;
          cursor: pointer;
          padding: 5px 0 20px;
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

        /* UNREAD DOT */

        .notification-unread-dot {
          width: 9px;
          height: 9px;
          min-width: 9px;
          background: #16a34a;
          border-radius: 50%;
          margin-top: 5px;
        }

        /* CHAT MESSAGE VIEW */

        ..chat-message-list {
          padding: 10px 14px 30px;
          overflow: visible;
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

        .chat-message-row {
          display: flex;
          justify-content: flex-start;
          margin-bottom: 14px;
          cursor: pointer;
        }

        .chat-message-bubble {
          background: #ffffff;
          border: 1px solid #edf0f4;
          border-radius: 4px 15px 15px 15px;
          padding: 13px 15px;
          max-width: 85%;
          min-width: 150px;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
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

        /* DRAWER OVERLAY */

        .drawer-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100vh;
          background: rgba(0, 0, 0, 0.45);
          z-index: 10000;
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
          transition: opacity 0.4s ease,
                      visibility 0.4s ease;
        }

        .drawer-overlay.open {
          opacity: 1;
          visibility: visible;
          pointer-events: auto;
        }

        /* SIDE DRAWER */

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
          transition: transform 0.4s ease,
                      visibility 0.4s ease;
        }

        .side-drawer.open {
          transform: translateX(0);
          visibility: visible;
          pointer-events: auto;
        }

        /* DRAWER HEADING */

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

        /* TRIAL BUTTON */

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

        /* RESPONSIVE */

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
              box-shadow: 0 10px 35px rgba(0, 0, 0, 0.18);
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

            <div
              className="notification-wrapper"
              ref={notificationRef}
            >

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
                        >
                          Back to messages
                        </button>

                      </div>

                      <div className="notification-header">

                        <div className="conversation-avatar">
                          {selectedConversation.icon}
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

                      <div className="chat-message-list">

                        {Object.entries(
                          groupMessagesByDate(
                            selectedConversation.messages
                          )
                        ).map(([dateHeading, messages]) => (

                          <div key={dateHeading}>

                            <div className="chat-date-separator">
                              <span>{dateHeading}</span>
                            </div>

                            {messages.map((notification) => (

                              <div
                                key={notification.id}
                                className="chat-message-row"
                                onClick={() =>
                                  handleNotificationClick(notification)
                                }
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

                                <div className="chat-message-bubble">

                                  <strong>
                                    {notification.title}
                                  </strong>

                                  <p>
                                    {notification.message}
                                  </p>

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
                      >
                        Back to conversation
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
                                conversation.unreadCount > 0
                                  ? "unread"
                                  : ""
                              }`}
                              onClick={async () => {
  const unreadMessages = conversation.messages.filter(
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

    setNotifications((prev) =>
      prev.map((notification) =>
        unreadMessages.some((message) => message.id === notification.id)
          ? { ...notification, is_read: true }
          : notification
      )
    );
  }

  setSelectedNotification(null);
  setSelectedConversation({
    ...conversation,
    messages: conversation.messages.map((message) => ({
      ...message,
      is_read: true,
    })),
    unreadCount: 0,
  });
}}
                            >

                              <div className="conversation-avatar">
                                {conversation.icon}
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
            <span className="home-icon">Home</span>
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
          <Link to="/courses">Courses</Link>
          <Link to="/materials">Materials</Link>

          {!loggedInUser && (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )}

          {loggedInUser && (
            <>

              {!loggedInUser.trialUsed &&
                !subscriptionActive && (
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
            className={`drawer-overlay ${
              menuOpen ? "open" : ""
            }`}
            onClick={() => setMenuOpen(false)}
          />

          <div
            className={`side-drawer ${
              menuOpen ? "open" : ""
            }`}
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