
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Search,
  Plus,
  X,
  Upload,
  ImagePlus,
  Image as ImageIcon,
  Pencil,
  Eye,
  EyeOff,
  RefreshCw,
  CalendarDays,
  FolderOpen,
  AlertCircle,
  Loader2,
  Check,
} from "lucide-react";

import api from "../../services/api";
import toast from "react-hot-toast";
import AdminPagination from "./AdminPagination";
import useAdminPagination from "./useAdminPagination";

const categoriesPerPage = 6;

/* ================= IMAGE UPLOAD ================= */

const ImageUploadField = ({
  file,
  currentImage,
  onChange,
  disabled = false,
}) => {
  const [preview, setPreview] = useState(currentImage || "");
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview(currentImage || "");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file, currentImage]);

  const handleFile = (selectedFile) => {
    if (!selectedFile || disabled) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      toast.error("Please choose a JPG, PNG, or WebP image.");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5 MB.");
      return;
    }

    onChange(selectedFile);
  };

  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-[#45443E]">
        Category image
      </label>

      <label
        htmlFor="category-image-upload"
        onDragOver={(event) => {
          if (disabled) return;

          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);

          if (!disabled) {
            handleFile(event.dataTransfer.files?.[0]);
          }
        }}
        className={`relative flex min-h-[190px] flex-col items-center justify-center overflow-hidden rounded-md border-2 border-dashed p-4 text-center transition ${
          disabled
            ? "cursor-not-allowed opacity-60"
            : "cursor-pointer"
        } ${
          dragging
            ? "border-[#5F7355] bg-[#E8EFE4]"
            : "border-[#DCD8CF] bg-[#FCFBF9] hover:border-[#829477] hover:bg-[#F7F8F4]"
        }`}
      >
        {preview ? (
          <div className="flex w-full flex-col items-center">
            <img
              src={preview}
              alt="Category preview"
              className="h-36 w-full rounded-md object-contain"
            />

            <div className="mt-3 flex items-center gap-2 text-sm font-medium text-[#5F7355]">
              <ImagePlus size={16} />
              {file
                ? "Image selected — click to replace"
                : "Click to replace image"}
            </div>

            <p className="mt-1 text-xs text-[#8D8981]">
              JPG, PNG, or WebP · Maximum 5 MB
            </p>
          </div>
        ) : (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E8EFE4] text-[#5F7355]">
              <Upload size={22} />
            </div>

            <p className="mt-4 text-sm font-semibold text-[#292724]">
              Drop your image here
            </p>

            <p className="mt-1 text-sm text-[#817D75]">
              or{" "}
              <span className="font-medium text-[#5F7355]">
                browse files
              </span>
            </p>

            <p className="mt-3 text-xs text-[#969087]">
              JPG, PNG, or WebP · Maximum 5 MB
            </p>
          </>
        )}

        <input
          id="category-image-upload"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={disabled}
          className="sr-only"
          onChange={(event) => {
            handleFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </label>

      {file && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(null)}
          className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#817D75] transition hover:text-rose-600 disabled:opacity-50"
        >
          <X size={14} />
          Remove selected image
        </button>
      )}
    </div>
  );
};

/* ================= ADD / EDIT MODAL ================= */

const CategoryModal = ({
  editingCategory,
  formData,
  setFormData,
  onClose,
  onSave,
  saving,
}) => {
  const isEditing = Boolean(editingCategory);

  const handleOverlayClick = (event) => {
    if (
      event.target === event.currentTarget &&
      !saving
    ) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#292724]/45 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={handleOverlayClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-modal-title"
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-md border border-[#EAE6DE] bg-white shadow-2xl shadow-[#292724]/15"
      >
        {/* Modal header */}
        <div className="flex items-start justify-between border-b border-[#F0EDE7] px-5 py-5 sm:px-7">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#718365]">
              CATEGORY MANAGEMENT
            </p>

            <h2
              id="category-modal-title"
              className="mt-2 font-display text-2xl text-[#292724]"
            >
              {isEditing
                ? "Edit category"
                : "Create category"}
            </h2>

            <p className="mt-1 text-sm text-[#817D75]">
              {isEditing
                ? "Update your category details and image."
                : "Add a new category to your store."}
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#817D75] transition hover:bg-[#F3F1EC] hover:text-[#292724] disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        {/* Modal content */}
        <div className="space-y-5 overflow-y-auto px-5 py-6 sm:px-7">
          <div>
            <label
              htmlFor="category-name"
              className="mb-2 block text-sm font-medium text-[#45443E]"
            >
              Category name{" "}
              <span className="text-rose-500">*</span>
            </label>

            <input
              id="category-name"
              type="text"
              maxLength={80}
              autoComplete="off"
              disabled={saving}
              value={formData.name}
              onChange={(event) =>
                setFormData((previous) => ({
                  ...previous,
                  name: event.target.value,
                }))
              }
              placeholder="e.g. Crochet flowers"
              className="w-full rounded-md border border-[#E5E0D8] bg-white px-4 py-3 text-sm text-[#292724] outline-none transition placeholder:text-[#ABA69D] focus:border-[#829477] focus:ring-4 focus:ring-[#5F7355]/10 disabled:bg-[#F7F6F2]"
            />

            <p className="mt-1.5 text-right text-xs text-[#A09A90]">
              {formData.name.length}/80
            </p>
          </div>

          <div>
            <label
              htmlFor="category-description"
              className="mb-2 block text-sm font-medium text-[#45443E]"
            >
              Description
            </label>

            <textarea
              id="category-description"
              rows={3}
              maxLength={500}
              disabled={saving}
              value={formData.description}
              onChange={(event) =>
                setFormData((previous) => ({
                  ...previous,
                  description: event.target.value,
                }))
              }
              placeholder="Tell customers about this collection..."
              className="w-full resize-y rounded-md border border-[#E5E0D8] bg-white px-4 py-3 text-sm text-[#292724] outline-none transition placeholder:text-[#ABA69D] focus:border-[#829477] focus:ring-4 focus:ring-[#5F7355]/10 disabled:bg-[#F7F6F2]"
            />
          </div>

          <ImageUploadField
            file={formData.image}
            currentImage={editingCategory?.image}
            disabled={saving}
            onChange={(image) =>
              setFormData((previous) => ({
                ...previous,
                image,
              }))
            }
          />

          {!isEditing && (
            <p className="flex items-start gap-2 rounded-xl bg-[#F5F4EF] p-3 text-xs leading-5 text-[#79766F]">
              <ImageIcon
                size={16}
                className="mt-0.5 shrink-0 text-[#718365]"
              />

              Choose a clear image that represents your
              collection. An image is required to create a
              category.
            </p>
          )}
        </div>

        {/* Modal footer */}
        <div className="flex flex-col-reverse gap-3 border-t border-[#F0EDE7] bg-[#FCFBF9] px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-md border border-[#E5E0D8] bg-white px-5 py-3 text-sm font-medium text-[#68645D] transition hover:bg-[#F5F4EF] disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#5F7355] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4C6043] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check size={16} />
                {isEditing
                  ? "Save changes"
                  : "Create category"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= CATEGORIES PAGE ================= */

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [editingCategory, setEditingCategory] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    image: null,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const categoriesRequest = useRef(null);
  const listHeading = useRef(null);

  /* Fetch categories */

  const fetchCategories = useCallback(async (silent = false) => {
    categoriesRequest.current?.abort();
    const request = new AbortController();
    categoriesRequest.current = request;
    if (!silent) setLoading(true);

    setLoadError(false);

    try {
      const { data } = await api.get("/auth/admin/category", {
        signal: request.signal,
        timeout: 10000,
      });

      if (!Array.isArray(data?.category)) throw new Error("Invalid admin category list");
      if (!request.signal.aborted) setCategories(data.category);
    } catch (error) {
      if (request.signal.aborted) return;
      setLoadError(true);

      toast.error(
        error?.response?.data?.message ||
          "Unable to load categories."
      );
    } finally {
      if (!request.signal.aborted) {
        categoriesRequest.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchCategories();
    return () => categoriesRequest.current?.abort();
  }, [fetchCategories]);

  /* Search and status filters */

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    return categories.filter((category) => {
      const matchesSearch =
        !query ||
        category.name?.toLowerCase().includes(query) ||
        category.description?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && category.isActive) ||
        (statusFilter === "inactive" && !category.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [categories, search, statusFilter]);

  const { page, totalPages, setPage, pageRecords, summary } = useAdminPagination(
    filteredCategories, categoriesPerPage, categories.length, ["category", "categories"]
  );

  const activeCount = categories.filter(
    (category) => category.isActive
  ).length;

  const inactiveCount = categories.length - activeCount;

  /* Reset and modal actions */

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      image: null,
    });

    setEditingCategory(null);
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);

    setFormData({
      name: category.name || "",
      description: category.description || "",
      image: null,
    });

    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    resetForm();
  };

  /* Create / update category */

  const saveCategory = async () => {
    if (!formData.name.trim()) {
      toast.error("Please enter a category name.");
      return;
    }

    if (!editingCategory && !formData.image) {
      toast.error("Please upload a category image.");
      return;
    }

    const categoryData = new FormData();

    categoryData.append("name", formData.name.trim());
    categoryData.append(
      "description",
      formData.description.trim()
    );

    if (formData.image) {
      categoryData.append("image", formData.image);
    }

    setSaving(true);

    try {
      let response;

      if (editingCategory) {
        response = await api.patch(
          `/auth/admin/category/${editingCategory._id}`,
          categoryData
        );
      } else {
        response = await api.post(
          "/auth/admin/create-category",
          categoryData
        );
      }

      toast.success(
        response.data.message ||
          (editingCategory
            ? "Category updated successfully."
            : "Category created successfully.")
      );

      setShowModal(false);
      resetForm();

      if (!editingCategory) setPage(1);
      await fetchCategories(true);
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Unable to save category."
      );
    } finally {
      setSaving(false);
    }
  };

  /* Activate / deactivate */

  const toggleCategoryStatus = async (category) => {
    const nextStatus = !category.isActive;

    setStatusUpdatingId(category._id);

    try {
      const response = await api.patch(
        `/auth/admin/category/${category._id}/status`,
        {
          isActive: nextStatus,
        }
      );

      toast.success(
        response.data.message ||
          (nextStatus
            ? "Category activated."
            : "Category deactivated.")
      );

      await fetchCategories(true);
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Unable to update category status."
      );
    } finally {
      setStatusUpdatingId(null);
    }
  };

  /* Refresh */

  const refreshCategories = async () => {
    setRefreshing(true);

    try {
      await fetchCategories(true);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="min-h-screen min-w-0 bg-[#FAF9F6] px-3 py-5 sm:px-5 sm:py-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-7">

        {/* Header */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#718365]" />

              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#718365]">
                STORE MANAGEMENT
              </p>
            </div>

            <h1 className="font-display text-3xl font-medium tracking-tight text-[#292724] sm:text-4xl">
              Categories
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#817D75]">
              Organize your handmade collections and manage
              how they appear in your store.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={refreshCategories}
              disabled={refreshing || loading}
              aria-label="Refresh categories"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#E5E0D8] bg-white px-4 text-sm font-medium text-[#68645D] transition hover:border-[#829477] hover:text-[#5F7355] disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#5F7355] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4C6043]"
            >
              <Plus size={17} />
              Add category
            </button>
          </div>
        </header>

        {/* Failed refresh notice */}
        {loadError && categories.length > 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>
              Could not refresh your categories. Showing the
              previously loaded data.
            </p>
          </div>
        )}

        {/* Summary cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-md border border-[#EAE6DE] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-[#817D75]">
                Total categories
              </p>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EFE4] text-[#5F7355]">
                <FolderOpen size={20} />
              </div>
            </div>

            <p className="mt-3 text-3xl font-semibold tracking-tight text-[#292724]">
              {loading ? "—" : categories.length}
            </p>

            <p className="mt-2 text-xs text-[#969087]">
              All your product collections
            </p>
          </div>

          <div className="rounded-md border border-[#EAE6DE] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-[#817D75]">
                Active categories
              </p>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Eye size={19} />
              </div>
            </div>

            <p className="mt-3 text-3xl font-semibold tracking-tight text-[#292724]">
              {loading ? "—" : activeCount}
            </p>

            <p className="mt-2 text-xs text-[#969087]">
              Available in your catalogue
            </p>
          </div>

          <div className="rounded-md border border-[#EAE6DE] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-[#817D75]">
                Inactive categories
              </p>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-100 text-stone-600">
                <EyeOff size={19} />
              </div>
            </div>

            <p className="mt-3 text-3xl font-semibold tracking-tight text-[#292724]">
              {loading ? "—" : inactiveCount}
            </p>

            <p className="mt-2 text-xs text-[#969087]">
              Hidden from active shopping
            </p>
          </div>
        </section>

        {/* Search and filter */}
        <section className="flex flex-col justify-between gap-4 rounded-md border border-[#EAE6DE] bg-white p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#969087]"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search categories..."
              aria-label="Search categories"
              className="h-11 w-full rounded-md border border-[#EAE6DE] bg-[#FCFBF9] pl-10 pr-4 text-sm text-[#292724] outline-none transition placeholder:text-[#A39D94] focus:border-[#829477] focus:ring-4 focus:ring-[#5F7355]/10"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { label: "All categories", value: "all" },
              { label: "Active", value: "active" },
              { label: "Inactive", value: "inactive" },
            ].map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => {
                  if (statusFilter === filter.value) return;
                  setStatusFilter(filter.value);
                  setPage(1);
                }}
                className={`rounded-md px-4 py-2.5 text-sm font-medium transition ${
                  statusFilter === filter.value
                    ? "bg-[#E8EFE4] text-[#40533A]"
                    : "border border-[#EAE6DE] bg-white text-[#79766F] hover:bg-[#FCFBF9]"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </section>

        {/* Category collection */}
        <section>
          <div className="mb-4">
            <h2 ref={listHeading} tabIndex={-1} className="text-lg font-semibold text-[#292724]">
              Your collections
            </h2>

            <p role="status" className="mt-1 text-sm text-[#817D75]">
              {loading
                ? "Loading your categories..."
                : loadError && categories.length === 0 ? "Category count unavailable." : summary}
            </p>
          </div>

          {/* Initial loading state */}
          {loading && (
            <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3 sm:gap-5">
              {Array.from({ length: categoriesPerPage }).map((_, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-2xl border border-[#EAE6DE] bg-white"
                >
                  <div className="aspect-[4/3] animate-pulse bg-[#F0EDE7]" />

                  <div className="space-y-4 p-5">
                    <div className="h-5 w-2/3 animate-pulse rounded bg-[#F0EDE7]" />
                    <div className="h-4 w-full animate-pulse rounded bg-[#F0EDE7]" />
                    <div className="h-4 w-1/2 animate-pulse rounded bg-[#F0EDE7]" />

                    <div className="flex gap-3">
                      <div className="h-10 flex-1 animate-pulse rounded-xl bg-[#F0EDE7]" />
                      <div className="h-10 flex-1 animate-pulse rounded-xl bg-[#F0EDE7]" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Initial error */}
          {!loading && loadError && categories.length === 0 && (
            <div className="rounded-md border border-rose-200 bg-white px-6 py-12 text-center">
              <AlertCircle
                size={28}
                className="mx-auto text-rose-500"
              />

              <h3 className="mt-3 font-semibold text-[#292724]">
                Couldn't load categories
              </h3>

              <p className="mt-1 text-sm text-[#817D75]">
                Check your connection and try again.
              </p>

              <button
                type="button"
                onClick={() => fetchCategories()}
                className="mt-5 rounded-xl bg-[#5F7355] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4C6043]"
              >
                Try again
              </button>
            </div>
          )}

          {/* Responsive category grid */}
          {!loading && pageRecords.length > 0 && (
            <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3 sm:gap-5">
              {pageRecords.map((category) => (
                <article
                  key={category._id}
                  className="group min-w-0 overflow-hidden rounded-md border border-[#EAE6DE] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#D5DDCE] hover:shadow-xl hover:shadow-[#292724]/[0.05]"
                >
                  {/* Image */}
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#F1EFE9]">
                    {category.image ? (
                      <img
                        src={category.image}
                        alt={category.name}
                        loading="lazy"
                        className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] ${
                          !category.isActive
                            ? "grayscale-[35%]"
                            : ""
                        }`}
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#9A958B]">
                        <ImageIcon size={34} strokeWidth={1.3} />
                        <span className="text-xs">
                          No image available
                        </span>
                      </div>
                    )}

                    <div className="absolute left-4 top-4">
                      <span
                        className={`inline-flex items-center gap-2 rounded-md border border-white/70 bg-white/95 px-3 py-1.5 text-xs font-semibold shadow-sm ${
                          category.isActive
                            ? "text-[#4E6845]"
                            : "text-[#79766F]"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-md ${
                            category.isActive
                              ? "bg-emerald-500"
                              : "bg-stone-400"
                          }`}
                        />

                        {category.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>

                  {/* Category details */}
                  <div className="p-4 sm:p-5">
                    <h3 className="break-words text-lg font-semibold tracking-tight text-[#292724]">
                      {category.name}
                    </h3>

                    <p className="mt-2 min-h-[40px] break-words text-sm leading-5 text-[#817D75]">
                      {category.description?.trim() ||
                        "No description added yet."}
                    </p>

                    <div className="mt-5 flex items-center gap-2 border-t border-[#F0EDE7] pt-4 text-xs text-[#8D8981]">
                      <CalendarDays size={15} />

                      <span>
                        Created{" "}
                        {category.createdAt
                          ? new Date(
                              category.createdAt
                            ).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </span>
                    </div>

                    {/* Card actions */}
                    <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => openEditModal(category)}
                        className="inline-flex min-w-0 items-center justify-center gap-2 rounded-md border border-[#E5E0D8] bg-white px-2 py-3 text-sm font-semibold text-[#45443E] transition hover:border-[#829477] hover:bg-[#F7F8F4] hover:text-[#4C6043] sm:px-3"
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          toggleCategoryStatus(category)
                        }
                        disabled={statusUpdatingId === category._id}
                        className={`inline-flex min-w-0 items-center justify-center gap-2 rounded-md px-2 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 sm:px-3 ${
                          category.isActive
                            ? "bg-[#F8EFEB] text-[#9C5C4C] hover:bg-[#F2E1DB]"
                            : "bg-[#E8EFE4] text-[#4C6043] hover:bg-[#DCE7D6]"
                        }`}
                      >
                        {statusUpdatingId === category._id ? (
                          <Loader2
                            size={15}
                            className="animate-spin"
                          />
                        ) : category.isActive ? (
                          <EyeOff size={15} />
                        ) : (
                          <Eye size={15} />
                        )}

                        <span>
                          {statusUpdatingId === category._id
                            ? "Updating..."
                            : category.isActive
                              ? "Deactivate"
                              : "Activate"}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {!loading && pageRecords.length > 0 && (
            <AdminPagination
              label="Categories"
              page={page}
              totalPages={totalPages}
              summary={summary}
              onPageChange={setPage}
              listHeading={listHeading}
            />
          )}

          {/* Empty state */}
          {!loading &&
            (!loadError || categories.length > 0) &&
            pageRecords.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[#DCD8CF] bg-white px-5 py-14 text-center sm:px-6 sm:py-16">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8EFE4] text-[#5F7355]">
                  {search || statusFilter !== "all" ? (
                    <Search size={25} />
                  ) : (
                    <FolderOpen size={25} />
                  )}
                </div>

                <h3 className="mt-4 font-semibold text-[#292724]">
                  {search || statusFilter !== "all"
                    ? "No matching categories"
                    : "Your collections start here"}
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#817D75]">
                  {search || statusFilter !== "all"
                    ? "Try another search or change the status filter."
                    : "Create your first category to organize your handmade products."}
                </p>

                {search || statusFilter !== "all" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("all");
                      setPage(1);
                    }}
                    className="mt-5 rounded-xl border border-[#E5E0D8] px-4 py-2.5 text-sm font-medium text-[#5F7355] transition hover:bg-[#F7F8F4]"
                  >
                    Clear filters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#5F7355] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#4C6043]"
                  >
                    <Plus size={16} />
                    Add your first category
                  </button>
                )}
              </div>
            )}
        </section>

        <footer className="pb-2 text-center text-xs text-[#A09A90]">
          Made with care for Soft Knot Crochet
        </footer>
      </div>

      {/* Shared add/edit modal */}
      {showModal && (
        <CategoryModal
          editingCategory={editingCategory}
          formData={formData}
          setFormData={setFormData}
          onClose={closeModal}
          onSave={saveCategory}
          saving={saving}
        />
      )}
    </div>
  );
};

export default Categories;
