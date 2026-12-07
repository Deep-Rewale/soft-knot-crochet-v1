import React, { useState } from "react";
import api from "../services/api";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import {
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
  LuUserRound,
} from "react-icons/lu";
import BrandImage from "../assets/images/HeroSliderImg/CrochetedChicksSharingFlowers.png"
import { FaArrowRightToBracket } from "react-icons/fa6";


const crochetImage = BrandImage;

const inputClass =
  "w-full rounded-md border border-[#E5E0D8] bg-white px-4 py-3.5 text-sm text-[#292724] outline-none transition placeholder:text-[#A29B90] focus:border-[#5F7355] focus:ring-4 focus:ring-[#5F7355]/10";

const labelClass =
  "mb-2 block text-sm font-semibold text-[#37352F]";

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
    <main className="min-h-screen bg-[#FAF9F6] text-[#292724] lg:grid lg:grid-cols-2">
      {/* LEFT BRAND PANEL */}
      <section className="relative hidden min-h-screen overflow-hidden bg-[#E8EFE4] px-12 py-10 lg:flex lg:flex-col lg:justify-between xl:px-16">
        {/* Dotted background */}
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

        {/* Logo */}
        <Link
          to="/"
          className="relative z-10 inline-flex w-fit items-center gap-3"
        >
          <div className="flex h-15 w-15 items-center justify-center rounded-full bg-[#5F7355] text-white">
           <img className="h-full w-full object-cover rounded-full" src="https://ik.imagekit.io/Deepuuu28/category_folder/category_image/category_1788348289463_geufP1kF32?updatedAt=1788348241124" alt="" />
          </div>

          <div>
            <span className="block font-display text-2xl font-semibold tracking-tight">
              Soft Knot Crochet
            </span>
            
          </div>
        </Link>

        {/* Brand message */}
        <div className="relative z-10 my-auto max-w-xl py-12">
          <div className="mb-6 inline-flex items-center gap-2 rounded-md border border-[#A5B69A]/60 bg-white/50 px-4 py-2 text-xs font-semibold text-[#526749]">
            <LuSparkles size={15} />
            A little joy in every stitch
          </div>

          <h1 className="font-display text-5xl font-medium leading-[1.15] tracking-tight xl:text-6xl">
            Your story,
            <br />
            your little
            <br />
            <span className="italic text-[#5F7355]">
              handmade joys.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-base leading-8 text-[#66715F]">
            Join our little community and discover thoughtfully
            crafted crochet pieces, made to bring warmth to your
            everyday moments.
          </p>

          {/* Product image */}
          <div className="mt-10 max-w-md overflow-hidden rounded-md border border-white/80 bg-white/60 p-3 shadow-sm">
            {crochetImage ? (
              <img
                src={crochetImage}
                alt="Handmade crochet flowers by Soft Knot Crochet"
                className="h-48 w-full rounded-md object-cover"
              />
            ) : (
              <div className="flex h-48 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F5E6D4] via-[#E8D8C6] to-[#D7E2D0]">
                <div className="flex flex-col items-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/75 text-[#5F7355]">
                    <LuHeart size={32} />
                  </div>
                  <p className="mt-3 font-display text-2xl italic text-[#46583E]">
                    Made with love
                  </p>
                  <p className="mt-1 text-xs text-[#66715F]">
                    Crafted just for you
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 px-3 py-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8EFE4] text-[#5F7355]">
                <LuLeaf size={20} />
              </div>

              <div>
                <p className="text-sm font-semibold">
                  Handmade with care
                </p>
                <p className="mt-1 text-xs text-[#777268]">
                  Little details. Lasting memories.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Left footer */}
        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-[#A5B69A]/50 pt-5 text-xs text-[#66715F]">
          <span>Handmade for your special moments.</span>
          <span className="inline-flex items-center gap-1.5">
            <LuHeart size={14} />
            Made with love
          </span>
        </div>
      </section>

      {/* RIGHT REGISTRATION PANEL */}
      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-8 sm:py-10 lg:justify-center lg:px-12 xl:px-20">
        {/* Mobile logo */}
        <div className="mb-10 flex items-center justify-between lg:hidden">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-13 w-13 items-center justify-center rounded-full bg-[#5F7355] text-white">
              <img className="h-full w-full object-cover rounded-full" src="https://ik.imagekit.io/Deepuuu28/category_folder/category_image/category_1788348289463_geufP1kF32?updatedAt=1788348241124" alt="" />
            </div>

            <div>
              <span className="block eyebrow font-semibold">
                Soft Knot Crochet
              </span>
              
            </div>
          </Link>

          <span className="rounded-md bg-[#E8EFE4] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#526749]">
            Join us
          </span>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-4">
          <div className="mb-8 hidden items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#5F7355] lg:flex">
            <LuLeaf size={15} />
            Become part of something handmade
          </div>

          <div className="mb-8">
            <h2 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">
              Create your account
              <span className="text-[#5F7355]">.</span>
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#777268] sm:text-base">
              A few little details, and you're ready to discover
              your next favourite handmade piece.
            </p>
          </div>

          {/* Registration form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username */}
            <div>
              <label
                htmlFor="username"
                className={labelClass}
              >
                Username
              </label>

              <div className="relative">
                <LuUserRound
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#999184]"
                />

                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={formData.username}
                  onChange={handleChanges}
                  placeholder="Choose a username"
                  className={`${inputClass} pl-11`}
                  maxLength={30}
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className={labelClass}
              >
                Email address
              </label>

              <div className="relative">
                <LuMail
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#999184]"
                />

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChanges}
                  placeholder="Enter your email address"
                  className={`${inputClass} pl-11`}
                  required
                />
              </div>

              <p className="mt-2 text-xs text-[#8A8378]">
                We'll send a verification code to this email.
              </p>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className={labelClass}
              >
                Password
              </label>

              <div className="relative">
                <LuLockKeyhole
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#999184]"
                />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={handleChanges}
                  placeholder="Create a password"
                  className={`${inputClass} pl-11 pr-12`}
                  minLength={8}
                  maxLength={24}
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#999184] transition hover:text-[#5F7355]"
                >
                  {showPassword ? (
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

            {/* Confirm password */}
            <div>
              <label
                htmlFor="confirmPassword"
                className={labelClass}
              >
                Confirm password
              </label>

              <div className="relative">
                <LuLockKeyhole
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#999184]"
                />

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Enter your password again"
                  className={`${inputClass} pl-11 pr-12`}
                  minLength={8}
                  maxLength={24}
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword((previous) => !previous)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#999184] transition hover:text-[#5F7355]"
                >
                  {showConfirmPassword ? (
                    <LuEyeOff size={19} />
                  ) : (
                    <LuEye size={19} />
                  )}
                </button>
              </div>

              {confirmPassword &&
                formData.password === confirmPassword && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-[#526749]">
                    <LuCheck size={14} />
                    Passwords match
                  </p>
                )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="group mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-[#5F7355] px-6 py-4 text-sm font-semibold text-white transition duration-300 hover:bg-[#46583E] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <LuLoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                  Creating account...
                </>
              ) : (
                <>
                  Create account
                  <FaArrowRightToBracket
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </form>

          {/* Sign in link */}
          <div className="mt-7 text-center text-sm text-[#777268]">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-[#5F7355] underline decoration-[#CBBBA7] underline-offset-4 transition hover:text-[#37452F]"
            >
              Sign in
            </Link>
          </div>

          {/* Security note */}
          <div className="mt-8 flex items-start gap-3 rounded-md border border-[#E5E0D8] bg-white/70 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#E8EFE4] text-[#5F7355]">
              <LuShieldCheck size={19} />
            </div>

            <div>
              <p className="text-xs font-semibold text-[#37352F]">
                Your account, your little corner
              </p>

              <p className="mt-1 text-xs leading-5 text-[#777268]">
                We'll ask you to verify your email after creating
                your account to help keep it secure.
              </p>
            </div>
          </div>

          <div className="mt-9 flex items-center justify-center gap-2 text-xs text-[#9A9387]">
            <LuHeart size={13} />
            Made with care, for you.
          </div>
        </div>
      </section>
    </main>
  );
};

export default Register;