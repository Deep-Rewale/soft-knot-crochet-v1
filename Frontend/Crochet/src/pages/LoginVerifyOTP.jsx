import React, { useRef, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import api from "../services/api";
import toast from "../components/common/storefrontToast";
import { useAuth } from "../context/useAuth";

import { AuthLayout, AuthOtpFields, AuthSubmit } from "../components/common/AuthLayout";

const LoginVerifyOTP = () => {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [otpError, setOtpError] = useState("");

  const inputRefs = useRef([]);
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;
  const returnToCart = location.state?.returnToCart === true;
  const returnToCheckout = location.state?.returnToCheckout === true;

  const { setUser } = useAuth();

  const handleOtpChange = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);

    setOtp((previous) => {
      const updated = [...previous];
      updated[index] = digit;
      return updated;
    });

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (
      e.key === "Backspace" &&
      !otp[index] &&
      index > 0
    ) {
      inputRefs.current[index - 1]?.focus();
    }

    if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();

    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (!pasted) return;

    setOtp(
      Array.from({ length: 6 }, (_, index) =>
        pasted[index] || ""
      )
    );

    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  async function verifyOtp(e) {
    e.preventDefault();
    if (loading) return;
    setOtpError("");

    if (!email) {
      toast.error("Email not found. Please sign in again.");
      navigate("/login", { state: { returnToCart, returnToCheckout } });
      return;
    }

    const otpValue = otp.join("");

    if (!/^\d{6}$/.test(otpValue)) {
      setOtpError("Enter all six digits to continue.");
      toast.error("Please enter the complete 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/verify-otp-login", {
        email,
        otp: otpValue,
      });

      toast.success(response.data.message || "Login verified!");

      const userResponse = await api.get("/auth/me");
      setUser(userResponse.data.user);

      navigate(returnToCheckout ? "/checkout" : returnToCart ? "/cart" : "/");
    } catch (error) {
      const message = error?.response?.data?.message ||
        "OTP verification failed. Please try again.";
      setOtpError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout step="Sign in · Step 2 of 2" title="Verify your email." description="Enter the code from your email to finish signing in.">
      <p className="auth-email"><span>Code sent to</span><strong>{email || "Email unavailable"}</strong></p>
      <form onSubmit={verifyOtp}>
        <AuthOtpFields
          digits={otp}
          inputRefs={inputRefs}
          onDigit={(index, value) => {
            setOtpError("");
            handleOtpChange(index, value);
          }}
          onPaste={(event) => {
            setOtpError("");
            handlePaste(event);
          }}
          onKeyDown={handleKeyDown}
          maxLength={1}
          error={otpError}
        />
        <AuthSubmit busy={loading} busyLabel="Verifying…" disabled={!email}>Verify and sign in</AuthSubmit>
      </form>
      <p className="auth-footer"><Link to="/login" state={{ returnToCart, returnToCheckout }}>Back to sign in</Link> · Never share your verification code.</p>
    </AuthLayout>
  );
};

export default LoginVerifyOTP;
