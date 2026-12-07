import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import toast from "react-hot-toast";
import {
  LuArrowLeft,
  LuArrowRight,
  LuCheck,
  LuHeart,
  LuLeaf,
  LuLoaderCircle,
  LuLockKeyhole,
  LuMail,
  LuMailCheck,
  LuShieldCheck,
  LuSparkles,
} from "react-icons/lu";
import { FaArrowRightToBracket } from "react-icons/fa6";
 import { IoIosArrowBack } from "react-icons/io"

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

    if (!email) {
      toast.error("Your email is missing. Please register again.");
      navigate("/register");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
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
      toast.error(
        error.response?.data?.message ||
          "Verification failed. Please check your code and try again."
      );
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#292724] lg:grid lg:grid-cols-2">
      {/* LEFT BRAND PANEL */}
      <section className="relative hidden min-h-screen overflow-hidden bg-[#E8EFE4] px-12 py-10 lg:flex lg:flex-col lg:justify-between xl:px-16">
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
        <div className="relative z-10 my-auto max-w-xl py-16">
          <div className="mb-6 inline-flex items-center gap-2 rounded-md border border-[#A5B69A]/60 bg-white/50 px-4 py-2 text-xs font-semibold text-[#526749]">
            <LuSparkles size={15} />
            One little step to get started
          </div>

          <h1 className="font-display text-5xl font-medium leading-[1.15] tracking-tight xl:text-6xl">
            Almost there,
            <br />
            just one more
            <br />
            <span className="italic text-[#5F7355]">
              little step.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-base leading-8 text-[#66715F]">
            Confirm your email to finish setting up your account
            and make room for more handmade happiness.
          </p>

          {/* Verification illustration */}
          <div className="mt-12 max-w-md rounded-md border border-white/80 bg-white/65 p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-[#E8EFE4] text-[#5F7355]">
                <LuMailCheck size={28} />
              </div>

              <div>
                <p className="font-display text-2xl italic text-[#46583E]">
                  Check your inbox.
                </p>

                <p className="mt-2 text-sm leading-6 text-[#66715F]">
                  Your verification code is the key to your
                  new Soft Knot account.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 border-t border-[#DCE5D6] pt-4 text-xs font-medium text-[#5F7355]">
              <LuShieldCheck size={16} />
              A verified email helps keep your account secure.
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-[#A5B69A]/50 pt-5 text-xs text-[#66715F]">
          <span>Handmade for your special moments.</span>

          <span className="inline-flex items-center gap-1.5">
            <LuHeart size={14} />
            Made with love
          </span>
        </div>
      </section>

      {/* RIGHT VERIFICATION PANEL */}
      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-8 sm:py-10 lg:justify-center lg:px-12 xl:px-20">
        {/* Mobile logo */}
        <div className="mb-12 flex items-center justify-between lg:hidden">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-13 w-13 items-center justify-center rounded-full bg-[#5F7355] text-white">
              <img className="h-full w-full object-cover rounded-full" src="https://ik.imagekit.io/Deepuuu28/category_folder/category_image/category_1788348289463_geufP1kF32?updatedAt=1788348241124" alt="" />
            </div>

            <div>
              <span className="block font-display text-xl font-semibold">
                Soft Knot Crochet
              </span>
            </div>
          </Link>

          <span className="rounded-md bg-[#E8EFE4] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#526749]">
            Step 2 of 2
          </span>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-4">
          <div className="mb-8 hidden items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#5F7355] lg:flex">
            <LuLeaf size={15} />
            Your handmade happy place
          </div>

          {/* Email illustration */}
          <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-md border border-[#DCE5D6] bg-[#E8EFE4] text-[#5F7355]">
            <LuMailCheck size={30} />
          </div>

          <h2 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">
            Check your inbox
            <span className="text-[#5F7355]">.</span>
          </h2>

          <p className="mt-4 text-sm leading-7 text-[#777268] sm:text-base">
            We've sent a 6-digit verification code to your email.
            Enter it below to activate your Soft Knot account.
          </p>

          {/* Destination email */}
          <div className="mt-6 flex items-center gap-3 rounded-md border border-[#E5E0D8] bg-white/70 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#F0EDE6] text-[#777268]">
              <LuMail size={19} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs text-[#8A8378]">
                Verification email sent to
              </p>

              <p className="mt-1 break-all text-sm font-semibold text-[#37352F]">
                {maskedEmail(email)}
              </p>
            </div>

            <LuCheck size={18} className="shrink-0 text-[#5F7355]" />
          </div>

          {/* OTP form */}
          <form onSubmit={verifyOtp} className="mt-8">
            <label className="mb-3 block text-sm font-semibold text-[#37352F]">
              Enter verification code
            </label>

            <div className="grid grid-cols-6 gap-2.5 sm:gap-3">
              {otpDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    inputRefs.current[index] = element;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  aria-label={`Verification digit ${index + 1}`}
                  aria-invalid={false}
                  value={digit}
                  onChange={(e) =>
                    handleOtpChange(index, e.target.value)
                  }
                  onPaste={handlePaste}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  maxLength={6}
                  className={`h-12 min-w-0 rounded-md border bg-white text-center text-lg font-semibold text-[#292724] outline-none transition focus:border-[#5F7355] focus:ring-4 focus:ring-[#5F7355]/10 sm:h-14 sm:text-xl ${
                    digit
                      ? "border-[#A5B69A]"
                      : "border-[#E5E0D8]"
                  }`}
                  required
                />
              ))}
            </div>

            <p className="mt-3 text-xs leading-5 text-[#8A8378]">
              Enter the code from your email. You can also
              paste all six digits into a box.
            </p>

            <button
              type="submit"
              disabled={isVerifying || otp.length !== 6}
              className="group mt-7 flex w-full items-center justify-center gap-2 rounded-md bg-[#5F7355] px-6 py-4 text-sm font-semibold text-white transition duration-300 hover:bg-[#46583E] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isVerifying ? (
                <>
                  <LuLoaderCircle size={18} className="animate-spin" />
                  Verifying email...
                </>
              ) : (
                <>
                  Verify email
                  <FaArrowRightToBracket
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </form>

          {/* Helpful guidance */}
          <div className="mt-7 rounded-md border border-[#E5E0D8] bg-white/70 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#E8EFE4] text-[#5F7355]">
                <LuShieldCheck size={19} />
              </div>

              <div>
                <p className="text-xs font-semibold text-[#37352F]">
                  Didn't receive your code?
                </p>

                <p className="mt-1 text-xs leading-5 text-[#777268]">
                  Check your spam or junk folder. Make sure you
                  use the newest code if you requested another one.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-7 text-center">
            <Link
              to="/register"
              className="inline-flex items-center btn-secondary gap-2 text-sm font-semibold text-[#5F7355] transition hover:text-[#37452F]"
            >
              <IoIosArrowBack size={16} />
              Back to registration
            </Link>
          </div>

          <div className="mt-9 flex items-center justify-center gap-2 text-xs text-[#9A9387]">
            <LuLockKeyhole size={13} />
            Made with care, for you.
          </div>
        </div>
      </section>
    </main>
  );
};

export default VerifyOTP;
