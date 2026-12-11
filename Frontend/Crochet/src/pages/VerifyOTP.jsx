import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import toast from "../components/common/storefrontToast";

import { AuthLayout, AuthOtpFields, AuthSubmit } from "../components/common/AuthLayout";

const VerifyOTP = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email;

  const [otpDigits, setOtpDigits] = useState([
    "",
    "",
    "",
    "",
    "",
    "",
  ]);

  const [isVerifying, setIsVerifying] = useState(false);
  const inputRefs = useRef([]);
  const [otpError, setOtpError] = useState("");

  // An email is required to verify the registration.
  useEffect(() => {
    if (!email) {
      toast.error("Please register first to verify your email.");
      navigate("/register", { replace: true });
    }
  }, [email, navigate]);

  // Mask the email for a cleaner, more private display.
  const maskedEmail = (value) => {
    if (!value || !value.includes("@")) return value || "";

    const [name, domain] = value.split("@");

    if (name.length <= 2) {
      return `${name.charAt(0)}${"*".repeat(Math.max(name.length - 1, 1))}@${domain}`;
    }

    return `${name.charAt(0)}${"*".repeat(Math.min(name.length - 1, 5))}@${domain}`;
  };

  const otp = otpDigits.join("");

  // Handle typing and pasted codes.
  const handleOtpChange = (index, value) => {
    const digits = value.replace(/\D/g, "");

    if (digits.length > 1) {
      const pastedDigits = digits.slice(0, 6).split("");

      setOtpDigits((previous) => {
        const next = [...previous];

        pastedDigits.forEach((digit, position) => {
          next[position] = digit;
        });

        return next;
      });

      const focusIndex = Math.min(pastedDigits.length, 5);
      inputRefs.current[focusIndex]?.focus();
      return;
    }

    setOtpDigits((previous) => {
      const next = [...previous];
      next[index] = digits;
      return next;
    });

    if (digits && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Support pasting a full code directly into any box.
  const handlePaste = (e) => {
    e.preventDefault();

    const pastedDigits = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (!pastedDigits) return;

    setOtpDigits([
      ...pastedDigits.split(""),
      ...Array(6 - pastedDigits.length).fill(""),
    ]);

    inputRefs.current[Math.min(pastedDigits.length, 5)]?.focus();
  };

  // Support backspace and arrow-key navigation.
  const handleKeyDown = (e, index) => {
    if (
      e.key === "Backspace" &&
      !otpDigits[index] &&
      index > 0
    ) {
      inputRefs.current[index - 1]?.focus();
    }

    if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    }

    if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Verify registration OTP using your existing endpoint.
  const verifyOtp = async (e) => {
    e.preventDefault();
    if (isVerifying) return;
    setOtpError("");

    if (!email) {
      toast.error("Your email is missing. Please register again.");
      navigate("/register");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setOtpError("Enter all six digits to continue.");
      toast.error("Please enter the complete 6-digit code.");
      inputRefs.current[otpDigits.findIndex((digit) => !digit)]?.focus();
      return;
    }

    setIsVerifying(true);

    try {
      const response = await api.post("/auth/verify-otp", {
        email,
        otp,
      });

      toast.success(
        response.data.message || "Email verified successfully!"
      );

      navigate("/login", { replace: true });
    } catch (error) {
      const message = error.response?.data?.message ||
        "Verification failed. Please check your code and try again.";
      setOtpError(message);
      toast.error(message);
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <AuthLayout step="Create an account · Step 2 of 2" title="Check your inbox." description="Enter the code from your email to activate your Soft Knot account.">
      <p className="auth-email"><span>Code sent to</span><strong>{maskedEmail(email)}</strong></p>
      <form onSubmit={verifyOtp}>
        <AuthOtpFields
          digits={otpDigits}
          inputRefs={inputRefs}
          onDigit={(index, value) => {
            setOtpError("");
            handleOtpChange(index, value);
          }}
          onPaste={(event) => {
            setOtpError("");
            handlePaste(event);
          }}
          onKeyDown={(index, event) => handleKeyDown(event, index)}
          maxLength={6}
          required
          error={otpError}
        />
        <AuthSubmit busy={isVerifying} busyLabel="Verifying…" disabled={otp.length !== 6}>Verify email</AuthSubmit>
      </form>
      <p className="auth-footer"><Link to="/register">Back to registration</Link> · Check your spam folder if the code hasn’t arrived.</p>
    </AuthLayout>
  );
};

export default VerifyOTP;
