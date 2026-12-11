import React, { useState } from "react";
import api from "../services/api";
import toast from "../components/common/storefrontToast";
import { Link, useNavigate } from "react-router-dom";
import { LuCheck, LuLockKeyhole, LuMail, LuUserRound } from "react-icons/lu";
import { AuthField, AuthLayout, AuthPasswordToggle, AuthSubmit } from "../components/common/AuthLayout";

const Register = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
  });

  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle input changes
  const handleChanges = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Register user
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const username = formData.username.trim();
    const email = formData.email.trim().toLowerCase();
    const password = formData.password;

    if (!username || !email || !password) {
      toast.error("Please complete all the fields.");
      return;
    }

    if (password.length < 8 || password.length > 24) {
      toast.error("Password must be between 8 and 24 characters.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await api.post("/auth/register", {
        username,
        email,
        password,
      });

      toast.success(
        response.data.message || "Account created successfully!"
      );

      // Preserve the email before clearing the form.
      const registeredEmail = response.data.email || email;

      setFormData({
        username: "",
        email: "",
        password: "",
      });

      setConfirmPassword("");

      // Continue to your existing registration OTP page.
      navigate("/verify-otp", {
        state: {
          email: registeredEmail,
        },
      });
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to create your account. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      step="Your Soft Knot account · Step 1 of 2"
      title="Create your account."
      description="A few details and you’re ready to discover your next favourite handmade piece."
      hideMobilePortrait
    >
      <form onSubmit={handleSubmit} className="auth-form">
        <AuthField
          id="username"
          label="Username"
          icon={LuUserRound}
          name="username"
          type="text"
          autoComplete="username"
          value={formData.username}
          onChange={handleChanges}
          maxLength={30}
          required
        />
        <div>
          <AuthField
            id="email"
            label="Email address"
            icon={LuMail}
            name="email"
            type="email"
            autoComplete="email"
            value={formData.email}
            onChange={handleChanges}
            aria-describedby="registration-email-hint"
            required
          />
          <p id="registration-email-hint" className="auth-hint">
            We'll send a verification code to this email.
          </p>
        </div>

        <div>
          <AuthField
            id="password"
            label="Password"
            icon={LuLockKeyhole}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={formData.password}
            onChange={handleChanges}
            aria-describedby="registration-password-hint"
            minLength={8}
            maxLength={24}
            required
            trailing={
              <AuthPasswordToggle fieldId="password" visible={showPassword}
                onToggle={() => setShowPassword((previous) => !previous)} />
            }
          />
          <p id="registration-password-hint" className="auth-hint">
            Use between 8 and 24 characters.
          </p>
        </div>

        <div>
          <AuthField
            id="confirmPassword"
            label="Confirm password"
            icon={LuLockKeyhole}
            name="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={8}
            maxLength={24}
            required
            trailing={
              <AuthPasswordToggle fieldId="confirmPassword" label="confirm password" visible={showConfirmPassword}
                onToggle={() => setShowConfirmPassword((previous) => !previous)} />
            }
          />
          {confirmPassword &&
            formData.password === confirmPassword && (
              <p className="auth-field-feedback" role="status">
                <LuCheck size={15} aria-hidden="true" />
                Passwords match
              </p>
            )}
        </div>

        <AuthSubmit busy={isSubmitting} busyLabel="Creating account…">Create account</AuthSubmit>
      </form>
      <p className="auth-footer">Already have an account? <Link to="/login">Sign in</Link></p>
    </AuthLayout>
  );
};

export default Register;
