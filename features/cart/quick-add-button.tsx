"use client";

import { toast } from "sonner";
import { ShoppingCart } from "reicon-react";
import { useCart } from "@/hooks/use-cart";

// Sits inside a product card that is wrapped in a link, so the click must not
// follow the link. Products with sizes need a choice, so those just open the
// product page (the click is left to the link).
export default function QuickAddButton({
  productId,
  hasSizes,
}: {
  productId: string;
  hasSizes: boolean;
}) {
  const { addItem } = useCart();

  if (hasSizes) {
    return (
      <span className="mt-2 flex w-full items-center justify-center rounded-lg border border-border py-2 text-xs font-medium text-foreground">
        Choose size
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        addItem(productId, null);
        toast.success("Added to cart");
      }}
      className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary py-2 text-xs font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
    >
      <ShoppingCart size={14} />
      Add to cart
    </button>
  );
}
