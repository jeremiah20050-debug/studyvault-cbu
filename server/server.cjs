const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const AfricasTalking = require("africastalking");
const crypto = require("crypto");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const RESET_TOKEN_SECRET = process.env.RESET_TOKEN_SECRET;

if (!RESET_TOKEN_SECRET) {
  throw new Error("RESET_TOKEN_SECRET is missing from .env");
}

const africastalking = AfricasTalking({
  username: process.env.AT_USERNAME,
  apiKey: process.env.AT_API_KEY,
});

const sms = africastalking.SMS;

// Store verification codes temporarily
const passwordResetVerificationCodes = new Map();
const accountVerificationCodes = new Map();

// ==========================================
// CREATE SECURE PASSWORD RESET TOKEN
// ==========================================
function createResetToken(studentId, phoneNumber) {
  const payload = {
    studentId,
    phoneNumber,
    expiresAt: Date.now() + 5 * 60 * 1000,
    nonce: crypto.randomBytes(16).toString("hex"),
  };

  const encodedPayload = Buffer.from(
    JSON.stringify(payload)
  ).toString("base64url");

  const signature = crypto
    .createHmac("sha256", RESET_TOKEN_SECRET)
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
}

// ==========================================
// FORMAT ZAMBIAN PHONE NUMBERS
// ==========================================
function formatZambianPhoneNumber(phoneNumber) {
  let number = String(phoneNumber).replace(/\D/g, "");

  if (number.startsWith("0")) {
    number = "260" + number.substring(1);
  } else if (
    number.startsWith("97") ||
    number.startsWith("95") ||
    number.startsWith("76")
  ) {
    number = "260" + number;
  }

  if (!number.startsWith("260")) {
    return null;
  }

  return `+${number}`;
}

// ==========================================
// PASSWORD RESET - SEND VERIFICATION CODE
// ==========================================
app.post("/send-verification-code", async (req, res) => {
  try {
    const { studentId, phoneNumber } = req.body;

    if (!studentId || !phoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Student ID and phone number are required.",
      });
    }

    const formattedPhoneNumber =
      formatZambianPhoneNumber(phoneNumber);

    if (!formattedPhoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Invalid Zambian phone number.",
      });
    }

    const code = crypto.randomInt(100000, 1000000).toString();

    const expiry = Date.now() + 5 * 60 * 1000;

    passwordResetVerificationCodes.set(studentId, {
      code,
      phoneNumber: formattedPhoneNumber,
      expiry,
      attempts: 0,
    });

    const smsResponse = await sms.send({
      to: [formattedPhoneNumber],
      message: `Your StudyVault verification code is ${code}. It expires in 5 minutes.`,
    });

    console.log(
      "AFRICA'S TALKING SMS RESPONSE:",
      JSON.stringify(smsResponse, null, 2)
    );

    return res.json({
      success: true,
      message: "Verification code sent to your registered phone number.",
    });

  } catch (error) {
    console.error("Password reset SMS error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send verification code.",
    });
  }
});

// ==========================================
// PASSWORD RESET - VERIFY CODE AND ISSUE TOKEN
// ==========================================
app.post("/verify-password-reset-code", (req, res) => {
  try {
    const { studentId, phoneNumber, code } = req.body;

    if (!studentId || !phoneNumber || !code) {
      return res.status(400).json({
        success: false,
        message: "All verification details are required.",
      });
    }

    const savedVerification =
      passwordResetVerificationCodes.get(studentId);

    if (!savedVerification) {
      return res.status(400).json({
        success: false,
        message:
          "No verification code found. Please request a new code.",
      });
    }

    if (Date.now() > savedVerification.expiry) {
      passwordResetVerificationCodes.delete(studentId);

      return res.status(400).json({
        success: false,
        message: "Verification code has expired.",
      });
    }

    const formattedPhoneNumber =
      formatZambianPhoneNumber(phoneNumber);

    if (
      !formattedPhoneNumber ||
      savedVerification.phoneNumber !== formattedPhoneNumber
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification details.",
      });
    }

    savedVerification.attempts += 1;

    if (savedVerification.attempts > 5) {
      passwordResetVerificationCodes.delete(studentId);

      return res.status(429).json({
        success: false,
        message:
          "Too many attempts. Request a new verification code.",
      });
    }

    if (String(code) !== savedVerification.code) {
      return res.status(400).json({
        success: false,
        message: "Incorrect verification code.",
      });
    }

    // Generate a secure token after successful SMS verification
    const resetToken = createResetToken(
      studentId,
      formattedPhoneNumber
    );

    // Remove the SMS code so it cannot be reused
    passwordResetVerificationCodes.delete(studentId);

    return res.json({
      success: true,
      message: "Verification successful.",
      resetToken,
    });
  } catch (error) {
    console.error(
      "Password reset verification error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Could not verify the code.",
    });
  }
});

// ==========================================
// SEND ACCOUNT UPDATE VERIFICATION CODE
// ==========================================
app.post("/send-account-update-code", async (req, res) => {
  try {
    const { studentId, phoneNumber } = req.body;

    if (!studentId || !phoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Student ID and phone number are required.",
      });
    }

    const formattedPhoneNumber =
      formatZambianPhoneNumber(phoneNumber);

    if (!formattedPhoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Invalid phone number.",
      });
    }

    const code = crypto
      .randomInt(100000, 1000000)
      .toString();

    const expiry = Date.now() + 5 * 60 * 1000;

    accountVerificationCodes.set(studentId, {
      code,
      phoneNumber: formattedPhoneNumber,
      expiry,
      attempts: 0,
    });

    await sms.send({
      to: [formattedPhoneNumber],
      message: `Your StudyVault account update code is ${code}. It expires in 5 minutes.`,
      from: "StudyVault",
    });

    console.log(
      `Account update SMS sent for student ${studentId}.`
    );

    return res.json({
      success: true,
      message: "Account verification code sent.",
    });
  } catch (error) {
    console.error(
      "Account verification SMS error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Could not send account verification code.",
    });
  }
});

// ==========================================
// VERIFY ACCOUNT UPDATE CODE
// ==========================================
app.post("/verify-account-update-code", (req, res) => {
  try {
    const { studentId, phoneNumber, code } = req.body;

    if (!studentId || !phoneNumber || !code) {
      return res.status(400).json({
        success: false,
        message: "All verification details are required.",
      });
    }

    const savedVerification =
      accountVerificationCodes.get(studentId);

    if (!savedVerification) {
      return res.status(400).json({
        success: false,
        message:
          "No verification code found. Request a new one.",
      });
    }

    if (Date.now() > savedVerification.expiry) {
      accountVerificationCodes.delete(studentId);

      return res.status(400).json({
        success: false,
        message: "Verification code has expired.",
      });
    }

    const formattedPhoneNumber =
      formatZambianPhoneNumber(phoneNumber);

    if (
      !formattedPhoneNumber ||
      savedVerification.phoneNumber !== formattedPhoneNumber
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification details.",
      });
    }

    savedVerification.attempts += 1;

    if (savedVerification.attempts > 5) {
      accountVerificationCodes.delete(studentId);

      return res.status(429).json({
        success: false,
        message:
          "Too many attempts. Request a new code.",
      });
    }

    if (String(code) !== savedVerification.code) {
      return res.status(400).json({
        success: false,
        message: "Incorrect verification code.",
      });
    }

    accountVerificationCodes.delete(studentId);

    return res.json({
      success: true,
      message: "Account verification successful.",
    });
  } catch (error) {
    console.error(
      "Account verification error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Could not verify the code.",
    });
  }
});

// ==========================================
// START SERVER
// ==========================================
const PORT = 5000;

app.listen(PORT, () => {
  console.log(
    `StudyVault SMS server running on port ${PORT}`
  );
});