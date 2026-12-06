export type UserRole = "customer" | "admin";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "packing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  address: string | null;
  delivery_area: string | null;
  role: UserRole;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon_name: string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string | null;
  unit_label: string;
  weight_tolerance: string | null;
  price: number;
  discount_price: number | null;
  stock_quantity: number;
  is_fresh_today: boolean;
  image_url: string | null;
  is_active: boolean;
  created_at?: string;
  categories?: Pick<Category, "id" | "name" | "slug"> | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit_label: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_area: string;
  delivery_slot: string;
  payment_method: "cod";
  subtotal: number;
  delivery_fee: number;
  total_amount: number;
  status: OrderStatus;
  stock_deducted?: boolean;
  notes: string | null;
  created_at: string;
  order_items?: OrderItem[];
}

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  unitLabel: string;
  weightTolerance: string | null;
  price: number;
  discountPrice: number | null;
  effectivePrice: number;
  imageUrl: string | null;
  stockQuantity: number;
  quantity: number;
}
