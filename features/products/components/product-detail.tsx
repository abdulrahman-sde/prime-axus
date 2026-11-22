"use client";

import { useState } from "react";
import Image from "next/image";
import type { StoreProduct } from "@/types";
import { formatPrice } from "@/lib/utils";
import { FREE_SHIPPING_LABEL } from "@/constants/policies";
import { AwardCertificate, Truck, Verified } from "reicon-react";
import AddToCartButton from "@/features/cart/add-to-cart-button";
import BackButton from "@/components/shared/back-button";
import StructuredData from "@/components/seo/structured-data";

export default function ProductDetail({ product }: { product: StoreProduct }) {
  const inStock = product.stock === null || product.stock > 0;
  const gallery = [product.image, ...product.images].filter(
    (src): src is string => Boolean(src),
  );
  const [activeImage, setActiveImage] = useState(0);
  const mainImage = gallery[activeImage] ?? null;
  const [selectedSize, setSelectedSize] = useState<string | null>(
    product.sizes[0] ?? null,
  );

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: gallery,
    description: product.description ?? undefined,
    category: product.category ?? undefined,
    brand: {
      "@type": "Brand",
      name: "Prime Axus",
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      price: product.price.toFixed(2),
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.primeaxus.com"}/products/${product.id}`,
    },
    sku: product.id,
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.primeaxus.com",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Products",
        item: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.primeaxus.com"}/products`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.name,
        item: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.primeaxus.com"}/products/${product.id}`,
      },
    ],
  };

  const specs = [
    { label: "Category", value: product.category ?? "\u2014" },
    { label: "Type", value: product.type ?? "\u2014" },
    { label: "Availability", value: inStock ? "In stock" : "Sold out" },
    {
      label: "Stock",
      value: product.stock === null ? "Unlimited" : String(product.stock),
    },
  ];

  const sizeSelector = product.sizes.length > 0 && (
    <div>
      <div className="mb-2">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          Size
        </h2>
      </div>
      <div className="flex flex-wrap gap-2">
        {product.sizes.map((size) => (
          <button
            key={size}
            type="button"
            aria-pressed={selectedSize === size}
            onClick={() => setSelectedSize(size)}
            className={`min-w-11 rounded-lg border px-3 py-2 text-sm font-medium transition-all ${
              selectedSize === size
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:border-primary/60"
            }`}
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <StructuredData data={productJsonLd} />
      <StructuredData data={breadcrumbJsonLd} />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <BackButton />
      <div className="mb-lg">
        <p className="text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
          {product.category ?? "Collection"}
        </p>
        <h1 className="mb-2 mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {product.name}
        </h1>
        {product.type && (
          <p className="text-sm text-muted-foreground">{product.type}</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-3 lg:sticky lg:top-28 lg:self-start">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-muted lg:aspect-auto lg:h-[560px]">
            {mainImage ? (
              <Image
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="h-full w-full object-cover"
                src={mainImage}
                alt={product.name}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                No image
              </div>
            )}
            {product.discountPercent && (
              <span className="absolute left-4 top-4 rounded-full bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground">
                {product.discountPercent}% off
              </span>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-3">
              {gallery.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  aria-label={`Show photo ${i + 1}`}
                  aria-pressed={i === activeImage}
                  onClick={() => setActiveImage(i)}
                  className={`relative h-20 w-24 overflow-hidden rounded-lg border bg-muted transition-all ${
                    i === activeImage
                      ? "border-primary ring-1 ring-primary"
                      : "border-border opacity-80 hover:opacity-100"
                  }`}
                >
                  <Image
                    fill
                    sizes="96px"
                    src={src}
                    alt={`${product.name} photo ${i + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-8">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-semibold text-foreground">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && (
                <span className="text-lg text-muted-foreground line-through">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
              {inStock && (
                <span className="rounded-full bg-tertiary/10 px-2.5 py-1 text-xs font-medium text-tertiary">
                  In stock
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {inStock ? "Ready to ship within 1\u20132 business days" : "Currently sold out"}
            </p>
          </div>

          {sizeSelector}

          {product.description && (
            <div>
              <h2 className="mb-2 text-sm font-semibold tracking-tight text-foreground">
                About this product
              </h2>
              <p className="whitespace-pre-line text-base leading-relaxed text-foreground">
                {product.description}
              </p>
            </div>
          )}

          <div className="space-y-3">
            <AddToCartButton
              productId={product.id}
              size={selectedSize}
              soldOut={!inStock}
              disabled={product.sizes.length > 0 && !selectedSize}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Truck size={18} className="shrink-0 text-primary" />
              <span>{FREE_SHIPPING_LABEL}</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <AwardCertificate size={18} className="shrink-0 text-primary" />
              <span>30-day returns on every order</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Verified size={18} className="shrink-0 text-primary" />
              <span>Support replies within 1 business day</span>
            </div>
          </div>

          <div>
            <h2 className="mb-3 text-sm font-semibold tracking-tight text-foreground">
              Specifications
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {specs.map((spec) => (
                <div key={spec.label} className="rounded-lg bg-card p-4">
                  <div className="text-xs text-muted-foreground">
                    {spec.label}
                  </div>
                  <div className="mt-0.5 text-sm font-medium text-foreground">
                    {spec.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 z-40 -mx-4 flex items-center justify-between gap-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 md:hidden">
        <div>
          <span className="text-xl font-medium text-foreground">
            {formatPrice(product.price)}
          </span>
        </div>
        <div className="w-40">
          <AddToCartButton
            productId={product.id}
            size={selectedSize}
            soldOut={!inStock}
            disabled={product.sizes.length > 0 && !selectedSize}
          />
        </div>
      </div>
    </main>
    </>
  );
}
