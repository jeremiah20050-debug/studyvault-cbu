import React, { useState } from "react";
import { supabase } from "../supabaseClient";
import "./Register.css";
import "./Payments.css";

const params = new URLSearchParams(window.location.search);

const selectedPlan = params.get("plan");
const selectedAmount = params.get("amount");

const paymentAmount =
  selectedAmount === "250" ? "ZMW 250.00" : "ZMW 50.00";

const amountValue =
  selectedAmount === "250" ? 250 : 50;

const planName =
  selectedPlan ||
  (selectedAmount === "250" ? "semester" : "monthly");

function Payments() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [transactionId, setTransactionId] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/\D/g, "");

    if (value.length <= 10) {
      setPhoneNumber(value);
      setError("");
    }
  };

  // DETECT PAYMENT NETWORK
  const handleNext = () => {
    setError("");
    setMessage("");

    if (!phoneNumber) {
      setError("Please enter your phone number.");
      return;
    }

    if (phoneNumber.length !== 10) {
      setError("Please enter a valid 10-digit Zambian phone number.");
      return;
    }

    const prefix = phoneNumber.substring(0, 3);

    if (["097", "077", "057"].includes(prefix)) {
      setPaymentMethod("airtel");
      return;
    }

    if (["096", "076"].includes(prefix)) {
      setPaymentMethod("mtn");
      return;
    }

    setError(
      "Only Airtel numbers starting with 097, 077 or 057, and MTN numbers starting with 096 or 076 are accepted."
    );
  };

  // SUBMIT PAYMENT TO SUPABASE
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!transactionId.trim()) {
      setError("Please enter your Transaction ID.");
      return;
    }

    if (loading) return;

    try {
      setLoading(true);

      // GET AUTHENTICATED STUDENT
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error(
          "Your session has expired. Please log in again."
        );
      }

      // GET STUDENT PROFILE
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select(
          "id, student_id, full_name, email, phone, subscription_status"
        )
        .eq("id", user.id)
        .single();

      if (profileError) {
  console.error("PROFILE LOOKUP ERROR:", profileError);

  throw new Error(
    `Profile lookup failed: ${profileError.message}`
  );
}

if (!profile) {
  throw new Error(
    "No student profile was returned for your account."
  );
}
      // SUBMIT PAYMENT RECORD
      const { error: paymentError } = await supabase
        .from("payments")
        .insert({
          student_id: profile.student_id,
          student_name: profile.full_name,
          student_email: profile.email,
          phone_number: phoneNumber,
          payment_method: paymentMethod,
          transaction_id: transactionId.trim(),
          amount: amountValue,
          plan: planName,
          status: "pending",
        });

      if (paymentError) {
        if (paymentError.code === "23505") {
          throw new Error(
            "This Transaction ID has already been submitted. Please check your Transaction ID."
          );
        }

        throw paymentError;
      }

      // PAYMENT SUBMITTED SUCCESSFULLY
      // DO NOT ACTIVATE SUBSCRIPTION HERE.

      setMessage("success");

    } catch (error) {
      console.error("PAYMENT SUBMISSION ERROR:", error);

      setError(
        error.message ||
          "Payment submission failed. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="payments-page">

      <div className="payments-container">

        <div className="payments-header">
          <p>STUDYVAULT CBU</p>

          <h1>Payment</h1>

          <span>
            Enter your number to make your StudyVault payment.
          </span>
        </div>

        {!paymentMethod && message !== "success" && (
          <div className="payment-card">

            <div className="payment-card-heading">

              <div>
                <h2>Make Payment</h2>

                <p>
                  Enter the phone number you will use to make
                  your payment.
                </p>
              </div>

              <div className="payment-icon">
                💳
              </div>

            </div>

            <div className="payment-form">

              <label>Phone Number</label>

              <input
                type="text"
                inputMode="numeric"
                placeholder="0971234567"
                value={phoneNumber}
                onChange={handlePhoneChange}
                maxLength="10"
              />

              <small>
                Accepted numbers: 097, 077, 057, 096 and 076
              </small>

              {error && (
                <div className="payment-error">
                  {error}
                </div>
              )}

              <button
                className="payment-next-button"
                onClick={handleNext}
              >
                Next
              </button>

            </div>

          </div>
        )}

        {paymentMethod && message !== "success" && (
          <div className="payment-card payment-instructions-card">

            <div className="payment-method-header">

              <div>

                <span className="payment-method-label">
                  {paymentMethod === "airtel"
                    ? "AIRTEL MONEY"
                    : "MTN MOBILE MONEY"}
                </span>

                <h2>You're sending money to</h2>

              </div>

              <div className="payment-icon">
                {paymentMethod === "airtel" ? "📱" : "📲"}
              </div>

            </div>

            <div className="receiver-card">

              {paymentMethod === "airtel" ? (
                <>
                  <div className="receiver-line">
                    <span>Phone Number</span>
                    <strong>0573833955</strong>
                  </div>

                  <div className="receiver-line">
                    <span>Phone Number</span>
                    <strong>0771179560</strong>
                  </div>
                </>
              ) : (
                <div className="receiver-line">
                  <span>Phone Number</span>
                  <strong>0963799723</strong>
                </div>
              )}

              <div className="receiver-line">
                <span>Name</span>
                <strong>Jeremiah Mulenga</strong>
              </div>

            </div>

            <div className="amount-card">
              <span>Amount to Send</span>
              <strong>{paymentAmount}</strong>
            </div>

            <div className="payment-instructions">

              <h3>Payment Instructions</h3>

              <ol>
                <li>
                  Dial <strong>*115#</strong>
                </li>

                <li>
                  Select <strong>Send Money</strong>
                </li>

                <li>
                  Enter the number shown above
                </li>

                <li>
                  Confirm the name{" "}
                  <strong>Jeremiah Mulenga</strong>
                </li>

                <li>
                  Enter the amount <strong>{paymentAmount}</strong>
                </li>

                <li>
                  Enter your PIN
                </li>

                <li>
                  Copy the Transaction ID from the
                  sent money transaction
                </li>

                <li>
                  Enter the Transaction ID below and submit
                </li>

                <li>
                  Wait for an administrator to verify your payment
                </li>
              </ol>

            </div>

            <form
              className="transaction-section"
              onSubmit={handleSubmit}
            >

              <label>Transaction ID</label>

              <input
                type="text"
                placeholder="Enter your Transaction ID"
                value={transactionId}
                onChange={(e) => {
                  setTransactionId(e.target.value);
                  setError("");
                }}
                required
              />

              {error && (
                <div className="payment-error">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="payment-submit-button"
                disabled={loading}
              >
                {loading ? "Submitting..." : "Submit Payment"}
              </button>

            </form>

            <button
              className="payment-back-button"
              onClick={() => {
                setPaymentMethod("");
                setTransactionId("");
                setError("");
                setMessage("");
              }}
            >
              ← Change Phone Number
            </button>

          </div>
        )}

        {message === "success" && (
          <div className="payment-card payment-success-card">

            <div className="payment-success-icon">
              ✓
            </div>

            <h2>Payment Submitted!</h2>

            <p>
              Your payment details have been received successfully.
            </p>

            <p>
              Your payment is currently{" "}
              <strong>Pending Verification</strong>.
            </p>

            <p>
              Your subscription will be activated once an
              administrator confirms your payment.
            </p>

            <button
              className="payment-next-button"
              onClick={() => {
                window.location.href = "/";
              }}
            >
              Return Home
            </button>

          </div>
        )}

      </div>

    </div>
  );
}

export default Payments;