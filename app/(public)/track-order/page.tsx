import type { Metadata } from "next";
import TrackOrderPage from "@/features/tracking/track-order-page";

export const metadata: Metadata = {
  title: "Track your order",
  description:
    "Check the status of your Prime Axus order and find your tracking number.",
  alternates: { canonical: "/track-order" },
};

export default function Page() {
  return <TrackOrderPage />;
}
