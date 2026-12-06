import type { OrderStatus } from "@/types/database";

export const DHAKA_DELIVERY_AREAS = [
  "Dhanmondi",
  "Uttara",
  "Mirpur",
  "Gulshan",
  "Banani",
  "Mohammadpur",
  "Bashundhara R/A",
  "Tejgaon",
] as const;

export type DhakaDeliveryArea = (typeof DHAKA_DELIVERY_AREAS)[number];

export const DELIVERY_SLOTS = [
  "Morning Harvest (8 AM - 11 AM)",
  "Afternoon (12 PM - 3 PM)",
  "Evening (5 PM - 8 PM)",
] as const;

export type DeliverySlot = (typeof DELIVERY_SLOTS)[number];

export const FREE_DELIVERY_THRESHOLD = 500;
export const STANDARD_DELIVERY_FEE = 40;

export const BD_PHONE_REGEX = /^01[3-9][0-9]{8}$/;

export function normalizeBDPhone(input: string): string {
  return input.replace(/[\s\-()]/g, "").trim();
}

export function isValidBDPhone(input: string): boolean {
  return BD_PHONE_REGEX.test(normalizeBDPhone(input));
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeClass: string;
  }
> = {
  pending: {
    label: "Pending Confirmation",
    shortLabel: "Pending",
    description: "Order received. Our team is verifying your fresh items.",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  confirmed: {
    label: "Confirmed",
    shortLabel: "Confirmed",
    description: "Confirmed for today's harvest dispatch.",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
  },
  packing: {
    label: "Packing Fresh Items",
    shortLabel: "Packing",
    description: "Weighing and packing your vegetables with care.",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  out_for_delivery: {
    label: "Out for Delivery",
    shortLabel: "On the Way",
    description: "Rider is on the way to your Dhaka address. Keep COD cash ready.",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  delivered: {
    label: "Delivered",
    shortLabel: "Delivered",
    description: "Delivered and paid via Cash on Delivery. Enjoy fresh cooking!",
    badgeClass: "bg-[#DCFCE7] text-[#15803D] border-emerald-300",
  },
  cancelled: {
    label: "Cancelled",
    shortLabel: "Cancelled",
    description: "This order was cancelled.",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export const ORDER_TIMELINE_STEPS: OrderStatus[] = [
  "pending",
  "confirmed",
  "packing",
  "out_for_delivery",
  "delivered",
];

export const CATEGORY_ICON_OPTIONS = [
  "Flame",
  "Leaf",
  "Sprout",
  "Apple",
  "Salad",
  "Carrot",
  "Package",
  "Sparkles",
] as const;
