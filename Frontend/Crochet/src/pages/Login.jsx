
import React, { useState } from "react";
import api from "../services/api";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import {
  LuArrowLeft,
  LuArrowRight,
  LuCheck,
  LuEye,
  LuEyeOff,
  LuHeart,
  LuLeaf,
  LuLoaderCircle,
  LuLockKeyhole,
  LuMail,
  LuShieldCheck,
  LuSparkles,
  LuX,
} from "react-icons/lu";
import { FaArrowRightToBracket } from "react-icons/fa6";
import { IoIosArrowBack } from "react-icons/io";
import BrandImage from "../assets/images/HeroSliderImg/CrochetedChicksSharingFlowers.png"



const inputClass =
  "w-full rounded-md border border-[#E5E0D8] bg-white px-4 py-3.5 text-sm text-[#292724] outline-none transition placeholder:text-[#A29B90] focus:border-[#5F7355] focus:ring-4 focus:ring-[#5F7355]/10";

const labelClass =
  "mb-2 block text-sm font-semibold text-[#37352F]";

const Login = () => {
  const navigate = useNavigate();

  // Login form
  const [formData, setFormData] = useState({
    identifier: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Forgot password flow
  const [showModel, setShowModel] = useState(false);
  const [resetShowModel, setResetShowModel] = useState(false);

  const [email, setEmail] = useState("");
  const [forgetEmail, setForgetEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otp, setOtp] = useState("");

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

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
    <main className="min-h-screen bg-[#FAF9F6] text-[#292724] lg:grid lg:grid-cols-2">
      {/* Left brand panel: desktop */}
      <section className="relative hidden min-h-screen overflow-hidden bg-[#E8EFE4] px-12 py-10 lg:flex lg:flex-col lg:justify-between xl:px-16">
        {/* Decorative background */}
        <div
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              "radial-gradient(#8FA184 0.8px, transparent 0.8px)",
            backgroundSize: "22px 22px",
          }}
        />

        <div className="pointer-events-none absolute -left-28 top-1/4 h-96 w-96 rounded-full border border-[#A5B69A]/50" />
        <div className="pointer-events-none absolute -left-12 top-[30%] h-64 w-64 rounded-full border border-[#A5B69A]/50" />
        <div className="pointer-events-none absolute -right-36 bottom-10 h-96 w-96 rounded-full bg-[#D7E2D0]/70 blur-3xl" />

        {/* Brand */}
        <Link
          to="/"
          className="relative z-10 inline-flex w-fit items-center gap-3"
        >
          <div className="flex h-15 w-15 border border-[#E8EFE4]  items-center justify-center rounded-full bg-[#5F7355] text-white">
            <img className="h-full w-full object-cover rounded-full" src="https://ik.imagekit.io/Deepuuu28/category_folder/category_image/category_1788348289463_geufP1kF32?updatedAt=1788348241124" alt="" />
          </div>

          <div>
            <span className="block font-display text-2xl font-semibold tracking-tight">
              Soft Knot Crochet
            </span>
           
          </div>
        </Link>

        {/* Editorial brand section */}
        <div className="relative z-10 my-auto max-w-xl py-16">
          <div className="mb-6 inline-flex items-center gap-2 rounded-md border border-[#A5B69A]/60 bg-white/50 px-4 py-2 text-xs font-semibold text-[#526749]">
            <LuSparkles size={15} />
            Little things, handmade with love
          </div>

          <h1 className="font-display text-5xl font-medium leading-[1.15] tracking-tight xl:text-6xl">
            Some things
            <br />
            are better when
            <br />
            <span className="italic text-[#5F7355]">
              made by hand.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-base leading-8 text-[#66715F]">
            Thoughtfully crafted crochet pieces, made to bring
            warmth to your everyday moments and a little joy to
            someone you love.
          </p>

          {/* Decorative product-inspired composition */}
          <div className="relative mt-12 flex max-w-md items-center gap-4">
            <div className="relative flex h-36 w-32 shrink-0 items-center justify-center overflow-hidden rounded-t-full rounded-b-[45%] bg-[#F5E6D4] shadow-sm">
              <img className="h-full w-full object-cover" src={BrandImage} alt="Soft Knot Crochet Product Image" />
            </div>

            <div className="flex-1 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-md border border-white/80 bg-white/75 px-4 py-3 shadow-sm">
                <LuHeart size={17} className="text-[#B9786E]" />
                <span className="text-sm font-medium">
                  Made with care
                </span>
              </div>

              <div className="rounded-md border border-white/80 bg-white/75 p-4 shadow-sm">
                <p className="font-display text-xl italic">
                  A little joy,
                </p>
                <p className="font-display text-xl italic text-[#5F7355]">
                  in every stitch.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Panel footer */}
        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-[#A5B69A]/50 pt-5 text-xs text-[#66715F]">
          <span>Handmade for your special moments.</span>
          <span className="inline-flex items-center gap-1.5">
            <LuLeaf size={14} />
            Made with love
          </span>
        </div>
      </section>

      {/* Login panel */}
      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-8 sm:py-10 lg:justify-center lg:px-12 xl:px-20">
        {/* Mobile brand header */}
        <div className="mb-12 flex items-center justify-between lg:hidden">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#5F7355] text-white">
              <img className="h-full w-full object-cover rounded-full" src="https://ik.imagekit.io/Deepuuu28/category_folder/category_image/category_1788348289463_geufP1kF32?updatedAt=1788348241124" alt="" />
            </div>

            <div>
              <span className="block eyebrow  font-semibold">
                Soft Knot Crochet
              </span>
      
            </div>
          </Link>

          <span className="rounded-md bg-[#E8EFE4] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#526749]">
            Welcome back
          </span>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-4">
          <div className="mb-8 hidden items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#5F7355] lg:flex">
            <LuLeaf size={15} />
            Your handmade happy place
          </div>

          <div className="mb-8">
            <h2 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">
              Welcome back<span className="text-[#5F7355]">.</span>
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#777268] sm:text-base">
              Sign in to revisit your favourites and keep your
              next handmade treasure close.
            </p>
          </div>

          {/* Login form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className={labelClass} htmlFor="identifier">
                Username or email
              </label>

              <div className="relative">
                <LuMail
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#999184]"
                />

                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  value={formData.identifier}
                  onChange={handleChanges}
                  placeholder="Enter your username or email"
                  className={`${inputClass} pl-11`}
                  required
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label className="text-sm font-semibold text-[#37352F]" htmlFor="password">
                  Password
                </label>

                <button
                  type="button"
                  onClick={openForgotPassword}
                  className="text-xs font-semibold text-[#5F7355] transition hover:text-[#37452F] sm:text-sm"
                >
                  Forgot password?
                </button>
              </div>

              <div className="relative">
                <LuLockKeyhole
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#999184]"
                />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChanges}
                  placeholder="Enter your password"
                  className={`${inputClass} pl-11 pr-12`}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#999184] transition hover:text-[#5F7355]"
                >
                  {showPassword ? (
                    <LuEyeOff size={19} />
                  ) : (
                    <LuEye size={19} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="group mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-[#5F7355] px-6 py-4 text-sm font-semibold text-white transition duration-300 hover:bg-[#46583E] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoggingIn ? (
                <>
                  <LuLoaderCircle size={18} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <FaArrowRightToBracket
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </form>

          {/* Registration link */}
          <div className="mt-7 text-center text-sm text-[#777268]">
            New to Soft Knot Crochet?{" "}
            <Link
              to="/register"
              className="font-semibold text-[#5F7355] underline decoration-[#CBBBA7] underline-offset-4 transition hover:text-[#37452F]"
            >
              Create an account
            </Link>
          </div>

          {/* OTP note */}
          <div className="mt-9 flex items-start gap-3 rounded-md border border-[#E5E0D8] bg-white/70 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#E8EFE4] text-[#5F7355]">
              <LuShieldCheck size={19} />
            </div>

            <div>
              <p className="text-xs font-semibold text-[#37352F]">
                An extra layer of security
              </p>
              <p className="mt-1 text-xs leading-5 text-[#777268]">
                After signing in, you&apos;ll verify your account
                with the email OTP we send you.
              </p>
            </div>
          </div>

          <div className="mt-10 flex items-center justify-center gap-2 text-xs text-[#9A9387]">
            <LuHeart size={13} />
            Made with care, for you.
          </div>
        </div>
      </section>

      {/* Forgot password dialog */}
      {showModel && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[#201E1B]/50 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeRecovery();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="forgot-title"
            className="w-full max-w-md rounded-t-3xl border border-[#E5E0D8] bg-[#FAF9F6] p-6 shadow-2xl sm:rounded-md sm:p-8"
          >
            <div className="mb-6 flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-[#E8EFE4] text-[#5F7355]">
                <LuMail size={22} />
              </div>

              <button
                type="button"
                onClick={closeRecovery}
                disabled={isSendingOtp}
                aria-label="Close forgot password dialog"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E0D8] bg-white text-[#777268] hover:bg-[#F0EDE6] disabled:opacity-50"
              >
                <LuX size={18} />
              </button>
            </div>

            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#5F7355]">
              Account recovery
            </p>

            <h2 id="forgot-title" className="font-display text-3xl font-medium">
              Forgot your password?
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#777268]">
              Enter the email associated with your account. We&apos;ll
              send you a verification code to reset your password.
            </p>

            <form onSubmit={handleEmailOtp} className="mt-6 space-y-5">
              <div>
                <label className={labelClass} htmlFor="recovery-email">
                  Registered email
                </label>

                <input
                  id="recovery-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSendingOtp}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#5F7355] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#46583E] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSendingOtp ? (
                  <>
                    <LuLoaderCircle size={18} className="animate-spin" />
                    Sending code...
                  </>
                ) : (
                  <>
                    Send verification code
                    <LuArrowRight size={17} />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={closeRecovery}
                disabled={isSendingOtp}
                className="flex w-full items-center btn-secondary justify-center gap-2 py-2 text-sm font-medium text-[#777268] hover:text-[#292724] disabled:opacity-50"
              >
                <IoIosArrowBack size={16} />
                Back to sign in
              </button>
            </form>
          </section>
        </div>
      )}

      {/* Verify OTP and set a new password */}
      {resetShowModel && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[#201E1B]/50 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeRecovery();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-title"
            className="w-full max-w-md rounded-t-3xl border border-[#E5E0D8] bg-[#FAF9F6] p-6 shadow-2xl sm:rounded-md sm:p-8"
          >
            <div className="mb-6 flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-[#E8EFE4] text-[#5F7355]">
                <LuLockKeyhole size={22} />
              </div>

              <button
                type="button"
                onClick={closeRecovery}
                disabled={isResetting}
                aria-label="Close password reset dialog"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E0D8] bg-white text-[#777268] hover:bg-[#F0EDE6] disabled:opacity-50"
              >
                <LuX size={18} />
              </button>
            </div>

            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#5F7355]">
              Almost there
            </p>

            <h2 id="reset-title" className="font-display text-3xl font-medium">
              Create a new password
            </h2>

            <p className="mt-3 break-words text-sm leading-6 text-[#777268]">
              Enter the six-digit code sent to{" "}
              <span className="font-semibold text-[#37352F]">
                {forgetEmail}
              </span>{" "}
              and choose a new password.
            </p>

            <form onSubmit={verifyOtpReset} className="mt-6 space-y-5">
              <div>
                <label className={labelClass} htmlFor="reset-otp">
                  Verification code
                </label>

                <input
                  id="reset-otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  className={`${inputClass} text-center text-lg font-semibold tracking-[0.35em]`}
                  pattern="[0-9]{6}"
                  minLength={6}
                  maxLength={6}
                  required
                />

                <p className="mt-2 text-xs text-[#8A8378]">
                  Use the code from your password-reset email.
                </p>
              </div>

              <div>
                <label className={labelClass} htmlFor="new-password">
                  New password
                </label>

                <div className="relative">
                  <input
                    id="new-password"
                    name="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Choose a new password"
                    className={`${inputClass} pr-12`}
                    minLength={8}
                    maxLength={24}
                    required
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowNewPassword((previous) => !previous)
                    }
                    aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#999184] hover:text-[#5F7355]"
                  >
                    {showNewPassword ? (
                      <LuEyeOff size={19} />
                    ) : (
                      <LuEye size={19} />
                    )}
                  </button>
                </div>

                <p className="mt-2 text-xs text-[#8A8378]">
                  Use between 8 and 24 characters.
                </p>
              </div>

              <button
                type="submit"
                disabled={isResetting}
                className="flex w-full items-center justify-center gap-2 rounded-md  bg-[#5F7355] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#46583E] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isResetting ? (
                  <>
                    <LuLoaderCircle size={18} className="animate-spin" />
                    Resetting password...
                  </>
                ) : (
                  <>
                    <LuCheck size={18} />
                    Verify and reset password
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isResetting) return;

                  setResetShowModel(false);
                  setShowModel(true);
                  setEmail(forgetEmail);
                  setOtp("");
                  setNewPassword("");
                }}
                disabled={isResetting}
                className="flex w-full btn-secondary items-center justify-center gap-2 py-2 text-sm font-medium text-[#777268] hover:text-[#292724] disabled:opacity-50"
              >
                <IoIosArrowBack size={16} />
                Back to email
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
};

export default Login;
