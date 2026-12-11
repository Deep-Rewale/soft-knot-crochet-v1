import React, { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import api from "../services/api";
import toast from "../components/common/storefrontToast";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LuKeyRound, LuLockKeyhole, LuMail, LuX } from "react-icons/lu";
import {
  AuthField, AuthLayout, AuthPasswordToggle, AuthRecoveryDialog, AuthSubmit,
} from "../components/common/AuthLayout";

const Login = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const returnToCart = state?.returnToCart === true;
  const returnToCheckout = state?.returnToCheckout === true;

  // Login form
  const [formData, setFormData] = useState({
    identifier: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Forgot password flow
  const [showModel, setShowModel] = useState(state?.openRecovery === true);
  const [resetShowModel, setResetShowModel] = useState(false);

  const [email, setEmail] = useState("");
  const [forgetEmail, setForgetEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otp, setOtp] = useState("");

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const recoveryTrigger = useRef(null);
  const recoveryEmailInput = useRef(null);
  const resetCodeInput = useRef(null);

  useEffect(() => {
    if (resetShowModel) resetCodeInput.current?.focus();
    else if (showModel) recoveryEmailInput.current?.focus();
  }, [resetShowModel, showModel]);

  // Handle login inputs
  const handleChanges = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Login and continue to OTP verification
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoggingIn) return;

    if (!formData.identifier.trim() || !formData.password) {
      toast.error("Please enter your username/email and password.");
      return;
    }

    setIsLoggingIn(true);

    try {
      const response = await api.post("/auth/login", {
        identifier: formData.identifier.trim(),
        password: formData.password,
      });

      toast.success(response.data.message || "Login successful!");

      setFormData({
        identifier: "",
        password: "",
      });

      navigate("/login-verify-otp", {
        state: {
          email: response.data.email,
          returnToCart,
          returnToCheckout,
        },
      });
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to sign in. Please try again."
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Open forgot-password dialog
  const openForgotPassword = () => {
    setEmail("");
    setShowModel(true);
  };

  // Close and reset password-recovery dialogs
  const closeRecovery = () => {
    if (isSendingOtp || isResetting) return;

    setShowModel(false);
    setResetShowModel(false);
    setEmail("");
    setForgetEmail("");
    setOtp("");
    setNewPassword("");
    setShowNewPassword(false);
  };

  // Request password-reset OTP
  const handleEmailOtp = async (e) => {
    e.preventDefault();
    if (isSendingOtp) return;

    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      toast.error("Please enter your registered email.");
      return;
    }

    setIsSendingOtp(true);

    try {
      const response = await api.post("/auth/send-forget-otp", {
        email: normalizedEmail,
      });

      toast.success(
        response.data.message || "Verification code sent to your email."
      );

      setForgetEmail(normalizedEmail);
      setEmail("");
      setShowModel(false);
      setResetShowModel(true);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to send the verification code."
      );
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Verify OTP and reset password
  const verifyOtpReset = async (e) => {
    e.preventDefault();
    if (isResetting) return;

    if (!/^\d{6}$/.test(otp)) {
      toast.error("Please enter the 6-digit verification code.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 24) {
      toast.error("Your password must be between 8 and 24 characters.");
      return;
    }

    setIsResetting(true);

    try {
      const response = await api.post("/auth/verify-forget-otp", {
        email: forgetEmail,
        otp,
        newPassword,
      });

      toast.success(
        response.data.message || "Your password has been reset."
      );

      setResetShowModel(false);
      setForgetEmail("");
      setOtp("");
      setNewPassword("");
      setShowNewPassword(false);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to reset your password. Please try again."
      );
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <AuthLayout
      step="Your Soft Knot account"
      title="Welcome back."
      description="Sign in to revisit your favourites and keep your next handmade treasure close."
      hideMobilePortrait
    >
      <form onSubmit={handleSubmit} className="auth-form">
        <AuthField
          id="identifier"
          label="Username or email"
          icon={LuMail}
          name="identifier"
          type="text"
          autoComplete="username"
          value={formData.identifier}
          onChange={handleChanges}
          required
        />
        <div>
          <AuthField
            id="password"
            label="Password"
            icon={LuLockKeyhole}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={formData.password}
            onChange={handleChanges}
            required
            trailing={
              <AuthPasswordToggle fieldId="password" visible={showPassword}
                onToggle={() => setShowPassword((previous) => !previous)} />
            }
          />
          <div className="auth-recovery-link">
            <button type="button" ref={recoveryTrigger} onClick={openForgotPassword} className="auth-text-button">
              Forgot password?
            </button>
          </div>
        </div>

        <AuthSubmit busy={isLoggingIn} busyLabel="Signing in…">Sign in</AuthSubmit>
      </form>
      <p className="auth-footer">New to Soft Knot Crochet? <Link to="/register">Create an account</Link></p>
      <p className="auth-hint">We’ll email you a verification code after you sign in.</p>

      <AuthRecoveryDialog
        open={showModel || resetShowModel}
        busy={isSendingOtp || isResetting}
        onClose={closeRecovery}
        initialFocus={recoveryEmailInput}
        finalFocus={recoveryTrigger}
      >
        <div className="auth-dialog__top">
          <p className="auth-step">Account recovery · {resetShowModel ? "2" : "1"} of 2</p>
          <button type="button" className="auth-close" onClick={closeRecovery}
            disabled={isSendingOtp || isResetting} aria-label="Close account recovery">
            <LuX aria-hidden="true" />
          </button>
        </div>
        {resetShowModel ? (
          <div className="auth-dialog__step" key="reset">
            <Dialog.Title>Create a new password</Dialog.Title>
            <Dialog.Description className="auth-description">
              Enter the six-digit code sent to <strong>{forgetEmail}</strong> and choose a new password.
            </Dialog.Description>
            <form onSubmit={verifyOtpReset} className="auth-form">
              <AuthField ref={resetCodeInput} id="reset-otp" label="Verification code" icon={LuKeyRound}
                name="otp" type="text" inputMode="numeric" autoComplete="one-time-code" value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                pattern="[0-9]{6}" minLength={6} maxLength={6} required />
              <div>
                <AuthField id="new-password" label="New password" icon={LuLockKeyhole} name="newPassword"
                  type={showNewPassword ? "text" : "password"} autoComplete="new-password" value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)} aria-describedby="reset-password-hint"
                  minLength={8} maxLength={24} required
                  trailing={
                    <AuthPasswordToggle fieldId="new-password" label="new password" visible={showNewPassword}
                      onToggle={() => setShowNewPassword((previous) => !previous)} />
                  }
                />
                <p id="reset-password-hint" className="auth-hint">Use between 8 and 24 characters.</p>
              </div>
              <AuthSubmit busy={isResetting} busyLabel="Resetting password…">Verify and reset password</AuthSubmit>
              <button type="button" className="auth-text-button" disabled={isResetting} onClick={() => {
                if (isResetting) return;
                setResetShowModel(false);
                setShowModel(true);
                setEmail(forgetEmail);
                setOtp("");
                setNewPassword("");
              }}>Back to email</button>
            </form>
          </div>
        ) : (
          <div className="auth-dialog__step" key="email">
            <Dialog.Title>Forgot your password?</Dialog.Title>
            <Dialog.Description className="auth-description">
              Enter the email associated with your account. We’ll send you a verification code.
            </Dialog.Description>
            <form onSubmit={handleEmailOtp} className="auth-form">
              <AuthField ref={recoveryEmailInput} id="recovery-email" label="Registered email" icon={LuMail}
                name="email" type="email" autoComplete="email" value={email}
                onChange={(e) => setEmail(e.target.value)} required />
              <AuthSubmit busy={isSendingOtp} busyLabel="Sending code…">Send verification code</AuthSubmit>
              <button type="button" className="auth-text-button" disabled={isSendingOtp} onClick={closeRecovery}>
                Back to sign in
              </button>
            </form>
          </div>
        )}
      </AuthRecoveryDialog>
    </AuthLayout>
  );
};

export default Login;
