import React from "react";
import { Link } from "react-router-dom";
import {
  LuUserRound,
  LuMail,
  LuPackage,
  LuMapPin,
  LuArrowUpRight,
  LuShieldCheck,
} from "react-icons/lu";
import { useAuth } from "../context/useAuth";
import { GoPerson } from "react-icons/go";
import { MdOutlineAdminPanelSettings } from "react-icons/md";
import { RiExternalLinkLine } from "react-icons/ri";
import { MdOutlineEmail } from "react-icons/md";
import { BsBox } from "react-icons/bs";
import { CiLocationOn } from "react-icons/ci";
import { MdOutlineArrowOutward } from "react-icons/md";
import { MdOutlineKeyboardArrowRight } from "react-icons/md";





const Profile = () => {
  const { user, loading } = useAuth();


  if (loading) {
    return (
      <main
        className="min-h-screen bg-[#FAF9F6] text-[#292724]"
        aria-busy="true"
        aria-label="Loading profile"
      >
        <section className="border-b border-[#E5E0D8] bg-[#F3F1E9]">
          <div className="mx-auto max-w-6xl animate-pulse px-5 py-12 sm:px-8 sm:py-16">
            <div className="h-2 w-44 rounded bg-[#DED9CF]" />

            <div className="mt-7 flex flex-col justify-between gap-8 sm:flex-row sm:items-end">
              <div className="flex-1">
                <div className="h-10 w-64 max-w-full rounded bg-[#E3DED4] sm:h-12 sm:w-80" />
                <div className="mt-4 h-3 w-full max-w-md rounded bg-[#E5E0D8]" />
                <div className="mt-2 h-3 w-64 max-w-full rounded bg-[#E5E0D8]" />
              </div>

              <div className="flex items-center gap-4">
                <div className="h-16 w-16 shrink-0 rounded-full bg-[#DED9CF]" />
                <div>
                  <div className="h-3 w-24 rounded bg-[#DED9CF]" />
                  <div className="mt-3 h-4 w-36 rounded bg-[#DED9CF]" />
                  <div className="mt-2 h-3 w-24 rounded bg-[#E5E0D8]" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          <div className="animate-pulse">
            <div className="h-2.5 w-32 rounded bg-[#E5E0D8]" />
            <div className="mt-3 h-7 w-48 rounded bg-[#E5E0D8]" />

            <div className="mt-6 grid gap-0 border-y border-[#E5E0D8] md:grid-cols-2">
              {[1, 2].map((item) => (
                <div
                  key={item}
                  className={`flex gap-4 py-7 ${
                    item === 1
                      ? "border-b border-[#E5E0D8] md:border-b-0 md:border-r md:pr-8"
                      : "md:pl-8"
                  }`}
                >
                  <div className="h-11 w-11 shrink-0 bg-[#E5EBDD]" />
                  <div className="flex-1">
                    <div className="h-3 w-24 rounded bg-[#E5E0D8]" />
                    <div className="mt-3 h-4 w-40 max-w-full rounded bg-[#E5E0D8]" />
                    <div className="mt-2 h-3 w-48 max-w-full rounded bg-[#EDE9E1]" />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-12">
              <div className="h-2.5 w-36 rounded bg-[#E5E0D8]" />
              <div className="mt-3 h-7 w-52 rounded bg-[#E5E0D8]" />
              <div className="mt-3 h-3 w-full max-w-lg rounded bg-[#EDE9E1]" />

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {[1, 2].map((item) => (
                  <div
                    key={item}
                    className="border border-[#E5E0D8] bg-white p-5 sm:p-7"
                  >
                    <div className="flex justify-between">
                      <div className="h-11 w-11 bg-[#E5EBDD]" />
                      <div className="h-4 w-4 rounded bg-[#EDE9E1]" />
                    </div>
                    <div className="mt-6 h-6 w-36 rounded bg-[#E5E0D8]" />
                    <div className="mt-3 h-3 w-full rounded bg-[#EDE9E1]" />
                    <div className="mt-2 h-3 w-3/4 rounded bg-[#EDE9E1]" />
                    <div className="mt-7 border-t border-[#EEE9E1] pt-4">
                      <div className="h-3 w-32 rounded bg-[#E5E0D8]" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-[#FAF9F6] px-5">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E8EFE4] text-[#5F7355]">
            <LuUserRound size={28} strokeWidth={1.5} />
          </div>

          <p className="mt-6 text-xs uppercase tracking-[0.2em] text-[#7C8174]">
            Soft Knot Crochet
          </p>

          <h1 className="mt-3 font-display text-3xl">
            Your account awaits.
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#77736C]">
            Sign in to see your account details, orders and saved addresses.
          </p>

          <Link
            to="/login"
            className="mt-7 inline-flex items-center gap-2 border-b border-[#5F7355] pb-2 text-sm font-medium text-[#5F7355] transition-colors hover:text-[#292724]"
          >
            Sign in to your account <LuArrowUpRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  const username = user.username || "Customer";
  const email = user.email || "No email available";

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#292724]">
      {/* Premium profile header */}
      <section className="border-b border-[#E5E0D8] bg-[#F3F1E9]">
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          <p className="text-[10px] font-medium uppercase tracking-[0.23em] text-[#7B806F]">
            Soft Knot Crochet / Your Account
          </p>

          <div className="mt-6 flex flex-col justify-between gap-8 sm:flex-row sm:items-end">
            <div>
              <h1 className="font-display text-4xl tracking-tight sm:text-5xl">
                My account<span className="text-[#849477]">.</span>
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-6 text-[#77736C]">
                A little space for everything you love, from your personal
                details to the handmade treasures on their way to you.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex h-[66px] w-[66px] shrink-0 items-center justify-center   text-[#5F7355] bg-cream border border-cream text-sage rounded-full">
               <GoPerson size={27} />
              </div>

              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#858075]">
                  Welcome back
                </p>
                <h2 className="mt-1 max-w-[220px] truncate font-sans text-xl">
                  {username}
                </h2>
                <p className="mt-1 text-sm capitalize text-[#77736C]">
                  {user.role || "Customer"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        {/* Account information */}
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#7B806F]">
            Personal information
          </p>

          <div className="mt-2 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <h2 className="font-display text-2xl sm:text-3xl">
              Account details
            </h2>
            <p className="text-xs text-[#8A857B]">
              Your information at a glance
            </p>
          </div>

{/* Admin Dashboard — visible only to admins */}
{user.role === "admin" && (
  <Link
    to="/admin"
    className="group mt-8 flex items-center justify-between border rounded-md border-[#D8DFD2] bg-[#EEF2E9] p-5 transition-colors duration-300 hover:border-[#9BAF8F] sm:p-6"
  >
    <div className="flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center bg-white text-[#5F7355]">
        <MdOutlineAdminPanelSettings  size={25}/>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#718064]">
          Store management
        </p>

        <h3 className="mt-1 font-display text-xl text-[#292724]">
          Admin dashboard
        </h3>

        <p className="mt-1 text-sm text-[#77736C]">
          Manage products, orders and your store.
        </p>
      </div>
    </div>

    <RiExternalLinkLine
      size={21}
      className="shrink-0 text-[#5F7355] transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1"
    />
  </Link>
)}

          <div className="mt-6 grid border-y border-[#E5E0D8] md:grid-cols-2">
            <div className="flex min-w-0 items-start gap-4 py-6 md:border-r md:border-[#E5E0D8] md:pr-8">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#E8EFE4] text-[#5F7355]">
               <GoPerson size={25} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#858075]">
                  Username
                </p>
                <p className="mt-2 break-words text-sm font-medium">
                  {username}
                </p>
                <p className="mt-1 text-xs text-[#8A857B]">
                  Your name on Soft Knot Crochet
                </p>
              </div>
            </div>

            <div className="flex min-w-0 items-start gap-4 border-t border-[#E5E0D8] py-6 md:border-t-0 md:pl-8">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#F0E8DC] text-[#806C54]">
                <MdOutlineEmail size={25} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#858075]">
                  Email address
                </p>
                <p className="mt-2 break-all text-sm font-medium">{email}</p>
                <p className="mt-1 text-xs text-[#8A857B]">
                  Used for order and account updates
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick navigation */}
        <div className="mt-12 sm:mt-16">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#7B806F]">
            Your shopping space
          </p>

          <h2 className="mt-2 font-display text-2xl sm:text-3xl">
            Everything in one place.
          </h2>

          <p className="mt-3 max-w-xl text-sm leading-6 text-[#77736C]">
            Keep track of your handmade orders and make your next delivery a
            little easier with saved addresses.
          </p>

          <div className="mt-7 grid gap-4 md:grid-cols-2 ">
            <Link
              to="/orders"
              className="group block border border-[#E5E0D8] bg-white rounded-md p-5 transition-colors duration-300 hover:border-[#B8C4AE] sm:p-7"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center bg-[#E8EFE4] text-[#5F7355]">
                  <BsBox size={25} />
                </div>
                <MdOutlineArrowOutward
                  size={19}
                  className="text-[#8A857B] transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[#5F7355]"
                />
              </div>

              <h3 className="mt-7 font-display text-2xl">My orders</h3>

              <p className="mt-2 max-w-sm text-sm leading-6 text-[#77736C]">
                Follow your order journey, check its latest status and revisit
                your purchase history.
              </p>

              <div className="mt-7 border-t border-[#EEE9E1] pt-4 ">
                <span className="text-xs font-medium text-[#5F7355] flex items-center">
                  Explore order history
                  <span className="ml-2 transition-all group-hover:ml-3"><MdOutlineKeyboardArrowRight size={18} /></span>
                </span>
              </div>
            </Link>

            <Link
              to="/addresses"
              className="group block border border-[#E5E0D8] rounded-md bg-white p-5 transition-colors duration-300 hover:border-[#B8C4AE] sm:p-7"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center bg-[#F0E8DC] text-[#806C54]">
                 <CiLocationOn size={25} />
                </div>
                <MdOutlineArrowOutward
                  size={19}
                  className="text-[#8A857B] transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[#5F7355]"
                />
              </div>

              <h3 className="mt-7 font-display text-2xl">Saved addresses</h3>

              <p className="mt-2 max-w-sm text-sm leading-6 text-[#77736C]">
                Keep your delivery details ready for a smoother checkout next
                time you find something you love.
              </p>

              <div className="mt-7 border-t border-[#EEE9E1] pt-4">
                <span className="text-xs font-medium text-[#5F7355] flex items-center gap-2">
                  Manage delivery details
                  <span className="ml-2 transition-all group-hover:ml-3"><MdOutlineKeyboardArrowRight size={18} /></span>
                </span>
              </div>
            </Link>
          </div>
        </div>

        {/* Brand reassurance */}
        <div className="mt-10 flex items-start gap-3 border-t border-[#E5E0D8] pt-6">
          <LuShieldCheck
            size={19}
            strokeWidth={1.5}
            className="mt-0.5 shrink-0 text-[#5F7355]"
          />
          <div>
            <p className="text-sm font-medium">Your account, your space.</p>
            <p className="mt-1 text-xs leading-5 text-[#77736C]">
              Your account details help us keep your shopping and order updates
              connected in one place.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Profile;
