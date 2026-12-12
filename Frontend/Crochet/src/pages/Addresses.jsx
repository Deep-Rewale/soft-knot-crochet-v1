import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog } from "@base-ui/react/dialog";
import { Drawer } from "@base-ui/react/drawer";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  ArrowRight, Building2, Check, CircleAlert, House, LoaderCircle, MapPin,
  Pencil, Plus, Trash2, UserRound, X,
} from "lucide-react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import toast from "../components/common/storefrontToast";
import { StorefrontToastSlot } from "../components/common/StorefrontToastSlot";
import { useAuth } from "../context/useAuth";
import api from "../services/api";
import "./addresses.css";

const MAX_ADDRESSES = 3;
const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa",
  "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
  "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands",
  "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi",
  "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];
const addressTypes = { Home: House, Office: Building2, Other: MapPin };
const initialFormData = {
  fullName: "", phoneNumber: "", label: "Home", address: "", city: "", district: "",
  state: "", country: "India", pincode: "", isDefault: false,
};

const editorQuery = "(max-width: 39.99rem), (orientation: landscape) and (max-height: 30rem)";
const getCompactEditor = () => window.matchMedia(editorQuery).matches;
function subscribeToEditorSize(callback) {
  const media = window.matchMedia(editorQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function validateAddress(data) {
  if (!data.fullName.trim()) return ["fullName", "Please enter your full name"];
  if (!/^(?:\+91)?[6-9]\d{9}$/.test(data.phoneNumber.replace(/[\s-]/g, ""))) {
    return ["phoneNumber", "Please enter a valid Indian mobile number"];
  }
  if (data.address.trim().length < 10) return ["address", "Please enter your complete house number, street and locality"];
  if (!data.city.trim()) return ["city", "Please enter or select your city/post office"];
  if (!data.district.trim()) return ["district", "Please enter or select your district"];
  if (!data.state.trim()) return ["state", "Please select your state or Union Territory"];
  if (!/^\d{6}$/.test(data.pincode.trim())) return ["pincode", "PIN code must contain exactly 6 digits"];
  return null;
}

function postalLocality(address) {
  const city = address.city;
  const district = address.district;
  return city && district && city.toLowerCase() === district.toLowerCase()
    ? city
    : [city, district].filter(Boolean).join(", ");
}

function normalizeOffices(payload) {
  const result = Array.isArray(payload) ? payload[0] : null;
  if (result?.Status === "Error" && /no records found/i.test(result.Message)) return [];
  if (result?.Status !== "Success" || !Array.isArray(result.PostOffice)) {
    throw new Error("Unexpected PIN lookup response");
  }

  return result.PostOffice.map((office, index) => {
    const name = office?.Name?.trim() || "";
    const district = office?.District?.trim() || "";
    const rawState = office?.State?.trim() || "";
    const state = INDIAN_STATES.find((entry) => entry.toLowerCase() === rawState.toLowerCase()) || rawState;
    return { id: `${name}-${index}`, name, district, state };
  }).filter((office) => office.name);
}

function AddressLayout({ action, children }) {
  return (
    <section className="addresses-page" aria-label="Saved addresses">
      <header className="addresses-masthead">
        <div className="addresses-shell addresses-masthead__inner">
          <div>
            <Link className="addresses-account" to="/profile"><UserRound size={15} aria-hidden="true" /> My account</Link>
            <h1>Saved addresses<span>.</span></h1>
            <p>Keep your delivery details ready for your next handmade find.</p>
          </div>
          {action}
        </div>
      </header>
      {children}
    </section>
  );
}

function AddressFeedback({ Icon, title, description, children }) {
  return (
    <div className="address-feedback">
      <span className="address-icon" aria-hidden="true"><Icon size={23} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </div>
  );
}

function GuestAddresses() {
  return (
    <AddressFeedback Icon={UserRound} title="Sign in to view your addresses"
      description="Sign in to manage the delivery addresses saved to your account.">
      <Link className="brand-button" to="/login">Sign in <ArrowRight size={17} aria-hidden="true" /></Link>
    </AddressFeedback>
  );
}

function AddressSkeleton() {
  return (
    <>
      <p className="sr-only" role="status">Loading saved addresses…</p>
      <div className="address-book-grid address-book-grid--featured" aria-hidden="true">
        <div className="address-card address-card--default address-skeleton"><span /><span /><span /></div>
        <div className="address-card address-skeleton"><span /><span /><span /></div>
      </div>
    </>
  );
}

function AddressCard({ entry, pending, reduced, onEdit, onDelete, onDefault }) {
  const Icon = addressTypes[entry.label] ?? MapPin;
  const label = entry.label || "Home";
  const titleId = `address-${entry._id}`;
  const settingDefault = pending?.type === "default" && pending.id === entry._id;
  return (
    <motion.article className={`address-card${entry.isDefault ? " address-card--default" : ""}`}
      aria-labelledby={titleId} layout={reduced ? false : "position"}
      initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      exit={reduced ? undefined : { opacity: 0, y: -4 }} transition={{ duration: reduced ? 0 : 0.22 }}>
      <header className="address-card__heading">
        <span className="address-icon" aria-hidden="true"><Icon size={22} /></span>
        <div>
          <p className="addresses-kicker">{label}</p>
          <h3 id={titleId} tabIndex={-1}>{entry.fullName}</h3>
        </div>
        {entry.isDefault && (
          <motion.span className="address-default-tag" layoutId={reduced ? undefined : "default-address-tag"}>
            <Check size={15} aria-hidden="true" /> Default delivery
          </motion.span>
        )}
      </header>
      <address className="address-card__postal">
        <span>{entry.address}</span>
        {postalLocality(entry) && <span>{postalLocality(entry)}</span>}
        <span>{[entry.state, entry.pincode].filter(Boolean).join(" – ")}</span>
        <span>{entry.country || "India"}</span>
        <span className="address-card__phone">{entry.phoneNumber}</span>
      </address>
      <footer className="address-card__actions">
        <button className="address-action" type="button" aria-label={`Edit ${label} address`} disabled={Boolean(pending)}
          onClick={(event) => onEdit(entry, event.currentTarget)}><Pencil size={16} aria-hidden="true" /> Edit</button>
        <button className="address-action address-action--delete" type="button" aria-label={`Delete ${label} address`}
          aria-haspopup="dialog" disabled={Boolean(pending)}
          onClick={(event) => onDelete(entry, event.currentTarget)}><Trash2 size={16} aria-hidden="true" /> Delete</button>
        {!entry.isDefault && <button className="address-action address-action--default" type="button"
          disabled={Boolean(pending)} onClick={(event) => onDefault(entry, event.currentTarget)}>
          {settingDefault && <LoaderCircle className="address-spinner" size={16} aria-hidden="true" />}
          {settingDefault ? "Setting default…" : "Set as default"}
        </button>}
      </footer>
    </motion.article>
  );
}

function AddressField({ name, label, value, change, error, hint, children, addon, indicator, ...props }) {
  const id = `address-field-${name}`;
  const Control = children ? "select" : props.rows ? "textarea" : "input";
  const description = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="address-field">
      <div className="address-field__box" data-float={Control !== "select" && !props.readOnly ? "" : undefined}
        data-filled={value || addon ? "" : undefined} data-invalid={error ? "" : undefined}>
        <label htmlFor={id}>{label}{props.required && <span aria-hidden="true"> *</span>}</label>
        <div className="address-field__control">
          {addon && <span className="address-field__addon" aria-hidden="true">{addon}</span>}
          <Control id={id} name={name} value={value} onChange={change}
            aria-invalid={error ? "true" : undefined} aria-describedby={description || undefined} {...props}>
            {children}
          </Control>
          {indicator}
        </div>
      </div>
      {hint && <p id={`${id}-hint`} className="address-field__hint" role={name === "pincode" ? "status" : undefined}>{hint}</p>}
      {error && <p id={`${id}-error`} className="address-field__error" role="alert">{error}</p>}
    </div>
  );
}

const pinMessages = {
  idle: "Enter your six-digit PIN to look up post offices.",
  loading: "Looking up your PIN code…",
  success: "PIN code found. Check the suggested location below.",
  notFound: "No post offices found. You can enter the location manually.",
  error: "PIN lookup is unavailable. You can enter the location manually.",
};

function AddressEditor({ open, editing, data, change, offices, pinStatus, fieldError, submitError,
  submitting, onSubmit, onInvalid, onClose, finalFocus }) {
  const compact = useSyncExternalStore(subscribeToEditorSize, getCompactEditor);
  const title = useRef(null);
  const Overlay = compact ? Drawer : Dialog;
  const Content = compact ? Drawer.Content : "div";
  const districts = [...new Set(offices.map((office) => office.district).filter(Boolean))];
  const field = (name) => ({
    name, value: data[name], error: fieldError?.name === name ? fieldError.message : "",
  });

  const editor = (
      <Overlay.Portal>
        <Overlay.Backdrop className="addresses-backdrop" />
        <Overlay.Viewport className={`address-editor-viewport${compact ? " address-editor-viewport--sheet" : ""}`}>
          <Overlay.Popup className="address-editor" initialFocus={title} finalFocus={finalFocus}>
            <Content className="address-editor__content">
              <form className="address-editor__form" onSubmit={onSubmit} onInvalid={onInvalid}>
                <header className="address-editor__header">
                  <div>
                    <p className="addresses-kicker">Saved addresses</p>
                    <Overlay.Title ref={title} tabIndex={-1}>{editing ? "Edit address" : "Add an address"}</Overlay.Title>
                    <Overlay.Description>Where should we send your handmade finds?</Overlay.Description>
                  </div>
                  <Overlay.Close className="address-editor__close" disabled={submitting} aria-label="Close address form">
                    <X size={21} aria-hidden="true" />
                  </Overlay.Close>
                </header>
                <div className="address-editor__body" data-base-ui-swipe-ignore>
                  <fieldset disabled={submitting}>
                    <legend id="address-type-label">Address type</legend>
                    <RadioGroup className="address-types" aria-labelledby="address-type-label" value={data.label}
                      onValueChange={(value) => change("label", value)}>
                      {Object.entries(addressTypes).map(([type, Icon]) => (
                        <Radio.Root className="address-type" key={type} value={type}>
                          <Icon size={17} aria-hidden="true" /> <span>{type}</span>
                        </Radio.Root>
                      ))}
                    </RadioGroup>
                  </fieldset>
                  <fieldset className="address-fields" disabled={submitting}>
                    <legend>Contact details</legend>
                    <AddressField {...field("fullName")} label="Full name" autoComplete="name" maxLength={100}
                      required change={(event) => change("fullName", event.target.value)} />
                    <AddressField {...field("phoneNumber")} label="Mobile number" type="tel" inputMode="numeric"
                      autoComplete="tel-national" addon="+91" maxLength={15} required
                      hint="Indian mobile number, with or without +91." change={(event) => change("phoneNumber", event.target.value)} />
                  </fieldset>
                  <fieldset className="address-fields" disabled={submitting}>
                    <legend>Delivery address</legend>
                    <div className="address-fields__wide">
                      <AddressField {...field("address")} label="House, street and locality" rows={3} minLength={10}
                        maxLength={500} autoComplete="street-address" required change={(event) => change("address", event.target.value)} />
                    </div>
                    <AddressField {...field("country")} label="Country" readOnly />
                    <AddressField {...field("pincode")} label="PIN code" inputMode="numeric" autoComplete="postal-code"
                      pattern="[0-9]{6}" maxLength={6} required hint={pinMessages[pinStatus]}
                      indicator={pinStatus === "loading"
                        ? <LoaderCircle className="address-spinner address-field__status" size={18} aria-hidden="true" />
                        : pinStatus === "success" && <Check className="address-field__status" size={18} aria-hidden="true" />}
                      change={(event) => change("pincode", event.target.value.replace(/\D/g, "").slice(0, 6))} />
                    {offices.length ? (
                      <AddressField {...field("city")} label="City / post office" required
                        change={(event) => {
                          const office = offices.find((option) => option.name === event.target.value);
                          change("city", event.target.value, { district: office?.district || data.district, state: office?.state || data.state });
                        }}>
                        <option value="">Select a post office</option>
                        {data.city && !offices.some((office) => office.name === data.city) && (
                          <option value={data.city}>{data.city} (existing value)</option>
                        )}
                        {offices.map((office) => (
                          <option key={office.id} value={office.name}>{office.name}{office.district ? ` — ${office.district}` : ""}</option>
                        ))}
                      </AddressField>
                    ) : <AddressField {...field("city")} label="City / post office" maxLength={100}
                      required change={(event) => change("city", event.target.value)} />}
                    {districts.length ? (
                      <AddressField {...field("district")} label="District" required
                        change={(event) => {
                          const office = offices.find((option) => option.district === event.target.value);
                          change("district", event.target.value, { state: office?.state || data.state });
                        }}>
                        <option value="">Select a district</option>
                        {data.district && !districts.includes(data.district) && <option value={data.district}>{data.district} (existing value)</option>}
                        {districts.map((district) => <option key={district} value={district}>{district}</option>)}
                      </AddressField>
                    ) : <AddressField {...field("district")} label="District" maxLength={100}
                      required change={(event) => change("district", event.target.value)} />}
                    <div className="address-fields__wide">
                      <AddressField {...field("state")} label="State or Union Territory" required change={(event) => change("state", event.target.value)}>
                        <option value="">Select state</option>
                        {data.state && !INDIAN_STATES.includes(data.state) && <option value={data.state}>{data.state}</option>}
                        {INDIAN_STATES.map((state) => <option key={state}>{state}</option>)}
                      </AddressField>
                    </div>
                  </fieldset>
                  <label className="address-default-choice">
                    <input type="checkbox" name="isDefault" checked={data.isDefault} disabled={submitting}
                      onChange={(event) => change("isDefault", event.target.checked)} />
                    <span><strong>Make this my default address</strong><small>Use this as your preferred delivery address at checkout.</small></span>
                  </label>
                </div>
                <footer className="address-editor__footer">
                  {submitError && <p className="address-field__error" role="alert">{submitError}</p>}
                  {submitting && <p className="sr-only" role="status">Saving address…</p>}
                  <Overlay.Close className="brand-button brand-button--quiet" disabled={submitting}>Cancel</Overlay.Close>
                  <button className="brand-button" type="submit" disabled={submitting}>
                    {submitting ? <LoaderCircle className="address-spinner" size={17} aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}
                    {submitting ? "Saving…" : editing ? "Save changes" : "Save address"}
                  </button>
                </footer>
              </form>
              {open && <StorefrontToastSlot placement="address" />}
            </Content>
          </Overlay.Popup>
        </Overlay.Viewport>
      </Overlay.Portal>
  );
  return (
    <Overlay.Root open={open} onOpenChange={(next) => { if (!next && !submitting) onClose(); }}>
      {compact ? <Drawer.VirtualKeyboardProvider>{editor}</Drawer.VirtualKeyboardProvider> : editor}
    </Overlay.Root>
  );
}

function AddressBook() {
  const [addresses, setAddresses] = useState(null);
  const [loadState, setLoadState] = useState("loading");
  const [pending, setPending] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [data, setData] = useState(initialFormData);
  const [offices, setOffices] = useState([]);
  const [pinStatus, setPinStatus] = useState("idle");
  const [fieldError, setFieldError] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [defaultError, setDefaultError] = useState("");
  const listRequest = useRef(null);
  const mutationRequest = useRef(null);
  const heading = useRef(null);
  const editorTrigger = useRef(null);
  const deleteTrigger = useRef(null);
  const keepAddress = useRef(null);
  const reduced = useReducedMotion();
  const pincode = data.pincode;

  const loadAddresses = useCallback(async () => {
    listRequest.current?.abort();
    const request = new AbortController();
    listRequest.current = request;
    setLoadState("loading");
    try {
      const response = await api.get("/addresses", { signal: request.signal });
      if (request.signal.aborted) return;
      setAddresses(response.data.addresses || []);
      setLoadState("ready");
    } catch (error) {
      if (request.signal.aborted) return;
      if (error.response?.status === 401) {
        setAddresses(null);
        setLoadState("guest");
      } else setLoadState("error");
    }
  }, []);

  useEffect(() => {
    loadAddresses();
    return () => {
      listRequest.current?.abort();
      mutationRequest.current?.abort();
    };
  }, [loadAddresses]);

  useEffect(() => {
    if (!formOpen || !/^\d{6}$/.test(pincode)) return;
    const request = new AbortController();
    let deadline;
    const debounce = setTimeout(async () => {
      setPinStatus("loading");
      deadline = setTimeout(() => {
        request.abort();
        setPinStatus("error");
      }, 6000);
      try {
        const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`, {
          signal: request.signal,
          credentials: "omit",
        });
        if (!response.ok) throw new Error("PIN lookup failed");
        const records = normalizeOffices(await response.json());
        if (request.signal.aborted) return;
        setOffices(records);
        if (!records.length) {
          setPinStatus("notFound");
          return;
        }
        const first = records[0];
        setData((previous) => ({
          ...previous, city: previous.city || first.name, district: previous.district || first.district,
          state: previous.state || first.state, country: "India",
        }));
        setPinStatus("success");
      } catch {
        if (!request.signal.aborted) {
          setOffices([]);
          setPinStatus("error");
        }
      } finally {
        clearTimeout(deadline);
      }
    }, 600);
    return () => {
      clearTimeout(debounce);
      clearTimeout(deadline);
      request.abort();
    };
  }, [formOpen, pincode]);

  const atLimit = addresses?.length >= MAX_ADDRESSES;
  const canAdd = loadState === "ready" && !atLimit && !pending;
  const aliveFocus = (ref) => ref.current?.isConnected && !ref.current.disabled ? ref.current : heading.current;

  function openEditor(entry, trigger) {
    if (pending || (!entry && !canAdd)) return;
    editorTrigger.current = trigger;
    setEditingId(entry?._id ?? null);
    setData(entry ? {
      ...initialFormData,
      ...Object.fromEntries(Object.keys(initialFormData).map((name) => [name, entry[name] || initialFormData[name]])),
      isDefault: Boolean(entry.isDefault),
    } : { ...initialFormData, isDefault: addresses.length === 0 });
    setOffices([]);
    setPinStatus("idle");
    setFieldError(null);
    setSubmitError("");
    setFormOpen(true);
  }

  function change(name, value, relatedFields) {
    setData((previous) => ({ ...previous, ...relatedFields, [name]: value }));
    setFieldError((previous) => previous?.name === name || Object.hasOwn(relatedFields ?? {}, previous?.name) ? null : previous);
    if (name === "pincode") {
      setOffices([]);
      setPinStatus("idle");
    }
  }

  async function mutate(type, id, send, messages) {
    if (mutationRequest.current) return;
    const request = new AbortController();
    mutationRequest.current = request;
    setPending({ type, id });
    try {
      const response = await send(request.signal);
      if (request.signal.aborted) return;
      toast.success(response.data.message || messages.success);
      await loadAddresses();
      if (!request.signal.aborted) messages.onSuccess?.();
    } catch (error) {
      if (request.signal.aborted) return;
      if (error.response?.status === 401) {
        listRequest.current?.abort();
        setFormOpen(false);
        setDeleteOpen(false);
        setAddresses(null);
        setLoadState("guest");
      } else messages.onError(error.response?.data?.message || messages.error);
    } finally {
      mutationRequest.current = null;
      if (!request.signal.aborted) setPending(null);
    }
  }

  function saveAddress(event) {
    event.preventDefault();
    if (mutationRequest.current) return;
    const error = validateAddress(data);
    if (error) {
      const [name, message] = error;
      setFieldError({ name, message });
      event.currentTarget.elements.namedItem(name)?.focus();
      return;
    }
    setFieldError(null);
    setSubmitError("");
    const payload = Object.fromEntries(Object.entries(data).map(([name, value]) => [name, typeof value === "string" ? value.trim() : value]));
    payload.country = "India";
    return mutate("save", editingId, (signal) => editingId
      ? api.put(`/addresses/${editingId}`, payload, { signal })
      : api.post("/addresses", payload, { signal }), {
      success: editingId ? "Address updated successfully" : "Address added successfully",
      error: "Something went wrong while saving the address",
      onSuccess: () => setFormOpen(false),
      onError: setSubmitError,
    });
  }

  function openDelete(entry, trigger) {
    deleteTrigger.current = trigger;
    setDeleteTarget(entry);
    setDeleteError("");
    setDeleteOpen(true);
  }

  function deleteAddress() {
    const id = deleteTarget?._id;
    if (!id || mutationRequest.current) return;
    setDeleteError("");
    return mutate("delete", id, (signal) => api.delete(`/addresses/${id}`, { signal }), {
      success: "Address deleted successfully",
      error: "Failed to delete address",
      onSuccess: () => setDeleteOpen(false),
      onError: setDeleteError,
    });
  }

  function setDefault(entry, trigger) {
    if (mutationRequest.current) return;
    setDefaultError("");
    const restoreFocus = document.activeElement === trigger;
    return mutate("default", entry._id, (signal) => api.patch(`/addresses/${entry._id}/default`, undefined, { signal }), {
      success: "Default address updated",
      error: "Failed to update default address",
      onSuccess: () => {
        if (!restoreFocus) return;
        requestAnimationFrame(() => {
          if (heading.current && document.activeElement === document.body) {
            document.getElementById(`address-${entry._id}`)?.focus({ preventScroll: true });
          }
        });
      },
      onError: setDefaultError,
    });
  }

  const action = loadState !== "guest" && (
    <div className="addresses-masthead__action">
      <button className="brand-button addresses-add" type="button" disabled={!canAdd}
        aria-describedby={atLimit ? "address-limit" : undefined} onClick={(event) => openEditor(null, event.currentTarget)}>
        <Plus size={20} aria-hidden="true" /> Add address
      </button>
      {atLimit && <p id="address-limit">You’ve reached the limit of three addresses. Delete one to add another.</p>}
    </div>
  );

  return (
    <AddressLayout action={action}>
      <div className="addresses-shell addresses-book">
        <h2 ref={heading} tabIndex={-1}>Your address book</h2>
        {loadState === "guest" && <GuestAddresses />}
        {loadState === "loading" && !addresses && <AddressSkeleton />}
        {loadState === "loading" && addresses && <p className="sr-only" role="status">Refreshing saved addresses…</p>}
        {loadState === "error" && <div role="alert">
          <AddressFeedback Icon={CircleAlert} title={addresses ? "Couldn’t refresh your addresses" : "Couldn’t load your addresses"}
            description={addresses ? "You’re seeing the last loaded address list." : "Please try loading your address book again."}>
            <button className="brand-button brand-button--quiet" type="button" disabled={Boolean(pending)} onClick={loadAddresses}>Try again</button>
          </AddressFeedback>
        </div>}
        {loadState === "ready" && addresses.length === 0 && (
          <AddressFeedback Icon={MapPin} title="Your little corner, delivered"
            description="Save an address to make checkout easier for your next order.">
            <button className="brand-button addresses-add" type="button" disabled={!canAdd}
              onClick={(event) => openEditor(null, event.currentTarget)}><Plus size={18} aria-hidden="true" /> Add your first address</button>
          </AddressFeedback>
        )}
        {defaultError && <p className="address-field__error" role="alert">{defaultError}</p>}
        {addresses?.length > 0 && (
          <LayoutGroup>
            <div className={`address-book-grid${addresses.some((entry) => entry.isDefault) ? " address-book-grid--featured" : ""}${atLimit ? " address-book-grid--full" : ""}`}>
              <AnimatePresence initial>
                {addresses.map((entry) => <AddressCard key={entry._id} entry={entry} pending={pending} reduced={reduced}
                  onEdit={openEditor} onDelete={openDelete} onDefault={setDefault} />)}
              </AnimatePresence>
              {!atLimit && <button className="address-add-card" type="button" disabled={!canAdd}
                onClick={(event) => openEditor(null, event.currentTarget)}>
                <span className="address-icon" aria-hidden="true"><Plus size={21} /></span>
                <span>Add another address</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>}
            </div>
          </LayoutGroup>
        )}
      </div>
      <AddressEditor open={formOpen} editing={Boolean(editingId)} data={data} change={change} offices={offices}
        pinStatus={pinStatus} fieldError={fieldError} submitError={submitError} submitting={pending?.type === "save"}
        onSubmit={saveAddress} onInvalid={(event) => {
          const firstInvalid = event.currentTarget.querySelector("input:invalid, textarea:invalid, select:invalid");
          if (firstInvalid === event.target) setFieldError({ name: event.target.name, message: event.target.validationMessage });
        }}
        onClose={() => setFormOpen(false)} finalFocus={() => aliveFocus(editorTrigger)} />
      <AlertDialog.Root open={deleteOpen} onOpenChange={(next) => { if (!next && !mutationRequest.current) setDeleteOpen(false); }}>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="addresses-backdrop" />
          <AlertDialog.Popup className="address-delete-dialog" initialFocus={keepAddress} finalFocus={() => aliveFocus(deleteTrigger)}>
            <span className="address-icon" aria-hidden="true"><Trash2 size={22} /></span>
            <AlertDialog.Title>Delete this address?</AlertDialog.Title>
            <AlertDialog.Description>
              {deleteTarget?.isDefault
                ? "This removes it from your address book. Your newest remaining address will become the default."
                : "This removes it from your address book for future checkouts."}
            </AlertDialog.Description>
            {deleteError && <p className="address-field__error" role="alert">{deleteError}</p>}
            {pending?.type === "delete" && <p className="sr-only" role="status">Deleting address…</p>}
            <div className="address-delete-dialog__actions">
              <AlertDialog.Close ref={keepAddress} className="brand-button brand-button--quiet" disabled={pending?.type === "delete"}>Keep address</AlertDialog.Close>
              <button className="brand-button address-delete-confirm" type="button" disabled={pending?.type === "delete"} onClick={deleteAddress}>
                {pending?.type === "delete" ? "Deleting…" : "Delete address"}
              </button>
            </div>
            {deleteOpen && <StorefrontToastSlot placement="inline" />}
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </AddressLayout>
  );
}

export default function Addresses() {
  const { user, loading } = useAuth();
  if (!loading && user) return <AddressBook key={user._id ?? user.id ?? user.email ?? user.username ?? "session"} />;
  return (
    <AddressLayout>
      <div className="addresses-shell addresses-book">
        <h2>Your address book</h2>
        {loading ? <AddressSkeleton /> : <GuestAddresses />}
      </div>
    </AddressLayout>
  );
}
