"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import SidebarToggle from "@/components/shared/SidebarToggle";
import BrandLogo from "@/components/shared/brand-logo";
import { TextureButton } from "@/components/ui/texture-button";
import { Input } from "@/components/ui/input";
import { Camera, Globe, ImagePlus, InfoCircle, Send } from "reicon-react";
import { toast } from "sonner";
import { createProduct, deleteProduct, updateProduct } from "@/features/products/actions";
import {
  ALLOWED_IMAGE_TYPES,
  CATEGORIES,
  MAX_EXTRA_IMAGES,
  MAX_IMAGE_SIZE,
  PRODUCT_SIZES,
  productFormSchema,
  type ProductFormValues,
} from "@/lib/validations/product";

export type EditableProduct = {
  id: string;
  name: string;
  description: string;
  type: string;
  category?: ProductFormValues["category"];
  sizes: ProductFormValues["sizes"];
  price: number;
  stock: number | null;
  status: "active" | "draft";
  featured: boolean;
  discountPercent: number | null;
  image: string | null;
  images: string[];
};

export default function AddProductPage({
  product,
}: {
  product?: EditableProduct;
}) {
  const router = useRouter();
  const isEdit = Boolean(product);
  const [state, formAction, actionPending] = useActionState(
    product ? updateProduct.bind(null, product.id) : createProduct,
    { error: undefined },
  );
  // Photos already saved on the product; removing one drops it on save.
  const [keptImage, setKeptImage] = useState<string | null>(
    product?.image ?? null,
  );
  const [keptExtras, setKeptExtras] = useState<string[]>(product?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (!submittedRef.current || actionPending) return;
    submittedRef.current = false;
    if (state.error) {
      toast.error(state.error);
    } else {
      toast.success(isEdit ? "Product updated" : "Product created");
    }
  }, [actionPending, state.error, isEdit]);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: standardSchemaResolver(
      productFormSchema,
    ) as Resolver<ProductFormValues>,
    defaultValues: {
      name: product?.name ?? "",
      description: product?.description ?? "",
      type: product?.type ?? "",
      category: product?.category,
      sizes: product?.sizes ?? [],
      price: product?.price,
      stock: product?.stock ?? null,
      status: product?.status ?? "draft",
      featured: product?.featured ?? false,
      discountPercent: product?.discountPercent ?? null,
      extraImages: [],
    },
  });

  const image = useWatch({ control, name: "image" });
  const watchedExtra = useWatch({ control, name: "extraImages" });
  const extraImages = useMemo(() => watchedExtra ?? [], [watchedExtra]);
  const discountPercent = useWatch({ control, name: "discountPercent" }) ?? null;
  const extraInputRef = useRef<HTMLInputElement>(null);
  const pending = isSubmitting || actionPending || uploading;

  const newImagePreview = useMemo(
    () => (image ? URL.createObjectURL(image) : null),
    [image],
  );
  const previewUrl = newImagePreview ?? keptImage;

  useEffect(
    () => () => {
      if (newImagePreview) URL.revokeObjectURL(newImagePreview);
    },
    [newImagePreview],
  );

  const extraPreviews = useMemo(
    () => extraImages.map((file) => URL.createObjectURL(file)),
    [extraImages],
  );

  useEffect(
    () => () => extraPreviews.forEach((url) => URL.revokeObjectURL(url)),
    [extraPreviews],
  );

  function handleExtraSelect(files: FileList | null) {
    // Copy first: clearing the input empties the live FileList.
    const picked = files ? Array.from(files) : [];
    if (extraInputRef.current) extraInputRef.current.value = "";
    if (picked.length === 0) return;
    const next = [...extraImages];
    for (const file of picked) {
      if (next.length + keptExtras.length >= MAX_EXTRA_IMAGES) break;
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        toast.error("Unsupported type. Use JPG, PNG, or WebP.");
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        toast.error(`${file.name} is over 1MB`);
        continue;
      }
      next.push(file);
    }
    setValue("extraImages", next, { shouldValidate: true });
  }

  function removeExtra(index: number) {
    setValue(
      "extraImages",
      extraImages.filter((_, i) => i !== index),
      { shouldValidate: true },
    );
  }

  async function uploadFile(file: File): Promise<string | null> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      toast.error(body?.error ?? "Image upload failed");
      return null;
    }
    return (await res.json()).url as string;
  }

  async function handleDelete() {
    if (!product) return;
    if (!window.confirm(`Delete "${product.name}"? This can't be undone.`)) return;
    try {
      const { result } = await deleteProduct(product.id);
      toast.success(
        result === "deleted"
          ? "Product deleted"
          : "Product has past orders, so it was archived instead",
      );
      router.push("/dashboard/inventory");
      router.refresh();
    } catch {
      toast.error("Could not delete the product");
    }
  }

  function handleImageSelect(file: File | undefined) {
    if (!file) setKeptImage(null);
    setValue("image", file, { shouldValidate: true });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function onSubmit(values: ProductFormValues) {
    let imageUrl = keptImage ?? "";
    const imageUrls: string[] = [...keptExtras];
    setUploading(true);
    try {
      if (values.image) {
        const url = await uploadFile(values.image);
        if (!url) return;
        imageUrl = url;
      }
      for (const file of values.extraImages ?? []) {
        const url = await uploadFile(file);
        if (!url) return;
        imageUrls.push(url);
      }
    } finally {
      setUploading(false);
    }

    // Files are already uploaded; only send their URLs to the server action.
    const { image: _image, extraImages: _extra, ...fields } = values;
    void _image;
    void _extra;
    submittedRef.current = true;
    startTransition(() => {
      formAction({ ...fields, imageUrl, imageUrls });
    });
  }

  return (
    <>
      <header className="sticky top-0 z-10 flex h-18 items-center border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 sm:px-8 lg:px-10">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarToggle className="-ml-2 shrink-0" />
            <h1 className="truncate text-base font-semibold sm:text-lg">
              {isEdit ? "Edit Product" : "Add New Product"}
            </h1>
          </div>
        </div>
      </header>

      <main className="grow mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="mb-xl">
          <h1 className="text-3xl font-semibold text-foreground">
            {isEdit ? "Edit Product" : "Add New Product"}
          </h1>
          <p className="mt-1 text-base text-muted-foreground">
            {isEdit
              ? "Update details, set a discount, or add and replace photos."
              : "Define your product details and add a photo for the storefront."}
          </p>
        </div>

        <form
          id="add-product-form"
          // eslint-disable-next-line react-hooks/refs -- RHF handleSubmit reads refs only on submit, not during render
          onSubmit={handleSubmit(onSubmit)}
          className="grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          <div className="lg:col-span-7 space-y-4">
            <div className="mb-2 text-sm font-semibold text-foreground">
              Product Image
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`group relative flex aspect-4/3 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed bg-muted p-6 text-center transition-colors hover:bg-card ${
                previewUrl ? "border-border overflow-hidden" : "border-border"
              } ${errors.image ? "border-destructive" : ""}`}
            >
              {previewUrl ? (
                <Image
                  fill
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  unoptimized
                  src={previewUrl}
                  alt="Product preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <>
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-background text-primary shadow-sm transition-transform duration-200 group-hover:scale-110">
                    <ImagePlus size={36} />
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    Click to upload product photo
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    JPG, PNG, or WebP up to 1MB
                  </p>
                </>
              )}
            </button>
            <input
              ref={fileInputRef}
              className="hidden"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleImageSelect(e.target.files?.[0])}
            />
            {previewUrl && (
              <button
                type="button"
                className="text-xs font-medium text-primary hover:underline"
                onClick={() => handleImageSelect(undefined)}
              >
                Remove image
              </button>
            )}
            {errors.image && (
              <p className="text-sm text-destructive" role="alert">
                {errors.image.message}
              </p>
            )}

            <div className="flex items-start gap-4 rounded-lg border border-border bg-card p-4">
              <InfoCircle size={20} className="shrink-0 text-primary" />
              <p className="text-sm text-muted-foreground">
                Images should be at least 1200px on the longest side and 1MB or
                smaller.
              </p>
            </div>

            <div className="space-y-3 pt-4">
              <div className="text-sm font-semibold text-foreground">
                More photos (optional, up to {MAX_EXTRA_IMAGES})
              </div>
              <div className="grid grid-cols-2 gap-4">
                {keptExtras.map((src, i) => (
                  <div
                    key={src}
                    className="relative aspect-4/3 overflow-hidden rounded-xl border border-border bg-muted"
                  >
                    <Image
                      fill
                      sizes="(min-width: 1024px) 29vw, 50vw"
                      src={src}
                      alt={`Saved photo ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setKeptExtras(keptExtras.filter((u) => u !== src))
                      }
                      className="absolute right-2 top-2 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium text-foreground shadow-sm hover:bg-background"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {extraPreviews.map((src, i) => (
                  <div
                    key={src}
                    className="relative aspect-4/3 overflow-hidden rounded-xl border border-border bg-muted"
                  >
                    <Image
                      fill
                      unoptimized
                      sizes="(min-width: 1024px) 29vw, 50vw"
                      src={src}
                      alt={`Extra photo ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeExtra(i)}
                      className="absolute right-2 top-2 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium text-foreground shadow-sm hover:bg-background"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {extraImages.length + keptExtras.length < MAX_EXTRA_IMAGES && (
                  <button
                    type="button"
                    onClick={() => extraInputRef.current?.click()}
                    className="flex aspect-4/3 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted p-4 text-center transition-colors hover:bg-card"
                  >
                    <ImagePlus size={28} className="text-primary" />
                    <span className="mt-2 text-sm font-medium text-foreground">
                      Add photo
                    </span>
                  </button>
                )}
              </div>
              <input
                ref={extraInputRef}
                className="hidden"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleExtraSelect(e.target.files)}
              />
              {errors.extraImages && (
                <p className="text-sm text-destructive" role="alert">
                  {errors.extraImages.message ?? "Check the extra photos"}
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-xl">
            <div className="space-y-6 rounded-xl border border-border bg-background p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground">
                Product Details
              </h2>

              <div className="space-y-1.5">
                <label
                  className="text-sm font-medium text-foreground"
                  htmlFor="name"
                >
                  Product Title
                </label>
                <Input
                  id="name"
                  placeholder="e.g., Cast Iron Skillet, 26cm"
                  type="text"
                  aria-invalid={!!errors.name}
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-sm text-destructive" role="alert">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  className="text-sm font-medium text-foreground"
                  htmlFor="description"
                >
                  Product Description
                </label>
                <textarea
                  id="description"
                  className="w-full rounded-lg border border-border px-4 py-2 text-sm outline-none transition-all focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="Describe the materials, dimensions, and who this product is for..."
                  rows={4}
                  {...register("description")}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  className="text-sm font-medium text-foreground"
                  htmlFor="type"
                >
                  Product Type
                </label>
                <Input
                  id="type"
                  placeholder="e.g., Stainless steel"
                  type="text"
                  {...register("type")}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    className="text-sm font-medium text-foreground"
                    htmlFor="price"
                  >
                    Base Price
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                      $
                    </span>
                    <Input
                      id="price"
                      className="pl-8"
                      placeholder="  0.00"
                      type="number"
                      min="0"
                      step="0.01"
                      aria-invalid={!!errors.price}
                      {...register("price", { valueAsNumber: true })}
                    />
                  </div>
                  {errors.price && (
                    <p className="text-sm text-destructive" role="alert">
                      {errors.price.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    className="text-sm font-medium text-foreground"
                    htmlFor="stock"
                  >
                    Stock Quantity
                  </label>
                  <Input
                    id="stock"
                    placeholder="No stock"
                    type="number"
                    min="0"
                    aria-invalid={!!errors.stock}
                    {...register("stock", {
                      setValueAs: (value) =>
                        value === "" ? null : Number(value),
                    })}
                  />
                  {errors.stock && (
                    <p className="text-sm text-destructive" role="alert">
                      {errors.stock.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Discount
                </label>
                <div className="flex flex-wrap gap-2 pt-2">
                  {([null, 30, 50] as const).map((pct) => (
                    <button
                      key={pct ?? "none"}
                      type="button"
                      aria-pressed={discountPercent === pct}
                      onClick={() =>
                        setValue("discountPercent", pct, { shouldValidate: true })
                      }
                      className={`rounded-full border px-6 py-2 text-sm transition-all ${
                        discountPercent === pct
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-muted"
                      }`}
                    >
                      {pct === null ? "No discount" : `${pct}% off`}
                    </button>
                  ))}
                  <div className="relative">
                    <Input
                      type="number"
                      min="1"
                      max="90"
                      step="1"
                      inputMode="numeric"
                      aria-label="Custom discount percent"
                      placeholder="Custom"
                      className="h-10 w-28 rounded-full pr-8"
                      value={
                        discountPercent !== null &&
                        ![30, 50].includes(discountPercent)
                          ? discountPercent
                          : ""
                      }
                      onChange={(e) =>
                        setValue(
                          "discountPercent",
                          e.target.value === "" ? null : Number(e.target.value),
                          { shouldValidate: true },
                        )
                      }
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                      %
                    </span>
                  </div>
                </div>
                {errors.discountPercent && (
                  <p className="text-sm text-destructive" role="alert">
                    {errors.discountPercent.message}
                  </p>
                )}
                {discountPercent !== null && (
                  <p className="text-xs text-muted-foreground">
                    Customers see the base price crossed out and pay{" "}
                    {100 - discountPercent}% of it.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Category
                </label>
                <div className="flex gap-2 overflow-x-auto pt-2 pb-1 hide-scrollbar">
                  {CATEGORIES.map((cat) => (
                    <label key={cat} className="cursor-pointer mb-2">
                      <input
                        className="hidden peer"
                        type="radio"
                        value={cat}
                        {...register("category")}
                      />
                      <span className="rounded-full border border-border bg-muted px-6 py-2 text-sm capitalize whitespace-nowrap transition-all peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground">
                        {cat}
                      </span>
                    </label>
                  ))}
                </div>
                {errors.category && (
                  <p className="text-sm text-destructive" role="alert">
                    {errors.category.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Sizes (optional)
                </label>
                <div className="flex flex-wrap gap-2 pt-2">
                  {PRODUCT_SIZES.map((size) => (
                    <label key={size} className="cursor-pointer mt-2">
                      <input
                        className="hidden peer"
                        type="checkbox"
                        value={size}
                        {...register("sizes")}
                      />
                      <span className="rounded-full border border-border bg-muted px-6  py-2 text-sm font-medium whitespace-nowrap transition-all peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground">
                        {size}
                      </span>
                    </label>
                  ))}
                </div>
                {errors.sizes && (
                  <p className="text-sm text-destructive" role="alert">
                    {errors.sizes.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Status
                </label>
                <div className="flex flex-wrap gap-2 pt-2">
                  {[
                    { value: "active", label: "Publish" },
                    { value: "draft", label: "Save as Draft" },
                  ].map((opt) => (
                    <label key={opt.value} className="cursor-pointer">
                      <input
                        className="hidden peer"
                        type="radio"
                        value={opt.value}
                        {...register("status")}
                      />
                      <span className="rounded-full border border-border bg-muted px-6 py-2 text-sm transition-all peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground">
                        {opt.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Featured
                </label>
                <label className="flex cursor-pointer items-center gap-2 pt-2">
                  <input
                    className="hidden peer"
                    type="checkbox"
                    {...register("featured")}
                  />
                  <span className="rounded-full border border-border bg-muted px-6 py-2 text-sm transition-all peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground">
                    Show on homepage
                  </span>
                </label>
              </div>

              {state.error && (
                <p className="text-sm text-destructive" role="alert">
                  {state.error}
                </p>
              )}
            </div>
          </div>
        </form>
      </main>

      <footer className="mt-24 border-t border-border bg-background">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-16 sm:px-6 md:grid-cols-3 lg:px-8">
          <div className="space-y-4">
            <BrandLogo variant="wordmark" className="h-6" />
            <p className="text-sm text-muted-foreground">
              A curated marketplace — hand-picked goods, sold once and sold right.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground">Company</h4>
              <nav className="flex flex-col gap-1">
                {["Community", "Careers", "Sitemap"].map((link) => (
                  <a
                    key={link}
                    className="text-sm text-muted-foreground transition-opacity hover:text-foreground"
                    href="#"
                  >
                    {link}
                  </a>
                ))}
              </nav>
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground">Legal</h4>
              <nav className="flex flex-col gap-1">
                {["Privacy", "Terms", "Support"].map((link) => (
                  <a
                    key={link}
                    className="text-sm text-muted-foreground transition-opacity hover:text-foreground"
                    href="#"
                  >
                    {link}
                  </a>
                ))}
              </nav>
            </div>
          </div>
          <div className="flex flex-col items-start justify-between md:items-end">
            <p className="text-left text-sm text-muted-foreground md:text-right">
              &copy; 2024 Prime Axus. All rights reserved.
            </p>
            <div className="mt-4 flex gap-4">
              <Globe
                size={20}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              />
              <Camera
                size={20}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              />
              <Send
                size={20}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              />
            </div>
          </div>
        </div>
      </footer>

      <div className="sticky bottom-0 left-0 right-0 z-40 border-t border-border bg-background py-4 shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-end px-4 sm:px-6 lg:px-8">
          <div className="flex w-full items-center gap-3 sm:w-auto">
            {isEdit && (
              <TextureButton
                variant="secondary"
                className="flex-1 text-destructive sm:flex-none"
                type="button"
                disabled={pending}
                onClick={handleDelete}
              >
                Delete
              </TextureButton>
            )}
            <TextureButton
              variant="secondary"
              className="flex-1 sm:flex-none"
              type="button"
              onClick={() => router.back()}
            >
              Discard
            </TextureButton>
            <TextureButton
              form="add-product-form"
              type="submit"
              className="flex-1 sm:flex-none"
              disabled={pending}
            >
              {uploading
                ? "Uploading..."
                : pending
                  ? "Saving..."
                  : isEdit
                    ? "Save Changes"
                    : "Save Product"}
            </TextureButton>
          </div>
        </div>
      </div>
    </>
  );
}
