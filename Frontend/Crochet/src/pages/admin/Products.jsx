
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Package,
  Star,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Check,
  Tags,
  AlertCircle,
} from "lucide-react";

import api from "../../services/api";
import toast from "react-hot-toast";
import AdminPagination from "./AdminPagination";
import fetchAdminProducts from "./fetchAdminProducts";
import useAdminPagination from "./useAdminPagination";

/* ================= CONSTANTS & HELPERS ================= */

const productsPerPage = 8;

const initialProductForm = {
  name: "",
  description: "",
  price: "",
  estimatedDeliveryDays: "",
  category: "",
  images: [],
};

const formatCurrency = (value = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const validateImageFile = (file) => {
  if (!file) return "Please select an image.";

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  if (!allowedTypes.includes(file.type)) {
    return "Choose a JPG, PNG, or WebP image.";
  }

  if (file.size > 5 * 1024 * 1024) {
    return "Each image must be smaller than 5 MB.";
  }

  return null;
};

/* ================= LOCAL IMAGE PREVIEW ================= */

const FilePreview = ({ file, alt, className = "" }) => {
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (!preview) {
    return (
      <div
        className={`flex items-center justify-center bg-[#F1EFE9] ${className}`}
      >
        <ImageIcon size={26} className="text-[#9A958B]" />
      </div>
    );
  }

  return (
    <img
      src={preview}
      alt={alt}
      className={className}
    />
  );
};

/* ================= REUSABLE FIELD ================= */

const FormField = ({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  min,
  step,
  maxLength,
}) => (
  <div className="min-w-0">
    <label
      htmlFor={name}
      className="mb-2 block text-sm font-medium text-[#45443E]"
    >
      {label}
      {required && <span className="ml-1 text-rose-500">*</span>}
    </label>

    {name === "description" ? (
      <textarea
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        maxLength={maxLength}
        rows={4}
        className="w-full resize-y rounded-md border border-[#E5E0D8] bg-white px-4 py-3 text-sm text-[#292724] outline-none transition placeholder:text-[#ABA69D] focus:border-[#829477] focus:ring-4 focus:ring-[#5F7355]/10"
      />
    ) : (
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        min={min}
        step={step}
        maxLength={maxLength}
        className="w-full min-w-0 rounded-md border border-[#E5E0D8] bg-white px-4 py-3 text-sm text-[#292724] outline-none transition placeholder:text-[#ABA69D] focus:border-[#829477] focus:ring-4 focus:ring-[#5F7355]/10"
      />
    )}
  </div>
);

/* ================= ADD-PRODUCT IMAGE GALLERY ================= */

const ProductImageUploader = ({
  images,
  onAddFiles,
  onRemove,
  onMove,
  disabled,
}) => {
  return (
    <section>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#292724]">
            Product images
            <span className="ml-1 text-rose-500">*</span>
          </h3>

          <p className="mt-1 text-xs leading-5 text-[#817D75]">
            Add up to 4 images. The first image is the main
            storefront image.
          </p>
        </div>

        <span className="shrink-0 rounded-md bg-[#E8EFE4] px-3 py-1.5 text-xs font-semibold text-[#4C6043]">
          {images.length}/4
        </span>
      </div>

      {/* Four responsive image slots */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((file, index) => (
          <div
            key={`${file.name}-${file.size}-${index}`}
            className="group min-w-0 overflow-hidden rounded-md border border-[#EAE6DE] bg-white"
          >
            <div className="relative aspect-square overflow-hidden bg-[#F1EFE9]">
              <FilePreview
                file={file}
                alt={`Product image ${index + 1}`}
                className="h-full w-full object-cover"
              />

              {index === 0 && (
                <span className="absolute left-2 top-2 rounded-full bg-[#5F7355] px-2 py-1 text-[10px] font-semibold text-white shadow-sm">
                  Cover
                </span>
              )}

              <button
                type="button"
                disabled={disabled}
                onClick={() => onRemove(index)}
                aria-label={`Remove image ${index + 1}`}
                className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-rose-600 shadow-sm transition hover:bg-rose-50 disabled:opacity-50"
              >
                <X size={15} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-1 border-t border-[#F0EDE7] p-2">
              <span className="truncate text-[10px] text-[#817D75]">
                Image {index + 1}
              </span>

              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  disabled={index === 0 || disabled}
                  onClick={() => onMove(index, index - 1)}
                  aria-label={`Move image ${index + 1} left`}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-[#68645D] transition hover:bg-[#E8EFE4] hover:text-[#4C6043] disabled:cursor-not-allowed disabled:opacity-25"
                >
                  <ArrowLeft size={14} />
                </button>

                <button
                  type="button"
                  disabled={index === images.length - 1 || disabled}
                  onClick={() => onMove(index, index + 1)}
                  aria-label={`Move image ${index + 1} right`}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-[#68645D] transition hover:bg-[#E8EFE4] hover:text-[#4C6043] disabled:cursor-not-allowed disabled:opacity-25"
                >
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}

        {/* Upload another image */}
        {images.length < 4 && (
          <label
            className={`flex aspect-square min-w-0 flex-col items-center justify-center rounded-md border-2 border-dashed border-[#DCD8CF] bg-[#FCFBF9] p-3 text-center transition ${
              disabled
                ? "cursor-not-allowed opacity-50"
                : "cursor-pointer hover:border-[#829477] hover:bg-[#F7F8F4]"
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#E8EFE4] text-[#5F7355]">
              <ImagePlus size={20} />
            </div>

            <span className="mt-3 text-xs font-semibold text-[#45443E]">
              Add image
            </span>

            <span className="mt-1 text-[10px] text-[#969087]">
              {4 - images.length} slot(s) left
            </span>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={disabled}
              className="sr-only"
              onChange={(event) => {
                onAddFiles(Array.from(event.target.files || []));
                event.target.value = "";
              }}
            />
          </label>
        )}
      </div>

      <p className="mt-3 text-xs leading-5 text-[#969087]">
        JPG, PNG or WebP · Maximum 5 MB per image.
        Use the arrows to choose which image appears first.
      </p>
    </section>
  );
};

/* ================= EDIT-PRODUCT IMAGE GALLERY ================= */

const ExistingProductImages = ({
  images = [],
  replaceIndex,
  newImage,
  onReplace,
  disabled,
}) => {
  return (
    <section>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#292724]">
            Product images
          </h3>

          <p className="mt-1 text-xs leading-5 text-[#817D75]">
            Select an image to replace it. Its current position is preserved.
          </p>
        </div>

        <span className="shrink-0 rounded-md bg-[#E8EFE4] px-3 py-1.5 text-xs font-semibold text-[#4C6043]">
          {Math.min(images.length, 4)}/4
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.slice(0, 4).map((image, index) => (
          <div
            key={image.fileId || image.url || index}
            className={`min-w-0 overflow-hidden rounded-md border bg-white ${
              replaceIndex === index
                ? "border-[#5F7355] ring-2 ring-[#5F7355]/15"
                : "border-[#EAE6DE]"
            }`}
          >
            <div className="relative aspect-square overflow-hidden bg-[#F1EFE9]">
              {replaceIndex === index && newImage ? (
                <FilePreview
                  file={newImage}
                  alt={`Replacement image ${index + 1}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <img
                  src={image.url}
                  alt={`Current product image ${index + 1}`}
                  className="h-full w-full object-cover"
                />
              )}

              {index === 0 && (
                <span className="absolute left-2 top-2 rounded-md bg-[#5F7355] px-2 py-1 text-[10px] font-semibold text-white">
                  Cover
                </span>
              )}
            </div>

            <div className="space-y-2 p-2">
              <p className="truncate text-center text-[10px] text-[#817D75]">
                Image {index + 1}
              </p>

              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#E5E0D8] px-2 py-2 text-xs font-medium text-[#45443E] transition hover:bg-[#F7F8F4]">
                <Pencil size={12} />
                Replace

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={disabled}
                  className="sr-only"
                  onChange={(event) => {
                    onReplace(event.target.files?.[0], index);
                    event.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      {replaceIndex !== null && newImage && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#E8EFE4] p-3 text-xs text-[#40533A]">
          <span>
            Replacement selected for image {replaceIndex + 1}.
          </span>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onReplace(null, null)}
            className="font-semibold underline underline-offset-2"
          >
            Undo selection
          </button>
        </div>
      )}

      <p className="mt-3 text-xs leading-5 text-[#969087]">
        Your current edit API accepts one image replacement per save.
        Save again to replace another image.
      </p>
    </section>
  );
};

/* ================= PRODUCT FORM MODAL ================= */

const ProductModal = ({
  editing,
  formData,
  setFormData,
  categories,
  onClose,
  onSave,
  saving,
  onAddFiles,
  onRemoveImage,
  onMoveImage,
  editProduct,
  replaceIndex,
  newImage,
  onReplaceImage,
}) => {
  const isEditing = Boolean(editing);

  const handleFieldChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const closeOnOverlay = (event) => {
    if (event.target === event.currentTarget && !saving) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#292724]/45 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={closeOnOverlay}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-md border border-[#EAE6DE] bg-white shadow-2xl shadow-[#292724]/15"
      >
        {/* Modal heading */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F0EDE7] px-5 py-5 sm:px-7">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#718365]">
              PRODUCT MANAGEMENT
            </p>

            <h2
              id="product-modal-title"
              className="mt-2 font-display text-2xl text-[#292724] sm:text-3xl"
            >
              {isEditing ? "Edit product" : "Add a product"}
            </h2>

            <p className="mt-1 text-sm text-[#817D75]">
              {isEditing
                ? "Update the details of your handmade product."
                : "Create a new product for your collection."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#817D75] transition hover:bg-[#F3F1EC] disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        {/* Form body */}
        <div className="space-y-6 overflow-y-auto px-5 py-6 sm:px-7">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormField
              label="Product name"
              name="name"
              value={formData.name}
              onChange={handleFieldChange}
              placeholder="e.g. Crochet sunflower bouquet"
              required
            />

            <FormField
              label="Price (₹)"
              name="price"
              value={formData.price}
              onChange={handleFieldChange}
              placeholder="499"
              type="number"
              min="0"
              step="0.01"
              required
            />
          </div>

          <FormField
            label="Product description"
            name="description"
            value={formData.description}
            onChange={handleFieldChange}
            placeholder="Describe the product, materials, and details..."
            required
          />

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="product-category"
                className="mb-2 block text-sm font-medium text-[#45443E]"
              >
                Category <span className="text-rose-500">*</span>
              </label>

              <select
                id="product-category"
                name="category"
                value={formData.category}
                onChange={handleFieldChange}
                required
                className="w-full rounded-md border border-[#E5E0D8] bg-white px-4 py-3 text-sm text-[#292724] outline-none transition focus:border-[#829477] focus:ring-4 focus:ring-[#5F7355]/10"
              >
                <option value="">Select a category</option>

                {categories
                  .filter((category) => category.isActive || category._id === editProduct?.category?._id)
                  .map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
              </select>

              {!isEditing && !categories.some((category) => category.isActive) && (
                <p className="mt-2 text-xs text-amber-700">
                  Create or activate a category before adding a product.
                </p>
              )}
            </div>

            <FormField
              label="Estimated delivery (days)"
              name="estimatedDeliveryDays"
              value={formData.estimatedDeliveryDays}
              onChange={handleFieldChange}
              placeholder="5"
              type="number"
              min="1"
              step="1"
              required
            />
          </div>

          {/* Image upload / edit gallery */}
          {isEditing ? (
            <ExistingProductImages
              images={editProduct?.images || []}
              replaceIndex={replaceIndex}
              newImage={newImage}
              disabled={saving}
              onReplace={onReplaceImage}
            />
          ) : (
            <ProductImageUploader
              images={formData.images}
              onAddFiles={onAddFiles}
              onRemove={onRemoveImage}
              onMove={onMoveImage}
              disabled={saving}
            />
          )}
        </div>

        {/* Modal footer */}
        <div className="flex flex-col-reverse gap-3 border-t border-[#F0EDE7] bg-[#FCFBF9] px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-md border border-[#E5E0D8] bg-white px-5 py-3 text-sm font-medium text-[#68645D] transition hover:bg-[#F5F4EF] disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#5F7355] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4C6043] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check size={16} />
                {isEditing ? "Save changes" : "Create product"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= MAIN PRODUCTS PAGE ================= */

const Products = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);
  const [featuredUpdatingId, setFeaturedUpdatingId] = useState(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [productFormData, setProductFormData] = useState({
    ...initialProductForm,
  });

  const [editFormData, setEditFormData] = useState({
    name: "",
    description: "",
    price: "",
    estimatedDeliveryDays: "",
    category: "",
  });

  const [replaceIndex, setReplaceIndex] = useState(null);
  const [newImage, setNewImage] = useState(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");
  const productsRequest = useRef(null);
  const listHeading = useRef(null);

  /* ---------- Fetch products and categories ---------- */

  const fetchProducts = useCallback(async (silent = false) => {
    productsRequest.current?.abort();
    const request = new AbortController();
    productsRequest.current = request;
    if (!silent) setLoading(true);

    setLoadError(false);

    try {
      const records = await fetchAdminProducts(request.signal);
      if (!request.signal.aborted) setProducts(records);
    } catch (error) {
      if (request.signal.aborted) return;
      setLoadError(true);

      toast.error(
        error?.response?.data?.message || "Unable to load products."
      );
    } finally {
      if (!request.signal.aborted) {
        productsRequest.current = null;
        setLoading(false);
      }
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await api.get("/auth/admin/category");
      setCategories(response.data.category || []);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Unable to load categories."
      );
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    return () => productsRequest.current?.abort();
  }, [fetchProducts, fetchCategories]);

  /* ---------- Search and filters ---------- */

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name?.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query) ||
        product.category?.name?.toLowerCase().includes(query);

      const matchesCategory =
        categoryFilter === "all" ||
        product.category?._id === categoryFilter ||
        product.category === categoryFilter;

      const matchesStatus =
        productFilter === "all" ||
        (productFilter === "active" && product.isActive) ||
        (productFilter === "inactive" && !product.isActive) ||
        (productFilter === "featured" && product.isFeatured);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, search, categoryFilter, productFilter]);

  const { page, totalPages, setPage, pageRecords, summary } = useAdminPagination(
    filteredProducts, productsPerPage, products.length, ["product", "products"]
  );

  const activeCount = products.filter((product) => product.isActive).length;
  const featuredCount = products.filter((product) => product.isFeatured).length;
  const inactiveCount = products.length - activeCount;

  /* ---------- Add modal ---------- */

  const resetCreateForm = () => {
    setProductFormData({ ...initialProductForm });
  };

  const openAddModal = () => {
    resetCreateForm();
    setShowAddModal(true);
  };

  const closeAddModal = () => {
    if (saving) return;

    setShowAddModal(false);
    resetCreateForm();
  };

  /* ---------- Create image selection ---------- */

  const addProductImages = (selectedFiles) => {
    if (!selectedFiles.length) return;

    const validFiles = [];

    selectedFiles.forEach((file) => {
      const validationError = validateImageFile(file);

      if (validationError) {
        toast.error(`${file.name}: ${validationError}`);
      } else {
        validFiles.push(file);
      }
    });

    const remainingSlots = 4 - productFormData.images.length;

    if (remainingSlots <= 0) {
      toast.error("You can upload a maximum of 4 product images.");
      return;
    }

    if (validFiles.length > remainingSlots) {
      toast.error(
        `Only ${remainingSlots} more image(s) can be added. Maximum is 4.`
      );
    }

    setProductFormData((previous) => ({
      ...previous,
      images: [
        ...previous.images,
        ...validFiles.slice(0, remainingSlots),
      ],
    }));
  };

  const removeProductImage = (indexToRemove) => {
    setProductFormData((previous) => ({
      ...previous,
      images: previous.images.filter(
        (_, index) => index !== indexToRemove
      ),
    }));
  };

  const moveProductImage = (fromIndex, toIndex) => {
    setProductFormData((previous) => {
      if (
        toIndex < 0 ||
        toIndex >= previous.images.length ||
        fromIndex < 0 ||
        fromIndex >= previous.images.length
      ) {
        return previous;
      }

      const images = [...previous.images];
      const [movedImage] = images.splice(fromIndex, 1);
      images.splice(toIndex, 0, movedImage);

      return {
        ...previous,
        images,
      };
    });
  };

  /* ---------- Create product ---------- */

  const createProduct = async () => {
    if (!productFormData.name.trim()) {
      toast.error("Please enter a product name.");
      return;
    }

    if (!productFormData.description.trim()) {
      toast.error("Please enter a product description.");
      return;
    }

    if (
      productFormData.price === "" ||
      !Number.isFinite(Number(productFormData.price)) ||
      Number(productFormData.price) < 0
    ) {
      toast.error("Enter a valid product price.");
      return;
    }

    if (
      !Number.isInteger(Number(productFormData.estimatedDeliveryDays)) ||
      Number(productFormData.estimatedDeliveryDays) < 1
    ) {
      toast.error("Estimated delivery must be at least 1 day.");
      return;
    }

    if (!productFormData.category) {
      toast.error("Please select a category.");
      return;
    }

    if (productFormData.images.length === 0) {
      toast.error("Please add at least one product image.");
      return;
    }

    if (productFormData.images.length > 4) {
      toast.error("You can upload a maximum of 4 product images.");
      return;
    }

    const formPayload = new FormData();

    formPayload.append("name", productFormData.name.trim());
    formPayload.append(
      "description",
      productFormData.description.trim()
    );
    formPayload.append("price", productFormData.price);
    formPayload.append(
      "estimatedDeliveryDays",
      productFormData.estimatedDeliveryDays
    );
    formPayload.append("category", productFormData.category);

    // Image array order determines the first / cover image.
    productFormData.images.forEach((image) => {
      formPayload.append("images", image);
    });

    setSaving(true);

    try {
      const response = await api.post(
        "/auth/admin/create-product",
        formPayload
      );

      toast.success(
        response.data.message || "Product created successfully."
      );

      setShowAddModal(false);
      resetCreateForm();

      setPage(1);
      await fetchProducts(true);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Unable to create product."
      );
    } finally {
      setSaving(false);
    }
  };

  /* ---------- Edit product ---------- */

  const handleEdit = (product) => {
    setEditingProduct(product);

    setEditFormData({
      name: product.name || "",
      description: product.description || "",
      price: String(product.price ?? ""),
      estimatedDeliveryDays: String(
        product.estimatedDeliveryDays ?? ""
      ),
      category: product.category?._id || product.category || "",
    });

    setReplaceIndex(null);
    setNewImage(null);
  };

  const closeEditModal = () => {
    if (saving) return;

    setEditingProduct(null);
    setReplaceIndex(null);
    setNewImage(null);

    setEditFormData({
      name: "",
      description: "",
      price: "",
      estimatedDeliveryDays: "",
      category: "",
    });
  };

  const handleReplacementSelect = (file, index) => {
    if (file === null) {
      setNewImage(null);
      setReplaceIndex(null);
      return;
    }

    const validationError = validateImageFile(file);

    if (validationError) {
      toast.error(validationError);
      return;
    }

    setNewImage(file);
    setReplaceIndex(index);
  };

  /* ---------- Update product ---------- */

  const updateProduct = async () => {
    if (!editingProduct) return;

    if (!editFormData.name.trim()) {
      toast.error("Please enter a product name.");
      return;
    }

    if (!editFormData.description.trim()) {
      toast.error("Please enter a product description.");
      return;
    }

    if (
      editFormData.price === "" ||
      !Number.isFinite(Number(editFormData.price)) ||
      Number(editFormData.price) < 0
    ) {
      toast.error("Enter a valid product price.");
      return;
    }

    if (
      !Number.isInteger(Number(editFormData.estimatedDeliveryDays)) ||
      Number(editFormData.estimatedDeliveryDays) < 1
    ) {
      toast.error("Estimated delivery must be at least 1 day.");
      return;
    }

    if (!editFormData.category) {
      toast.error("Please select a category.");
      return;
    }

    const formPayload = new FormData();

    formPayload.append("name", editFormData.name.trim());
    formPayload.append(
      "description",
      editFormData.description.trim()
    );
    formPayload.append("price", editFormData.price);
    formPayload.append(
      "estimatedDeliveryDays",
      editFormData.estimatedDeliveryDays
    );
    formPayload.append("category", editFormData.category);

    if (newImage && replaceIndex !== null) {
      formPayload.append("images", newImage);
      formPayload.append("replaceIndex", String(replaceIndex));
    }

    setSaving(true);

    try {
      const response = await api.patch(
        `/auth/admin/product/${editingProduct._id}`,
        formPayload
      );

      toast.success(
        response.data.message || "Product updated successfully."
      );

      closeEditModal();

      await fetchProducts(true);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Unable to update product."
      );
    } finally {
      setSaving(false);
    }
  };

  /* ---------- Activate / deactivate ---------- */

  const updateProductStatus = async (id, isActive) => {
    setStatusUpdatingId(id);

    try {
      const response = await api.patch(
        `/auth/admin/product/${id}/status`,
        { isActive }
      );

      toast.success(
        response.data.message ||
          (isActive ? "Product activated." : "Product hidden.")
      );

      await fetchProducts(true);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Unable to update product status."
      );
    } finally {
      setStatusUpdatingId(null);
    }
  };

  /* ---------- Featured toggle ---------- */

  const featuredProduct = async (id, isFeatured) => {
    setFeaturedUpdatingId(id);

    try {
      const response = await api.patch(
        `/auth/admin/product/${id}/featured`,
        { isFeatured }
      );

      toast.success(
        response.data.message ||
          (isFeatured
            ? "Product marked as featured."
            : "Product removed from featured.")
      );

      await fetchProducts(true);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Unable to update featured status."
      );
    } finally {
      setFeaturedUpdatingId(null);
    }
  };

  /* ---------- Refresh ---------- */

  const refreshProducts = async () => {
    setRefreshing(true);

    try {
      await Promise.all([
        fetchProducts(true),
        fetchCategories(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <main className="min-h-screen min-w-0 bg-[#FAF9F6] px-3 py-5 sm:px-5 sm:py-6 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-7">

        {/* Page header */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#718365]" />

              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#718365]">
                STORE MANAGEMENT
              </p>
            </div>

            <h1 className="font-display text-3xl font-medium tracking-tight text-[#292724] sm:text-4xl">
              Products
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#817D75]">
              Manage your handmade products, prices, images,
              categories, and featured collections.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={refreshProducts}
              disabled={refreshing || loading}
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
              Add product
            </button>
          </div>
        </header>

        {/* Error banner */}
        {loadError && products.length > 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            Could not refresh products. Showing previously loaded data.
          </div>
        )}

        {/* Overview */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-md border border-[#EAE6DE] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-[#817D75]">Total products</p>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EFE4] text-[#5F7355]">
                <Package size={20} />
              </div>
            </div>

            <p className="mt-3 text-3xl font-semibold tracking-tight text-[#292724]">
              {loading ? "—" : products.length}
            </p>

            <p className="mt-2 text-xs text-[#969087]">
              All products in your catalogue
            </p>
          </div>

          <div className="rounded-md border border-[#EAE6DE] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-[#817D75]">Active products</p>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Eye size={19} />
              </div>
            </div>

            <p className="mt-3 text-3xl font-semibold tracking-tight text-[#292724]">
              {loading ? "—" : activeCount}
            </p>

            <p className="mt-2 text-xs text-[#969087]">
              Visible in the store
            </p>
          </div>

          <div className="rounded-md border border-[#EAE6DE] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-[#817D75]">Featured products</p>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Star size={19} />
              </div>
            </div>

            <p className="mt-3 text-3xl font-semibold tracking-tight text-[#292724]">
              {loading ? "—" : featuredCount}
            </p>

            <p className="mt-2 text-xs text-[#969087]">
              Highlighted collections
            </p>
          </div>
        </section>

        {/* Search and filters */}
        <section className="space-y-4 rounded-md border border-[#EAE6DE] bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative min-w-0 flex-1">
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
                placeholder="Search by product or category..."
                aria-label="Search products"
                className="h-11 w-full rounded-md border border-[#EAE6DE] bg-[#FCFBF9] pl-10 pr-4 text-sm text-[#292724] outline-none transition placeholder:text-[#A39D94] focus:border-[#829477] focus:ring-4 focus:ring-[#5F7355]/10"
              />
            </div>

            <div className="flex min-w-0 items-center gap-2">
              <Tags
                size={17}
                className="shrink-0 text-[#969087]"
              />

              <select
                value={categoryFilter}
                onChange={(event) => {
                  setCategoryFilter(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter by category"
                className="h-11 min-w-0 flex-1 rounded-md border border-[#EAE6DE] bg-white px-3 text-sm text-[#68645D] outline-none focus:border-[#829477] sm:min-w-[185px]"
              >
                <option value="all">All categories</option>

                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { label: "All products", value: "all" },
              { label: "Active", value: "active" },
              { label: "Hidden", value: "inactive" },
              { label: "Featured", value: "featured" },
            ].map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => {
                  if (productFilter === filter.value) return;
                  setProductFilter(filter.value);
                  setPage(1);
                }}
                className={`rounded-md px-4 py-2.5 text-sm font-medium transition ${
                  productFilter === filter.value
                    ? "bg-[#E8EFE4] text-[#40533A]"
                    : "border border-[#EAE6DE] bg-white text-[#79766F] hover:bg-[#FCFBF9]"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </section>

        {/* Product list heading */}
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 ref={listHeading} tabIndex={-1} className="text-lg font-semibold text-[#292724]">
                Your catalogue
              </h2>

              <p role="status" className="mt-1 text-sm text-[#817D75]">
                {loading
                  ? "Loading products..."
                  : loadError && products.length === 0 ? "Product count unavailable." : summary}
              </p>
            </div>
          </div>

          {/* Loading skeletons */}
          {loading && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {Array.from({ length: productsPerPage }).map((_, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-md border border-[#EAE6DE] bg-white"
                >
                  <div className="aspect-[4/3] animate-pulse bg-[#F0EDE7]" />

                  <div className="space-y-4 p-5">
                    <div className="h-5 w-2/3 animate-pulse rounded bg-[#F0EDE7]" />
                    <div className="h-4 w-1/2 animate-pulse rounded bg-[#F0EDE7]" />
                    <div className="h-4 w-full animate-pulse rounded bg-[#F0EDE7]" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Initial error */}
          {!loading && loadError && products.length === 0 && (
            <div className="rounded-md border border-rose-200 bg-white px-6 py-12 text-center">
              <AlertCircle size={28} className="mx-auto text-rose-500" />

              <h3 className="mt-3 font-semibold text-[#292724]">
                Couldn't load products
              </h3>

              <p className="mt-1 text-sm text-[#817D75]">
                Check your connection and try again.
              </p>

              <button
                type="button"
                onClick={() => fetchProducts()}
                className="mt-5 rounded-md bg-[#5F7355] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4C6043]"
              >
                Try again
              </button>
            </div>
          )}

          {/* Responsive product grid */}
          {!loading && pageRecords.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {pageRecords.map((product) => {
                const coverImage = product.images?.[0]?.url;

                return (
                  <article
                    key={product._id}
                    className="group min-w-0 overflow-hidden rounded-md border border-[#EAE6DE] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#D5DDCE] hover:shadow-xl hover:shadow-[#292724]/[0.05]"
                  >
                    {/* Product image */}
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#F1EFE9]">
                      {coverImage ? (
                        <img
                          src={coverImage}
                          alt={product.name}
                          loading="lazy"
                          className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] ${
                            !product.isActive ? "grayscale-[30%]" : ""
                          }`}
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-2 text-[#9A958B]">
                          <ImageIcon size={34} strokeWidth={1.3} />
                          <span className="text-xs">
                            No product image
                          </span>
                        </div>
                      )}

                      {/* Status */}
                      <span
                        className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md border border-white/70 bg-white/95 px-3 py-1.5 text-xs font-semibold shadow-sm ${
                          product.isActive
                            ? "text-[#4E6845]"
                            : "text-[#79766F]"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            product.isActive
                              ? "bg-emerald-500"
                              : "bg-stone-400"
                          }`}
                        />
                        {product.isActive ? "Active" : "Hidden"}
                      </span>

                      {/* Featured badge */}
                      {product.isFeatured && (
                        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-[#FAE7B8] px-2.5 py-1.5 text-xs font-semibold text-[#88651B] shadow-sm">
                          <Star size={12} fill="currentColor" />
                          Featured
                        </span>
                      )}

                      {/* Number of images */}
                      {(product.images?.length || 0) > 1 && (
                        <span className="absolute bottom-3 right-3 rounded-md bg-[#292724]/75 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur">
                          +{product.images.length - 1} photos
                        </span>
                      )}
                    </div>

                    {/* Product information */}
                    <div className="p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="break-words text-base font-semibold text-[#292724]">
                            {product.name}
                          </h3>

                          <p className="mt-1 text-xs text-[#817D75]">
                            {product.category?.name || "Uncategorized"}
                          </p>
                        </div>

                        <p className="shrink-0 text-base font-semibold tabular-nums text-[#5F7355]">
                          {formatCurrency(product.price)}
                        </p>
                      </div>

                      <p className="mt-3 line-clamp-2 min-h-10 break-words text-sm leading-5 text-[#817D75]">
                        {product.description || "No description added."}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EDE7] pt-4">
                        <span className="flex items-center gap-1.5 text-xs text-[#8D8981]">
                          <CalendarDays size={14} />
                          {formatDate(product.createdAt)}
                        </span>

                        <span className="text-xs text-[#8D8981]">
                          {product.estimatedDeliveryDays
                            ? `${product.estimatedDeliveryDays} day delivery`
                            : "Delivery time not set"}
                        </span>
                      </div>

                      {/* Actions */}
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(product)}
                          className="inline-flex items-center justify-center gap-2 rounded-md border border-[#E5E0D8] px-3 py-2.5 text-sm font-semibold text-[#45443E] transition hover:border-[#829477] hover:bg-[#F7F8F4] hover:text-[#4C6043]"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateProductStatus(
                              product._id,
                              !product.isActive
                            )
                          }
                          disabled={statusUpdatingId === product._id}
                          className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                            product.isActive
                              ? "bg-[#F8EFEB] text-[#9C5C4C] hover:bg-[#F2E1DB]"
                              : "bg-[#E8EFE4] text-[#4C6043] hover:bg-[#DCE7D6]"
                          }`}
                        >
                          {statusUpdatingId === product._id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : product.isActive ? (
                            <EyeOff size={14} />
                          ) : (
                            <Eye size={14} />
                          )}

                          {statusUpdatingId === product._id
                            ? "Updating..."
                            : product.isActive
                              ? "Hide"
                              : "Show"}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          featuredProduct(
                            product._id,
                            !product.isFeatured
                          )
                        }
                        disabled={featuredUpdatingId === product._id}
                        className={`mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                          product.isFeatured
                            ? "border-[#F0DDB2] bg-[#FFF8E7] text-[#88651B] hover:bg-[#FAEFCF]"
                            : "border-[#EAE6DE] bg-white text-[#79766F] hover:border-[#E0C98D] hover:bg-[#FFF8E7] hover:text-[#88651B]"
                        }`}
                      >
                        {featuredUpdatingId === product._id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Star
                            size={15}
                            fill={product.isFeatured ? "currentColor" : "none"}
                          />
                        )}

                        {featuredUpdatingId === product._id
                          ? "Updating..."
                          : product.isFeatured
                            ? "Remove from featured"
                            : "Mark as featured"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!loading && pageRecords.length > 0 && (
            <AdminPagination
              label="Products"
              page={page}
              totalPages={totalPages}
              summary={summary}
              onPageChange={setPage}
              listHeading={listHeading}
            />
          )}

          {/* Empty state */}
          {!loading && (!loadError || products.length > 0) && pageRecords.length === 0 && (
            <div className="rounded-md border border-dashed border-[#DCD8CF] bg-white px-5 py-14 text-center sm:px-6 sm:py-16">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8EFE4] text-[#5F7355]">
                {search ||
                categoryFilter !== "all" ||
                productFilter !== "all" ? (
                  <Search size={25} />
                ) : (
                  <Package size={25} />
                )}
              </div>

              <h3 className="mt-4 font-semibold text-[#292724]">
                {search ||
                categoryFilter !== "all" ||
                productFilter !== "all"
                  ? "No matching products"
                  : "Your product catalogue starts here"}
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#817D75]">
                {search ||
                categoryFilter !== "all" ||
                productFilter !== "all"
                  ? "Try changing your search or filters."
                  : "Add your first handmade product to begin building your catalogue."}
              </p>

              {search ||
              categoryFilter !== "all" ||
              productFilter !== "all" ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCategoryFilter("all");
                    setProductFilter("all");
                    setPage(1);
                  }}
                  className="mt-5 rounded-md border border-[#E5E0D8] px-4 py-2.5 text-sm font-medium text-[#5F7355] hover:bg-[#F7F8F4]"
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#5F7355] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4C6043]"
                >
                  <Plus size={16} />
                  Add your first product
                </button>
              )}
            </div>
          )}
        </section>

        <footer className="pb-2 text-center text-xs text-[#A09A90]">
          Made with care for Soft Knot Crochet
        </footer>
      </div>

      {/* Create-product modal */}
      {showAddModal && (
        <ProductModal
          editing={null}
          formData={productFormData}
          setFormData={setProductFormData}
          categories={categories}
          onClose={closeAddModal}
          onSave={createProduct}
          saving={saving}
          onAddFiles={addProductImages}
          onRemoveImage={removeProductImage}
          onMoveImage={moveProductImage}
          editProduct={null}
          replaceIndex={null}
          newImage={null}
          onReplaceImage={() => {}}
        />
      )}

      {/* Edit-product modal */}
      {editingProduct && (
        <ProductModal
          editing={editingProduct}
          formData={editFormData}
          setFormData={setEditFormData}
          categories={categories}
          onClose={closeEditModal}
          onSave={updateProduct}
          saving={saving}
          onAddFiles={() => {}}
          onRemoveImage={() => {}}
          onMoveImage={() => {}}
          editProduct={editingProduct}
          replaceIndex={replaceIndex}
          newImage={newImage}
          onReplaceImage={handleReplacementSelect}
        />
      )}
    </main>
  );
};

export default Products;
