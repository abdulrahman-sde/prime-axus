import { BUSINESS_NAME } from "@/constants/policies";

export interface OrderMessageInput {
  name: string;
  ref: string;
  items: { name: string; size: string | null; quantity: number; price: number }[];
  shipping: number;
  total: number;
}

const money = (n: number) => `$${n.toFixed(2)}`;

/** Plain-text confirmation used for the admin "Contact customer" buttons. */
export function confirmationMessage(o: OrderMessageInput) {
  const lines = o.items.map(
    (i) =>
      `- ${i.name}${i.size ? ` (${i.size})` : ""} x${i.quantity}: ${money(i.price * i.quantity)}`,
  );
  return [
    `Hi ${o.name},`,
    "",
    `Thank you for your order ${o.ref} with ${BUSINESS_NAME}. We're confirming it now.`,
    "",
    ...lines,
    `Shipping: ${o.shipping === 0 ? "Free" : money(o.shipping)}`,
    `Total: ${money(o.total)}`,
    "",
    "We'll share the payment instructions in a moment. If you'd like to change anything in your order, just reply to this message.",
    "",
    "Thank you,",
    BUSINESS_NAME,
  ].join("\n");
}

export function confirmationSubject(ref: string) {
  return `Your ${BUSINESS_NAME} order ${ref} is being confirmed`;
}

export function mailtoLink(email: string, subject: string, body: string) {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** wa.me needs digits only (country code included). Null if the number is unusable. */
export function whatsappLink(phone: string | null | undefined, text: string) {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
