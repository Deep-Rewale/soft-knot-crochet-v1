import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../services/api";
import {
  LuMapPin,
  LuPlus,
  LuPencil,
  LuTrash2,
  LuX,
  LuBuilding2,
  LuMapPinned,
  LuCheck,
  LuLoaderCircle,
  LuArrowRight,
  LuShieldCheck,
} from "react-icons/lu";

import { IoHomeOutline } from "react-icons/io5";


const MAX_ADDRESSES = 3;

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

const initialFormData = {
  fullName: "",
  phoneNumber: "",
  label: "Home",
  address: "",
  city: "",
  district: "",
  state: "",
  country: "India",
  pincode: "",
  isDefault: false,
};

const inputClass =
  "w-full rounded-md border border-[#E5E0D8] bg-white px-4 py-3 text-sm text-[#292724] outline-none transition placeholder:text-[#A29B90] hover:border-[#CBBBA7] focus:border-[#5F7355] focus:ring-4 focus:ring-[#5F7355]/10";

const labelClass =
  "mb-2 block text-sm font-medium text-[#37352F]";

const sectionHeadingClass =
  "mb-4 flex items-center gap-2 text-sm font-semibold text-[#292724]";

const AddressSkeleton = () => (
  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
    {[1, 2, 3].map((item) => (
      <div
        key={item}
        className="animate-pulse rounded-2xl border border-[#E5E0D8] bg-white p-6"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-[#F0EDE6]" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-28 rounded bg-[#F0EDE6]" />
            <div className="h-3 w-20 rounded bg-[#F0EDE6]" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="h-3 w-3/4 rounded bg-[#F0EDE6]" />
          <div className="h-3 w-full rounded bg-[#F0EDE6]" />
          <div className="h-3 w-2/3 rounded bg-[#F0EDE6]" />
          <div className="h-3 w-1/2 rounded bg-[#F0EDE6]" />
        </div>

        <div className="mt-7 h-10 rounded-xl bg-[#F0EDE6]" />
      </div>
    ))}
  </div>
);

const Addresses = () => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState(initialFormData);

  const [postOfficeOptions, setPostOfficeOptions] = useState([]);
  const [pinLookupStatus, setPinLookupStatus] = useState("idle");

  // Fetch saved addresses
  const getAddresses = async () => {
    try {
      const response = await api.get("/addresses");

      setAddresses(response.data.addresses || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Failed to fetch saved addresses"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getAddresses();
  }, []);

  // Reset and close the form
  const resetForm = () => {
    setFormData(initialFormData);
    setPostOfficeOptions([]);
    setPinLookupStatus("idle");
    setEditingId(null);
    setShowForm(false);
  };

  // Open the form for creating a new address
  const handleAddAddress = () => {
    if (addresses.length >= MAX_ADDRESSES) {
      toast.error("You can save a maximum of 3 addresses");
      return;
    }

    setFormData({
      ...initialFormData,
      isDefault: addresses.length === 0,
    });

    setPostOfficeOptions([]);
    setPinLookupStatus("idle");
    setEditingId(null);
    setShowForm(true);
  };

  // Handle all form inputs
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    // Clear old lookup results when the PIN changes
    if (name === "pincode") {
      setPostOfficeOptions([]);
      setPinLookupStatus("idle");
    }
  };

  // Look up district, state and post offices from a PIN code
  useEffect(() => {
    if (!showForm || !/^\d{6}$/.test(formData.pincode)) {
      return;
    }

    let active = true;

    const timeoutId = setTimeout(async () => {
      setPinLookupStatus("loading");

      try {
        const response = await fetch(
          `https://api.pincodeapi.in/api/v1/pincode/${formData.pincode}`
        );

        if (!response.ok) {
          throw new Error("PIN lookup request failed");
        }

        const result = await response.json();

        if (!active) return;

        const records = Array.isArray(result?.data?.post_offices)
          ? result.data.post_offices
          : [];

        // Normalize the API response into the fields we need
        const normalizedRecords = records
          .map((office, index) => {
            const officeName =
              office.office_name ||
              office.name ||
              office.officeName ||
              "";

            const district =
              office.district ||
              office.district_name ||
              "";

            const rawState =
              office.state ||
              office.state_name ||
              "";

            const matchingState = INDIAN_STATES.find(
              (stateName) =>
                stateName.toLowerCase() ===
                String(rawState).trim().toLowerCase()
            );

            return {
              id: `${officeName}-${index}`,
              officeName,
              district,
              state: matchingState || rawState,
            };
          })
          .filter((office) => office.officeName);

        if (normalizedRecords.length === 0) {
          setPostOfficeOptions([]);
          setPinLookupStatus("notFound");
          return;
        }

        setPostOfficeOptions(normalizedRecords);

        // Use the first matching record to populate missing fields.
        // Preserve previously entered values, especially when editing.
        const firstOffice = normalizedRecords[0];

        setFormData((previous) => ({
          ...previous,
          city: previous.city || firstOffice.officeName,
          district: previous.district || firstOffice.district,
          state: previous.state || firstOffice.state,
          country: "India",
        }));

        setPinLookupStatus("success");
      } catch (error) {
        if (!active) return;

        console.error("PIN lookup error:", error);
        setPinLookupStatus("error");
        setPostOfficeOptions([]);
      }
    }, 600);

    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [formData.pincode, showForm]);

  // When the customer selects a post office, populate its district and state
  const handlePostOfficeChange = (e) => {
    const selectedOffice = postOfficeOptions.find(
      (office) => office.officeName === e.target.value
    );

    setFormData((previous) => ({
      ...previous,
      city: e.target.value,
      district: selectedOffice?.district || previous.district,
      state: selectedOffice?.state || previous.state,
    }));
  };

  // When a district is selected, use its associated record if available
  const handleDistrictChange = (e) => {
    const selectedDistrict = e.target.value;

    const matchingOffice = postOfficeOptions.find(
      (office) => office.district === selectedDistrict
    );

    setFormData((previous) => ({
      ...previous,
      district: selectedDistrict,
      state: matchingOffice?.state || previous.state,
    }));
  };

  // Validate the form before submitting to the backend
  const validateForm = () => {
    if (!formData.fullName.trim()) {
      toast.error("Please enter your full name");
      return false;
    }

    const normalizedPhone = formData.phoneNumber.replace(/[\s-]/g, "");

    if (!/^(?:\+91)?[6-9]\d{9}$/.test(normalizedPhone)) {
      toast.error("Please enter a valid Indian mobile number");
      return false;
    }

    if (formData.address.trim().length < 10) {
      toast.error(
        "Please enter your complete house number, street and locality"
      );
      return false;
    }

    if (!formData.city.trim()) {
      toast.error("Please enter or select your city/post office");
      return false;
    }

    if (!formData.district.trim()) {
      toast.error("Please enter or select your district");
      return false;
    }

    if (!formData.state.trim()) {
      toast.error("Please select your state or Union Territory");
      return false;
    }

    if (!/^\d{6}$/.test(formData.pincode.trim())) {
      toast.error("PIN code must contain exactly 6 digits");
      return false;
    }

    return true;
  };

  // Add or update an address
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        fullName: formData.fullName.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        address: formData.address.trim(),
        city: formData.city.trim(),
        district: formData.district.trim(),
        state: formData.state.trim(),
        country: "India",
        pincode: formData.pincode.trim(),
      };

      if (editingId) {
        const response = await api.put(
          `/addresses/${editingId}`,
          payload
        );

        toast.success(
          response.data.message || "Address updated successfully"
        );
      } else {
        const response = await api.post("/addresses", payload);

        toast.success(
          response.data.message || "Address added successfully"
        );
      }

      resetForm();
      await getAddresses();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Something went wrong while saving the address"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Open the form with the selected address
  const handleEdit = (item) => {
    setFormData({
      fullName: item.fullName || "",
      phoneNumber: item.phoneNumber || "",
      label: item.label || "Home",
      address: item.address || "",
      city: item.city || "",
      district: item.district || "",
      state: item.state || "",
      country: item.country || "India",
      pincode: item.pincode || "",
      isDefault: Boolean(item.isDefault),
    });

    setPostOfficeOptions([]);
    setPinLookupStatus("idle");
    setEditingId(item._id);
    setShowForm(true);
  };

  // Delete an address
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    try {
      const response = await api.delete(`/addresses/${id}`);

      toast.success(
        response.data.message || "Address deleted successfully"
      );

      await getAddresses();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Failed to delete address"
      );
    }
  };

  // Set an address as the default
  const handleSetDefault = async (id) => {
    try {
      const response = await api.patch(`/addresses/${id}/default`);

      toast.success(
        response.data.message || "Default address updated"
      );

      await getAddresses();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Failed to update default address"
      );
    }
  };

  const getLabelIcon = (label) => {
    if (label === "Office") return LuBuilding2;
    if (label === "Other") return LuMapPin;
    return IoHomeOutline;
  };

  const remainingAddresses = Math.max(
    0,
    MAX_ADDRESSES - addresses.length
  );

  const districtOptions = [
    ...new Set(
      postOfficeOptions
        .map((office) => office.district)
        .filter(Boolean)
    ),
  ];

  const selectedCityIsMissing =
    formData.city &&
    !postOfficeOptions.some(
      (office) => office.officeName === formData.city
    );

  const selectedDistrictIsMissing =
    formData.district &&
    !districtOptions.includes(formData.district);

  return (
    <div className="min-h-screen bg-[#FAF9F6] px-4 py-8 text-[#292724] sm:px-6 sm:py-12 lg:px-10">
      <div className="mx-auto max-w-7xl">
        {/* Page header */}
        <div className="mb-8 flex flex-col gap-5 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#5F7355]">
              <LuMapPinned size={15} />
              Your account
            </div>

            <h1 className="font-display text-3xl font-medium tracking-tight sm:text-4xl lg:text-5xl">
              Saved addresses
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-[#777268] sm:text-base">
              Keep your favourite delivery locations ready for
              your next handmade find.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddAddress}
            disabled={
              loading || addresses.length >= MAX_ADDRESSES
            }
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#5F7355] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#46583E] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <LuPlus size={18} />
            Add address
          </button>
        </div>

        {/* Address limit */}
        <div className="mb-8 flex flex-col gap-3 rounded-md border border-[#E5E0D8] bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#E8EFE4] text-[#5F7355]">
              <LuMapPin size={20} />
            </div>

            <div>
              <p className="text-sm font-semibold">
                Your delivery locations
              </p>
              <p className="mt-1 text-xs text-[#777268]">
                You can save up to {MAX_ADDRESSES} addresses.
              </p>
            </div>
          </div>

          <div className="sm:min-w-36">
            <div className="mb-2 flex justify-between text-xs text-[#777268]">
              <span>{addresses.length} saved</span>
              <span>{MAX_ADDRESSES} maximum</span>
            </div>

            <div className="flex gap-1.5">
              {[1, 2, 3].map((number) => (
                <div
                  key={number}
                  className={`h-1.5 flex-1 rounded-full ${
                    addresses.length >= number
                      ? "bg-[#5F7355]"
                      : "bg-[#E8DED0]"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Loading skeleton */}
        {loading && <AddressSkeleton />}

        {/* Empty state */}
        {!loading && addresses.length === 0 && (
          <div className="rounded-3xl border border-dashed border-[#CBBBA7] bg-white px-6 py-16 text-center sm:py-20">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-md bg-[#E8EFE4] text-[#5F7355]">
              <LuMapPin size={28} />
            </div>

            <h2 className="font-display text-2xl font-medium sm:text-3xl">
              Your little corner, delivered
            </h2>

            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#777268]">
              Add your first address to make checkout easier
              and get your handmade treasures delivered to you.
            </p>

            <button
              type="button"
              onClick={handleAddAddress}
              className="mt-7 inline-flex items-center gap-2 rounded-md bg-[#5F7355] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#46583E]"
            >
              <LuPlus size={17} />
              Add your first address
            </button>
          </div>
        )}

        {/* Saved address cards */}
        {!loading && addresses.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {addresses.map((item) => {
              const LabelIcon = getLabelIcon(item.label);

              return (
                <article
                  key={item._id}
                  className={`flex flex-col rounded-md border bg-white p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-6 ${
                    item.isDefault
                      ? "border-[#8A9A7E] shadow-sm"
                      : "border-[#E5E0D8] shadow-sm"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#E8EFE4] text-[#5F7355]">
                        <LabelIcon size={20} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-[0.13em] text-[#777268]">
                          {item.label || "Home"}
                        </p>

                        <h2 className="mt-1 break-words font-semibold text-[#292724]">
                          {item.fullName}
                        </h2>
                      </div>
                    </div>

                    {item.isDefault && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#E8EFE4] px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#4F6446] sm:text-xs">
                        <LuCheck size={12} />
                        Default
                      </span>
                    )}
                  </div>

                  <div className="mt-6 flex-1 space-y-2.5 text-sm leading-6 text-[#777268]">
                    <p className="font-medium text-[#292724]">
                      {item.phoneNumber}
                    </p>

                    <p className="break-words">{item.address}</p>

                    <p>
                      {[item.city, item.district]
                        .filter(Boolean)
                        .filter(
                          (value, index, array) =>
                            array.findIndex(
                              (entry) =>
                                entry.toLowerCase() ===
                                value.toLowerCase()
                            ) === index
                        )
                        .join(", ")}
                    </p>

                    <p>
                      {[item.state, item.pincode]
                        .filter(Boolean)
                        .join(" - ")}
                    </p>

                    <p>{item.country || "India"}</p>
                  </div>

                  <div className="mt-6 border-t border-[#F0EDE6] pt-4">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                      <button
                        type="button"
                        onClick={() => handleEdit(item)}
                        className="inline-flex items-center btn-secondary gap-1.5 text-sm font-medium text-[#5F7355] transition hover:text-[#37452F]"
                      >
                        <LuPencil size={15} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item._id)}
                        className="inline-flex items-center btn-secondary gap-1.5 text-sm font-medium text-[#B4564C] transition hover:text-red-700"
                      >
                        <LuTrash2 size={15} />
                        Delete
                      </button>

                      {!item.isDefault && (
                        <button
                          type="button"
                          onClick={() =>
                            handleSetDefault(item._id)
                          }
                          className="ml-auto text-right text-xs font-semibold text-[#777268] underline decoration-[#CBBBA7] underline-offset-4 transition hover:text-[#5F7355]"
                        >
                          Set default
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Add another address card */}
            {remainingAddresses > 0 && (
              <button
                type="button"
                onClick={handleAddAddress}
                className="flex min-h-56 flex-col items-center justify-center rounded-md border border-dashed border-[#CBBBA7] bg-white/60 p-6 text-center transition hover:border-[#5F7355] hover:bg-[#E8EFE4]/40"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E8EFE4] text-[#5F7355]">
                  <LuPlus size={22} />
                </div>

                <p className="mt-4 font-semibold">
                  Add another address
                </p>

                <p className="mt-1 text-xs text-[#777268]">
                  {remainingAddresses}{" "}
                  {remainingAddresses === 1
                    ? "spot remaining"
                    : "spots remaining"}
                </p>

                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#5F7355]">
                  Add address
                  <LuArrowRight size={15} />
                </span>
              </button>
            )}
          </div>
        )}

        {/* Footer note */}
        {!loading && addresses.length > 0 && (
          <div className="mt-8 flex items-start gap-3 rounded-md bg-[#E8EFE4]/60 p-4 sm:items-center">
            <LuShieldCheck
              size={20}
              className="mt-0.5 shrink-0 text-[#5F7355] sm:mt-0"
            />
            <p className="text-xs leading-5 text-[#64695D] sm:text-sm">
              Your saved addresses are linked to your account.
              Choose a default address to make future checkouts
              quicker.
            </p>
          </div>
        )}
      </div>

      {/* Add/Edit address modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#201E1B]/50 backdrop-blur-sm sm:items-center sm:p-5"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              resetForm();
            }
          }}
        >
          <div className="max-h-[94dvh] w-full max-w-2xl overflow-y-auto  bg-[#FAF9F6] shadow-2xl rounded-md">
            {/* Modal header */}
            <div className="sticky top-0 z-10 border-b border-[#E5E0D8] bg-[#FAF9F6]/95 px-5 py-5 backdrop-blur-md sm:px-8 sm:py-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#5F7355]">
                    Soft Knot Crochet
                  </p>

                  <h2 className="font-display text-2xl font-medium sm:text-3xl">
                    {editingId
                      ? "Edit your address"
                      : "Where should we send it?"}
                  </h2>

                  <p className="mt-2 text-xs leading-5 text-[#777268] sm:text-sm">
                    Add your delivery details so your favourites
                    reach you safely.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={resetForm}
                  disabled={submitting}
                  aria-label="Close address form"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E5E0D8] bg-white text-[#777268] transition hover:bg-[#E8DED0] disabled:opacity-50"
                >
                  <LuX size={19} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-7 px-5 py-6 sm:px-8 sm:py-8"
            >
              {/* Address label */}
              <section>
                <h3 className={sectionHeadingClass}>
                  <LuMapPin size={17} className="text-[#5F7355]" />
                  Address type
                </h3>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: "Home", icon: IoHomeOutline },
                    { value: "Office", icon: LuBuilding2 },
                    { value: "Other", icon: LuMapPin },
                  ].map(({ value, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        setFormData((previous) => ({
                          ...previous,
                          label: value,
                        }))
                      }
                      className={`flex items-center justify-center gap-2 rounded-md border px-2 py-3 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                        formData.label === value
                          ? "border-[#5F7355] bg-[#E8EFE4] text-[#46583E] ring-1 ring-[#5F7355]"
                          : "border-[#E5E0D8] bg-white text-[#777268] hover:border-[#CBBBA7]"
                      }`}
                    >
                      <Icon size={17} />
                      {value}
                    </button>
                  ))}
                </div>
              </section>

              {/* Contact details */}
              <section>
                <h3 className={sectionHeadingClass}>
                  <LuBuilding2
                    size={17}
                    className="text-[#5F7355]"
                  />
                  Contact details
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className={labelClass} htmlFor="fullName">
                      Full name <span className="text-red-500">*</span>
                    </label>

                    <input
                      id="fullName"
                      name="fullName"
                      autoComplete="name"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="Enter the recipient's full name"
                      className={inputClass}
                      maxLength={100}
                      required
                    />
                  </div>

                  <div>
                    <label
                      className={labelClass}
                      htmlFor="phoneNumber"
                    >
                      Mobile number <span className="text-red-500">*</span>
                    </label>

                    <div className="flex overflow-hidden rounded-md border border-[#E5E0D8] bg-white transition focus-within:border-[#5F7355] focus-within:ring-4 focus-within:ring-[#5F7355]/10">
                      <span className="flex items-center border-r border-[#E5E0D8] px-3 text-sm font-medium text-[#777268] sm:px-4">
                        +91
                      </span>

                      <input
                        id="phoneNumber"
                        name="phoneNumber"
                        type="tel"
                        autoComplete="tel-national"
                        inputMode="numeric"
                        value={formData.phoneNumber}
                        onChange={handleChange}
                        placeholder="10-digit mobile number"
                        className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm outline-none placeholder:text-[#A29B90]"
                        maxLength={15}
                        required
                      />
                    </div>

                    <p className="mt-2 text-xs text-[#8A8378]">
                      Enter a 10-digit Indian mobile number, with
                      or without the +91 prefix.
                    </p>
                  </div>
                </div>
              </section>

              {/* Street address */}
              <section>
                <h3 className={sectionHeadingClass}>
                  <LuMapPin size={17} className="text-[#5F7355]" />
                  Delivery address
                </h3>

                <div>
                  <label
                    className={labelClass}
                    htmlFor="address"
                  >
                    House, street and locality{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <textarea
                    id="address"
                    name="address"
                    autoComplete="street-address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Flat/house number, building, street, area or landmark"
                    className={`${inputClass} resize-y`}
                    rows={3}
                    minLength={10}
                    maxLength={500}
                    required
                  />

                  <p className="mt-2 text-xs text-[#8A8378]">
                    Include your house number, street and
                    locality so the delivery partner can find you.
                  </p>
                </div>
              </section>

              {/* Country and PIN lookup */}
              <section>
                <h3 className={sectionHeadingClass}>
                  <LuMapPinned
                    size={17}
                    className="text-[#5F7355]"
                  />
                  Location details
                </h3>

                <div className="space-y-4">
                  <div>
                    <label
                      className={labelClass}
                      htmlFor="country"
                    >
                      Country
                    </label>

                    <input
                      id="country"
                      name="country"
                      value="India"
                      readOnly
                      className={`${inputClass} cursor-not-allowed bg-[#F0EDE6]`}
                    />
                  </div>

                  <div>
                    <label
                      className={labelClass}
                      htmlFor="pincode"
                    >
                      PIN code <span className="text-red-500">*</span>
                    </label>

                    <div className="relative">
                      <input
                        id="pincode"
                        name="pincode"
                        type="text"
                        inputMode="numeric"
                        autoComplete="postal-code"
                        value={formData.pincode}
                        onChange={(e) => {
                          const value = e.target.value
                            .replace(/\D/g, "")
                            .slice(0, 6);

                          handleChange({
                            target: {
                              name: "pincode",
                              value,
                              type: "text",
                            },
                          });
                        }}
                        placeholder="Enter 6-digit PIN code"
                        className={`${inputClass} pr-12`}
                        pattern="[0-9]{6}"
                        maxLength={6}
                        required
                      />

                      {pinLookupStatus === "loading" && (
                        <LuLoaderCircle
                          size={19}
                          className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-[#5F7355]"
                        />
                      )}

                      {pinLookupStatus === "success" && (
                        <LuCheck
                          size={19}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5F7355]"
                        />
                      )}
                    </div>

                    {pinLookupStatus === "loading" && (
                      <p className="mt-2 text-xs text-[#777268]">
                        Looking up your PIN code...
                      </p>
                    )}

                    {pinLookupStatus === "success" && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-[#526A49]">
                        <LuCheck size={14} />
                        PIN code found. Check the suggested location below.
                      </p>
                    )}

                    {pinLookupStatus === "notFound" && (
                      <p className="mt-2 text-xs leading-5 text-amber-700">
                        No post offices were found for this PIN code.
                        You can enter the location details manually.
                      </p>
                    )}

                    {pinLookupStatus === "error" && (
                      <p className="mt-2 text-xs leading-5 text-amber-700">
                        The lookup service is temporarily unavailable.
                        You can still enter your location manually.
                      </p>
                    )}
                  </div>

                  {/* City / post office */}
                  <div>
                    <label
                      className={labelClass}
                      htmlFor="city"
                    >
                      City / post office{" "}
                      <span className="text-red-500">*</span>
                    </label>

                    {postOfficeOptions.length > 0 ? (
                      <select
                        id="city"
                        name="city"
                        value={formData.city}
                        onChange={handlePostOfficeChange}
                        className={inputClass}
                        required
                      >
                        <option value="">
                          Select your post office
                        </option>

                        {selectedCityIsMissing && (
                          <option value={formData.city}>
                            {formData.city} (existing value)
                          </option>
                        )}

                        {postOfficeOptions.map((office) => (
                          <option
                            key={office.id}
                            value={office.officeName}
                          >
                            {office.officeName}
                            {office.district
                              ? ` — ${office.district}`
                              : ""}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="city"
                        name="city"
                        value={formData.city}
                        onChange={handleChange}
                        placeholder="Enter your city or post office"
                        className={inputClass}
                        maxLength={100}
                        required
                      />
                    )}

                    <p className="mt-2 text-xs leading-5 text-[#8A8378]">
                      Select the post office matching your locality,
                      or enter the city/post office name manually.
                    </p>
                  </div>

                  {/* District */}
                  <div>
                    <label
                      className={labelClass}
                      htmlFor="district"
                    >
                      District <span className="text-red-500">*</span>
                    </label>

                    {districtOptions.length > 0 ? (
                      <select
                        id="district"
                        name="district"
                        value={formData.district}
                        onChange={handleDistrictChange}
                        className={inputClass}
                        required
                      >
                        <option value="">
                          Select your district
                        </option>

                        {selectedDistrictIsMissing && (
                          <option value={formData.district}>
                            {formData.district}
                          </option>
                        )}

                        {districtOptions.map((district) => (
                          <option key={district} value={district}>
                            {district}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="district"
                        name="district"
                        value={formData.district}
                        onChange={handleChange}
                        placeholder="Enter your district"
                        className={inputClass}
                        maxLength={100}
                        required
                      />
                    )}
                  </div>

                  {/* State */}
                  <div>
                    <label
                      className={labelClass}
                      htmlFor="state"
                    >
                      State{" "}
                      <span className="text-red-500">*</span>
                    </label>

                    <select
                      id="state"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      className={inputClass}
                      required
                    >
                      <option value="">
                        Select state
                      </option>

                      {formData.state &&
                        !INDIAN_STATES.includes(formData.state) && (
                          <option value={formData.state}>
                            {formData.state}
                          </option>
                        )}

                      {INDIAN_STATES.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              {/* Default address */}
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#E5E0D8] bg-white p-4 transition hover:border-[#CBBBA7]">
                <input
                  type="checkbox"
                  name="isDefault"
                  checked={formData.isDefault}
                  onChange={handleChange}
                  className="mt-0.5 h-4 w-4 accent-[#5F7355]"
                />

                <span>
                  <span className="block text-sm font-semibold">
                    Make this my default address
                  </span>

                  <span className="mt-1 block text-xs leading-5 text-[#777268]">
                    Use this address as your preferred delivery
                    location.
                  </span>
                </span>
              </label>

              {/* Modal buttons */}
              <div className="flex flex-col-reverse gap-3 border-t border-[#E5E0D8] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={submitting}
                  className="w-full rounded-md border border-[#D9D2C7] bg-white px-6 py-3.5 text-sm font-semibold text-[#5E594F] transition hover:bg-[#F0EDE6] disabled:opacity-50 sm:w-auto"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#5F7355] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#46583E] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {submitting ? (
                    <>
                      <LuLoaderCircle
                        size={17}
                        className="animate-spin"
                      />
                      Saving...
                    </>
                  ) : (
                    <>
                      <LuCheck size={17} />
                      {editingId
                        ? "Save changes"
                        : "Save address"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Addresses;