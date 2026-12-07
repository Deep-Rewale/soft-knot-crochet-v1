
import React, { useRef, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import {
  LuShieldCheck,
  LuArrowLeft,
  LuMail,
  LuLeaf,
} from "react-icons/lu";
import api from "../services/api";
import toast from "react-hot-toast";
import { useAuth } from "../context/useAuth";

const LoginVerifyOTP = () => {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);

  const inputRefs = useRef([]);
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;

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

    if (!email) {
      toast.error("Email not found. Please sign in again.");
      navigate("/login");
      return;
    }

    const otpValue = otp.join("");

    if (!/^\d{6}$/.test(otpValue)) {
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

      navigate("/");
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "OTP verification failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
   <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#FAF9F6]">

    {/* Left decorative panel — matches Login/Register */}
    <section className="relative hidden lg:flex min-h-screen flex-col justify-between overflow-hidden bg-[#EAF0E5] px-14 py-10">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(#A9BCA0 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />

      <div className="pointer-events-none absolute -left-20 top-1/4 h-80 w-80 rounded-full border border-[#C8D6C0]" />
      <div className="pointer-events-none absolute -left-10 top-[32%] h-64 w-64 rounded-full border border-[#C8D6C0]" />

      <Link to="/" className="relative z-10 flex items-center gap-3">
        <img className="h-15 w-15 rounded-full" src="https://ik.imagekit.io/Deepuuu28/category_folder/category_image/category_1788348289463_geufP1kF32?updatedAt=1788348241124" alt="" />
        <span className="font-display text-2xl text-[#292724]">
          Soft Knot Crochet
        </span>
      </Link>

      <div className="relative z-10 max-w-lg py-12">
        <span className="inline-flex items-center gap-2 rounded-lg border border-[#CAD7C3] bg-white/50 px-4 py-2 text-xs text-[#53684B]">
          <LuShieldCheck size={15} />
          A little extra care for your account
        </span>

        <h1 className="mt-7 font-display text-5xl xl:text-6xl leading-[1.12] tracking-tight text-[#292724]">
          Almost there,
          <br />
          <span className="italic text-[#617858]">
            just one little step.
          </span>
        </h1>

        <p className="mt-6 max-w-md text-base leading-7 text-[#657565]">
          Your handmade favourites are waiting.
          Verify your email to continue your Soft Knot
          Crochet journey.
        </p>

        <div className="mt-10 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#D7DCCF] bg-white/80">
            <LuShieldCheck size={27} className="text-[#617858]" />
          </div>

          <div>
            <p className="font-medium text-[#292724]">
              Your account, your little corner
            </p>
            <p className="mt-1 text-sm text-[#71806C]">
              A simple step to help keep it secure.
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex justify-between border-t border-[#CAD7C3] pt-5 text-xs text-[#71806C]">
        <span>Handmade for your special moments.</span>
        <span className="flex items-center gap-2">
          <LuLeaf size={14} />
          Made with love
        </span>
      </div>
    </section>

    {/* Right verification panel */}
    <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10 lg:px-14 xl:px-20">
      <div className="w-full max-w-[430px]">

        {/* Mobile brand */}
        <Link
          to="/"
          className="mb-12 flex items-center justify-center gap-3 lg:hidden"
        >
          <img className=" h-12 w-12 object-cover rounded-full" src="https://ik.imagekit.io/Deepuuu28/category_folder/category_image/category_1788348289463_geufP1kF32?updatedAt=1788348241124" alt="brand image" />
          <span className="font-display text-xl text-[#292724]">
            Soft Knot Crochet
          </span>
        </Link>

        <div className="mb-8">
          <p className="mb-6 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#607657]">
            <LuLeaf size={14} />
            One last little step
          </p>

          <h2 className="font-display text-4xl sm:text-[42px] leading-tight tracking-tight text-[#292724]">
            Verify your email.
          </h2>

          <p className="mt-3 text-sm leading-6 text-[#81796F]">
            Enter the verification code to securely
            finish signing in to your account.
          </p>
        </div>

        <div className="mb-7 flex items-center gap-3 rounded-lg border border-[#E5E0D8] bg-white/70 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E8EFE4]">
            <LuMail size={19} className="text-[#617858]" />
          </div>

          <div className="min-w-0">
            <p className="text-xs text-[#8C847A]">
              Code sent to
            </p>
            <p className="mt-1 truncate text-sm font-medium text-[#292724]">
              {email || "Email unavailable"}
            </p>
          </div>
        </div>

        <form onSubmit={verifyOtp}>
          <label className="mb-3 block text-sm font-medium text-[#292724]">
            Six-digit verification code
          </label>

          <div className="flex justify-between gap-2">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  inputRefs.current[index] = element;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={1}
                value={digit}
                onChange={(e) =>
                  handleOtpChange(index, e.target.value)
                }
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={index === 0 ? handlePaste : undefined}
                aria-label={`OTP digit ${index + 1}`}
                className="h-12 min-w-0 flex-1 rounded-lg border border-[#E5E0D8] bg-white text-center text-lg font-semibold text-[#292724] outline-none transition focus:border-[#617858] focus:ring-2 focus:ring-[#617858]/15"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={loading || !email}
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-lg bg-[#5F7355] py-3.5 text-sm font-semibold text-white transition hover:bg-[#4D6145] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify and sign in"}
            {!loading && <LuShieldCheck size={17} />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#81796F]">
          Having trouble?
          {" "}
          <Link
            to="/login"
            className="font-medium text-[#526A49] underline underline-offset-4 hover:text-[#394B33]"
          >
            Back to sign in
          </Link>
        </p>

        <div className="mt-8 flex items-start gap-3 rounded-lg border border-[#E5E0D8] bg-white/70 p-4">
          <div className="rounded-lg bg-[#E8EFE4] p-2 text-[#617858]">
            <LuShieldCheck size={20} />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#292724]">
              Your account, your little corner
            </p>
            <p className="mt-1 text-xs leading-5 text-[#81796F]">
              Never share your verification code with anyone.
            </p>
          </div>
        </div>

        <p className="mt-8 text-center text-xs text-[#A49B8F]">
          <LuLeaf size={13} className="mr-1 inline" />
          Made with care, for you.
        </p>
      </div>
    </section>
  </div>
  )
};

export default LoginVerifyOTP;
