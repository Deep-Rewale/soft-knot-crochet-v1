import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { LuArrowLeft, LuArrowRight, LuEye, LuEyeOff, LuLoaderCircle } from "react-icons/lu";
import { Dialog } from "@base-ui/react/dialog";
import { StorefrontToastSlot } from "./StorefrontToastSlot";
import logo from "../../assets/svg/logo/logo.webp";
import crochetBunny from "../../assets/images/BrandStory/crochet-bunny.webp";
import "./authLayout.css";

export function AuthLayout({ step, title, description, hideMobilePortrait = false, children }) {
  const titleRef = useRef(null);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <main className="auth-layout" data-hide-mobile-portrait={hideMobilePortrait || undefined}>
      <header className="auth-header storefront-nav--hero">
        <Link className="auth-brand" to="/">
          <img src={logo} alt="" />
          <span data-hero-wordmark>Soft Knot Crochet</span>
        </Link>
        <Link className="auth-shop" to="/">
          <span className="storefront-nav__icon" aria-hidden="true"><LuArrowLeft /></span>
          <span>Back to shop</span>
        </Link>
      </header>

      <figure className="auth-portrait">
        <img src={crochetBunny} alt="Handmade crochet bunny in a green bonnet"
          loading={hideMobilePortrait ? "lazy" : undefined} decoding="async" />
        <div className="auth-portrait__tiles" aria-hidden="true">
          <span /><span /><span /><span /><span /><span />
        </div>
        <figcaption>
          <span>From the Soft Knot collection</span>
          A little joy in every stitch.
        </figcaption>
      </figure>

      <section className="auth-content" aria-labelledby="auth-title">
        <div className="auth-content__inner">
          <p className="auth-step">{step}</p>
          <h1 ref={titleRef} id="auth-title" tabIndex={-1}>{title}</h1>
          <p className="auth-description">{description}</p>
          {children}
        </div>
      </section>
    </main>
  );
}

export function AuthSubmit({ children, busy, busyLabel, disabled }) {
  return (
    <>
      <button className="auth-submit" type="submit" disabled={busy || disabled} aria-busy={busy}>
        <span>{busy ? busyLabel : children}</span>
        <span className="auth-submit__icon" aria-hidden="true">
          {busy ? <LuLoaderCircle className="auth-spinner" /> : <LuArrowRight />}
        </span>
      </button>
      <span className="sr-only" role="status">{busy ? busyLabel : ""}</span>
    </>
  );
}

export function AuthField({ id, label, icon: Icon, trailing, ...inputProps }) {
  return (
    <div className="auth-field" data-icon={Boolean(Icon)} data-trailing={Boolean(trailing)}>
      <input {...inputProps} id={id} className="auth-input" placeholder=" " />
      <label className="auth-field__label" htmlFor={id}>{label}</label>
      {Icon && <Icon className="auth-field__icon" aria-hidden="true" />}
      {trailing}
    </div>
  );
}

export function AuthPasswordToggle({ fieldId, label = "password", visible, onToggle }) {
  return (
    <button
      type="button"
      className="auth-password-toggle"
      aria-controls={fieldId}
      aria-label={`${visible ? "Hide" : "Show"} ${label}`}
      data-visible={visible}
      onClick={onToggle}
    >
      <LuEye className="auth-password-toggle__show" aria-hidden="true" />
      <LuEyeOff className="auth-password-toggle__hide" aria-hidden="true" />
    </button>
  );
}

export function AuthRecoveryDialog({ open, busy, onClose, initialFocus, finalFocus, children }) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next, details) => {
        if (next) return;
        if (busy) details.cancel();
        else onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="auth-backdrop" />
        <Dialog.Viewport className="auth-dialog-viewport">
          <Dialog.Popup
            className="auth-dialog"
            aria-busy={busy}
            initialFocus={initialFocus}
            finalFocus={finalFocus}
          >
            {children}
            {open && <StorefrontToastSlot placement="inline" />}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function AuthOtpFields({ digits, inputRefs, onDigit, onPaste, onKeyDown, error, required, maxLength }) {
  return (
    <fieldset className="auth-otp" aria-describedby={error ? "auth-otp-hint auth-otp-error" : "auth-otp-hint"}>
      <legend>Six-digit verification code</legend>
      <div className="auth-otp__slots">
        {digits.map((digit, index) => (
          <div className="auth-otp__slot" data-filled={Boolean(digit)} key={index}>
            <input
              ref={(input) => { inputRefs.current[index] = input; }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              aria-label={`Verification digit ${index + 1} of ${digits.length}`}
              aria-invalid={Boolean(error)}
              value={digit}
              onChange={(event) => onDigit(index, event.target.value)}
              onKeyDown={(event) => onKeyDown(index, event)}
              onPaste={onPaste}
              maxLength={maxLength}
              required={required}
            />
          </div>
        ))}
      </div>
      <p id="auth-otp-hint" className="auth-hint">You can paste all six digits into a slot.</p>
      {error && <p id="auth-otp-error" className="auth-otp__error" role="alert">{error}</p>}
    </fieldset>
  );
}
