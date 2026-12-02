export interface Shop {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  cover_url?: string | null;
  description?: string | null;
  delivery_info?: string | null;
  twogis_url?: string | null;
  instagram_url: string | null;
  accent_color?: string | null;
  is_active?: boolean;
  paid_until?: string | null;
}

export interface Branch {
  id: string;
  shop_id: string;
  name: string;
  address: string;
  whatsapp_phone: string;
  work_hours: string;
  sort_order: number;
}

export interface Category {
  id: string;
  shop_id: string;
  name: string;
  sort_order: number;
}

export interface Product {
  id: string;
  shop_id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  weight?: string | null;
  badge?: string | null;
  is_upsell?: boolean | null;
  in_stock: boolean;
  sort_order: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItemPayload {
  id: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
}

export interface OrderClickPayload {
  shop_id: string;
  branch_id?: string | null;
  order_type: "delivery" | "pickup";
  items_json: OrderItemPayload[];
  total_price: number;
}
