import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import "./AdminPayments.css";
import { useNavigate } from "react-router-dom";

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [reviewingId, setReviewingId] = useState(null);

  // LOAD PAYMENTS
  const navigate = useNavigate();
  const loadPayments = async () => {
    try {
      setLoading(true);
      setError("");

      const { data, error } = await supabase.functions.invoke(
        "admin-list-payments",
        {
          method: "POST",
        }
      );

      if (error) {
        throw error;
      }

      if (!data?.success) {
        throw new Error(data?.error || "Unable to load payments.");
      }

      setPayments(data.payments || []);
    } catch (err) {
      console.error("Loading payments error:", err);
      setError(err.message || "Failed to load payments.");
    } finally {
      setLoading(false);
    }
  };

  // APPROVE OR REJECT PAYMENT
  const handleReviewPayment = async (paymentId, action) => {
    const confirmation = window.confirm(
      action === "approve"
        ? "Have you verified this transaction with the payment provider? Approve this payment?"
        : "Are you sure you want to reject this payment?"
    );

    if (!confirmation) return;

    try {
      setReviewingId(paymentId);
      setError("");

      const { data, error } = await supabase.functions.invoke(
        "admin-review-payment",
        {
          body: {
            paymentId,
            action,
          },
        }
      );

      if (error) {
        throw error;
      }

      if (!data?.success) {
        throw new Error(data?.error || "Payment review failed.");
      }

      alert(data.message || "Payment reviewed successfully.");

      await loadPayments();
    } catch (err) {
      console.error("Payment review error:", err);
      setError(err.message || "Unable to review payment.");
    } finally {
      setReviewingId(null);
    }
  };

  // LOAD PAYMENTS WHEN PAGE OPENS
  useEffect(() => {
    loadPayments();
  }, []);

  // FILTER PAYMENTS
  const filteredPayments = payments.filter((payment) => {
    const matchesFilter =
      filter === "all" || payment.status === filter;

    const searchText = search.toLowerCase();

    const matchesSearch =
      (payment.student_name || "").toLowerCase().includes(searchText) ||
      (payment.student_id || "").toLowerCase().includes(searchText) ||
      (payment.transaction_id || "").toLowerCase().includes(searchText) ||
      (payment.phone_number || "").toLowerCase().includes(searchText);

    return matchesFilter && matchesSearch;
  });

  // PAYMENT STATISTICS
  const totalSubmissions = payments.length;

  const pendingPayments = payments.filter(
    (payment) => payment.status === "pending"
  ).length;

  const approvedPayments = payments.filter(
    (payment) => payment.status === "approved"
  ).length;

  const rejectedPayments = payments.filter(
    (payment) => payment.status === "rejected"
  ).length;

  // FORMAT DATE
  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-ZM", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="admin-payments-page">
      <div className="admin-payments-header">
        <div>
          <h1>Payment Management</h1>
          <p>View and manage student payment submissions.</p>
        </div>

        <button
        className="refresh-payments-btn"
        onClick={loadPayments}
        disabled={loading}
        title="Refresh payments"
        >
        <svg
            className={loading ? "refresh-icon spinning" : "refresh-icon"}
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M20 7v5h-5" />
            <path d="M4 17v-5h5" />
            <path d="M5.64 9A8 8 0 0 1 19 7l1 5" />
            <path d="M4 12l1 5a8 8 0 0 0 13.36-2" />
        </svg>

        <span>{loading ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="payment-error">
          {error}
        </div>
      )}

      {/* STATISTICS */}
      <div className="payment-stats-grid">
        <div className="payment-stat-card">
          <h3>Total Submissions</h3>
          <h2>{totalSubmissions}</h2>
        </div>

        <div className="payment-stat-card">
          <h3>Pending</h3>
          <h2>{pendingPayments}</h2>
        </div>

        <div className="payment-stat-card">
          <h3>Approved</h3>
          <h2>{approvedPayments}</h2>
        </div>

        <div className="payment-stat-card">
          <h3>Rejected</h3>
          <h2>{rejectedPayments}</h2>
        </div>
      </div>

      {/* SEARCH AND FILTER */}
      <div className="payment-controls">
        <input
          type="text"
          placeholder="Search student, ID, phone or transaction..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All Payments</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* PAYMENTS TABLE */}
      <div className="payments-table-container">
        <table className="payments-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Phone</th>
              <th>Method</th>
              <th>Transaction ID</th>
              <th>Amount</th>
              <th>Plan</th>
              <th>Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="9">Loading payments...</td>
              </tr>
            ) : filteredPayments.length === 0 ? (
              <tr>
                <td colSpan="9">No payments found.</td>
              </tr>
            ) : (
              filteredPayments.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    <strong>{payment.student_name}</strong>
                    <small>{payment.student_id}</small>
                  </td>

                  <td>{payment.phone_number}</td>

                  <td>{payment.payment_method}</td>

                  <td>{payment.transaction_id}</td>

                  <td>
                    K{Number(payment.amount).toFixed(2)}
                  </td>

                  <td>
                    {payment.plan?.toUpperCase()}
                  </td>

                  <td>{formatDate(payment.created_at)}</td>

                  <td>
                    <span
                      className={`payment-status ${payment.status}`}
                    >
                      {payment.status?.toUpperCase()}
                    </span>
                  </td>

                  <td>
                    {payment.status === "pending" ? (
                      <div className="payment-action-buttons">
                        <button
                          className="approve-payment-btn"
                          onClick={() =>
                            handleReviewPayment(payment.id, "approve")
                          }
                          disabled={reviewingId === payment.id}
                        >
                          {reviewingId === payment.id
                            ? "Processing..."
                            : "Approve"}
                        </button>

                        <button
                          className="reject-payment-btn"
                          onClick={() =>
                            handleReviewPayment(payment.id, "reject")
                          }
                          disabled={reviewingId === payment.id}
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="payment-reviewed">
                        Reviewed
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}