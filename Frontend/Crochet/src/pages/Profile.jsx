import { useEffect, useRef, useState } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { ArrowRight, LogOut, Mail, MapPin, Package, ShieldCheck, UserRound } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import daisy from "../assets/images/BrandStory/daisy-keychain.webp";
import { useAuth } from "../context/useAuth";
import "./profile.css";

const MotionLink = motion.create(Link);
const entrance = {
  visible: { transition: { staggerChildren: 0.065 } },
};
const panel = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] } },
};

const shortcuts = [
  {
    to: "/orders",
    id: "profile-orders",
    Icon: Package,
    title: "My orders",
    description: "Track your handmade orders and revisit past purchases.",
  },
  {
    to: "/addresses",
    id: "profile-addresses",
    Icon: MapPin,
    title: "Saved addresses",
    description: "Keep your delivery addresses ready for your next order.",
  },
];

function ProfileSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">Loading your account…</p>
      <div className="profile-shell profile-skeleton" aria-hidden="true" aria-busy="true">
        <div className="profile-intro">
          <div className="profile-photo" />
          <div className="profile-intro__copy">
            <div className="profile-skeleton__bar profile-skeleton__chip" />
            <div className="profile-skeleton__bar profile-skeleton__heading" />
            <div className="profile-skeleton__bar profile-skeleton__line" />
          </div>
        </div>
        <div className="profile-grid">
          <div className="profile-card profile-details">
            <div className="profile-skeleton__bar profile-skeleton__chip" />
            <div className="profile-skeleton__bar profile-skeleton__title" />
            <div className="profile-skeleton__fields">
              {["username", "email", "role"].map((field) => (
                <div className="profile-skeleton__row" key={field}>
                  <div className="profile-skeleton__bar profile-skeleton__label" />
                  <div className="profile-skeleton__bar profile-skeleton__value" />
                </div>
              ))}
            </div>
          </div>
          <div className="profile-actions">
            <div className="profile-links">
              {shortcuts.map(({ id }) => (
                <div className="profile-card profile-shortcut" key={id}>
                  <div className="profile-skeleton__bar profile-icon" />
                  <div>
                    <div className="profile-skeleton__bar profile-skeleton__title" />
                    <div className="profile-skeleton__bar profile-skeleton__line" />
                  </div>
                </div>
              ))}
            </div>
            <div className="profile-card profile-session">
              <div className="profile-skeleton__bar profile-icon" />
              <div className="profile-skeleton__bar profile-skeleton__line" />
              <div className="profile-skeleton__bar profile-skeleton__chip" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function AccountDetails({ user, username }) {
  const fields = [
    { label: "Username", value: username, Icon: UserRound },
    { label: "Email address", value: user.email || "No email available", Icon: Mail },
    { label: "Account role", value: user.role || "Customer", Icon: ShieldCheck },
  ];

  return (
    <motion.section className="profile-card profile-details" aria-labelledby="profile-details" variants={panel}>
      <p className="profile-chip"><UserRound size={14} aria-hidden="true" /> Your information</p>
      <h2 id="profile-details">Account details</h2>
      <dl className="profile-details__fields">
        {fields.map(({ label, value, Icon }) => (
          <div className="profile-details__row" key={label}>
            <dt><Icon size={17} aria-hidden="true" /> {label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </motion.section>
  );
}

export default function Profile() {
  const { user, loading, logout } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const signOutTrigger = useRef(null);
  const cancelButton = useRef(null);
  const guestHeading = useRef(null);
  const wasSignedIn = useRef(false);
  const reducedMotion = useReducedMotion();
  const signedIn = Boolean(user);
  const username = user?.username || "Customer";

  useEffect(() => {
    if (loading) return;
    if (wasSignedIn.current && !signedIn) guestHeading.current?.focus();
    wasSignedIn.current = signedIn;
  }, [loading, signedIn]);

  async function confirmSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setConfirmOpen(false);
      setSigningOut(false);
    }
  }

  return (
    <section className="profile-page" aria-label="My account">
      {loading ? <ProfileSkeleton /> : (
        <AlertDialog.Root
          open={signedIn && confirmOpen}
          onOpenChange={(open) => { if (!signingOut) setConfirmOpen(open); }}
        >
          <motion.div
            key={signedIn ? "account" : "guest"}
            className={`profile-shell${signedIn ? "" : " profile-shell--guest"}`}
            initial={reducedMotion ? false : "hidden"}
            animate="visible"
            variants={entrance}
          >
            <motion.header className="profile-intro" variants={panel}>
              <div className="profile-photo">
                <img src={daisy} alt="" width={360} height={360} decoding="async" />
              </div>
              <div className="profile-intro__copy">
                <p className="profile-chip profile-chip--welcome"><UserRound size={15} aria-hidden="true" /> My account</p>
                {signedIn ? (
                  <h1>Welcome back, <span>{username}</span></h1>
                ) : (
                  <h1 ref={guestHeading} tabIndex={-1}>Your account awaits.</h1>
                )}
                <p className="profile-intro__summary">
                  {signedIn
                    ? "A little corner for your account details, handmade orders and saved delivery addresses."
                    : "Sign in to view your account details, follow your handmade orders and find your saved addresses."}
                </p>
                {!signedIn && (
                  <Link className="brand-button shopping-action profile-sign-in" to="/login">
                    <span className="shopping-action__label">Sign in to your account</span>
                    <span className="shopping-action__icon" aria-hidden="true"><ArrowRight size={19} /></span>
                  </Link>
                )}
              </div>
            </motion.header>

            {signedIn && (
              <div className="profile-grid">
                <AccountDetails user={user} username={username} />
                <div className="profile-actions">
                  <nav className="profile-links" aria-label="Account shortcuts">
                    {shortcuts.map(({ to, id, Icon, title, description }) => (
                      <MotionLink
                        key={to}
                        className="profile-card profile-shortcut"
                        to={to}
                        aria-labelledby={id}
                        aria-describedby={`${id}-description`}
                        variants={panel}
                      >
                        <span className="profile-icon" aria-hidden="true"><Icon size={22} /></span>
                        <span className="shopping-action__icon" aria-hidden="true"><ArrowRight size={19} /></span>
                        <div className="profile-shortcut__copy">
                          <h2 id={id}>{title}</h2>
                          <p id={`${id}-description`}>{description}</p>
                        </div>
                      </MotionLink>
                    ))}
                  </nav>
                  <motion.div className="profile-card profile-session" variants={panel}>
                    <span className="profile-icon" aria-hidden="true"><LogOut size={20} /></span>
                    <div className="profile-session__copy">
                      <h2>Account session</h2>
                      <p>Finished for now? Sign out of this device.</p>
                    </div>
                    <AlertDialog.Trigger ref={signOutTrigger} className="brand-button brand-button--quiet">
                      Sign out
                    </AlertDialog.Trigger>
                  </motion.div>
                </div>
                {user.role === "admin" && (
                  <MotionLink className="profile-card profile-shortcut profile-admin" to="/admin"
                    aria-labelledby="profile-admin" aria-describedby="profile-admin-description" variants={panel}>
                    <span className="profile-icon" aria-hidden="true"><ShieldCheck size={22} /></span>
                    <div className="profile-shortcut__copy">
                      <h2 id="profile-admin">Admin dashboard</h2>
                      <p id="profile-admin-description">Manage products, orders and your store.</p>
                    </div>
                    <span className="shopping-action__icon" aria-hidden="true"><ArrowRight size={19} /></span>
                  </MotionLink>
                )}
              </div>
            )}
          </motion.div>
          <AlertDialog.Portal>
            <AlertDialog.Backdrop className="profile-dialog-backdrop" />
            <AlertDialog.Popup
              className="profile-dialog"
              initialFocus={cancelButton}
              finalFocus={() => signOutTrigger.current ?? guestHeading.current}
            >
              <span className="profile-icon" aria-hidden="true"><LogOut size={22} /></span>
              <AlertDialog.Title>Sign out of your account?</AlertDialog.Title>
              <AlertDialog.Description>You can sign in again any time to see your orders and saved addresses.</AlertDialog.Description>
              <div className="profile-dialog__actions">
                <AlertDialog.Close ref={cancelButton} className="brand-button brand-button--quiet" disabled={signingOut}>
                  Cancel
                </AlertDialog.Close>
                <button type="button" className="brand-button" onClick={confirmSignOut} disabled={signingOut}>
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
              </div>
              {signingOut && <p className="sr-only" role="status">Signing out…</p>}
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      )}
    </section>
  );
}
