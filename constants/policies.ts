// Single source of truth for business policies. Update here and every page,
// footer and checkout message stays consistent.
export const BUSINESS_NAME = "Prime Axus";
export const BUSINESS_LOCATION = "Austin, Texas, USA";
// Fill these in once you have them; they appear in the footer, About and Terms.
// Payment processors expect the legal entity and address to match your records.
export const BUSINESS_LEGAL_NAME = "Prime Axis Trading LLC";
export const BUSINESS_ADDRESS = "5900 Balcones Drive, STE 100, Austin, TX 78731, USA";
export const POLICY_LAST_UPDATED = "November 22, 2026";

// Online card/PayPal checkout turns on automatically once the PayPal client id
// is configured (NEXT_PUBLIC_PAYPAL_CLIENT_ID). Until then orders are placed
// customers place an order with an account and we arrange payment with them
// when we confirm it.
export const CHECKOUT_ENABLED = Boolean(process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID);

// What customers are told happens after they place an order while online
// payment is not live. Keep this true: it is a promise we must meet.
export const PAYMENT_FOLLOWUP_TIME = "6 hours";
export const PAYMENT_FOLLOWUP =
  `We'll send an invoice and payment details within ${PAYMENT_FOLLOWUP_TIME} by WhatsApp or email.`;

// Free standard shipping when the order subtotal (after discounts) reaches
// FREE_SHIPPING_THRESHOLD; otherwise the flat rate applies. Change the rate here.
export const FREE_SHIPPING_THRESHOLD = 50;
export const SHIPPING_FLAT_RATE = 5.99;
export const FREE_SHIPPING_LABEL = `Free shipping on orders over $${FREE_SHIPPING_THRESHOLD}`;
export const shippingFor = (subtotal: number) =>
  subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT_RATE;
export const SHIPPING_PROCESSING = "1–2 business days";
export const SHIPPING_TRANSIT = "5–7 business days";
export const SHIPPING_REGION = "United States";

export const RETURN_WINDOW_DAYS = 30;
export const RETURN_RESPONSE_TIME = "2 business days";
export const REFUND_TIME = "5–10 business days";
