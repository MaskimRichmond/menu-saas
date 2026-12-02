import { cache } from "react";
import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import { Shop, Branch, Category, Product } from "@/lib/types";
import MenuClient from "@/components/MenuClient";
import { AlertCircleIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

const SHOP_SELECT_COLUMNS =
  "id, slug, name, logo_url, cover_url, description, delivery_info, twogis_url, instagram_url, accent_color, is_active, paid_until";
const BRANCH_SELECT_COLUMNS =
  "id, shop_id, name, address, whatsapp_phone, work_hours, sort_order";
const CATEGORY_SELECT_COLUMNS = "id, shop_id, name, sort_order";
const PRODUCT_SELECT_COLUMNS =
  "id, shop_id, category_id, name, description, price, image_url, weight, badge, is_upsell, in_stock, sort_order";

const getShopBySlug = cache(async (slug: string) => {
  const { data, error } = await supabase
    .from("shops")
    .select(SHOP_SELECT_COLUMNS)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  return { shop: data as Shop | null, error };
});

function isShopAvailable(
  shop: Pick<Shop, "is_active" | "paid_until"> | null | undefined
): boolean {
  if (!shop || shop.is_active !== true) {
    return false;
  }
  if (shop.paid_until !== null && shop.paid_until !== undefined) {
    const paidUntilMs = new Date(shop.paid_until).getTime();
    if (Number.isNaN(paidUntilMs) || paidUntilMs <= Date.now()) {
      return false;
    }
  }
  return true;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { shop, error } = await getShopBySlug(slug);

  if (error) {
    console.error("Metadata shop fetch error:", error);
  }

  if (!shop || !isShopAvailable(shop)) {
    return { title: "Витрина временно недоступна" };
  }

  const ogImage = shop.cover_url || shop.logo_url;

  return {
    title: `${shop.name} — онлайн-заказ`,
    description: `Быстрый заказ из ${shop.name} в WhatsApp`,
    openGraph: {
      title: shop.name,
      description: `Быстрый заказ из ${shop.name} в WhatsApp`,
      images: ogImage ? [ogImage] : [],
    },
  };
}

export default async function ShopPage({ params }: PageProps) {
  const { slug } = await params;
  const { shop, error: shopError } = await getShopBySlug(slug);

  if (shopError) {
    console.error("Shop load error:", shopError);
  }

  if (shopError || !shop || !isShopAvailable(shop)) {
    return (
      <div className="min-h-screen bg-zinc-100">
        <main className="max-w-md mx-auto min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-zinc-100 text-zinc-400 flex items-center justify-center mb-4">
            <AlertCircleIcon size={28} />
          </div>
          <h1 className="text-lg font-bold text-zinc-900">
            Витрина временно недоступна
          </h1>
          <p className="mt-2 text-sm text-zinc-500 max-w-xs leading-relaxed">
            Попробуйте обновить страницу позже или свяжитесь с заведением
          </p>
        </main>
      </div>
    );
  }

  const [
    { data: branches, error: branchesError },
    { data: categories, error: categoriesError },
    { data: products, error: productsError },
  ] = await Promise.all([
    supabase
      .from("branches")
      .select(BRANCH_SELECT_COLUMNS)
      .eq("shop_id", shop.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("categories")
      .select(CATEGORY_SELECT_COLUMNS)
      .eq("shop_id", shop.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("products")
      .select(PRODUCT_SELECT_COLUMNS)
      .eq("shop_id", shop.id)
      .eq("in_stock", true)
      .order("sort_order", { ascending: true }),
  ]);

  if (branchesError) console.error("Branches load error:", branchesError);
  if (categoriesError) console.error("Categories load error:", categoriesError);
  if (productsError) console.error("Products load error:", productsError);

  const { paid_until: _paidUntil, is_active: _isActive, ...publicShop } = shop;

  return (
    <MenuClient
      shop={publicShop}
      branches={(branches ?? []) as Branch[]}
      categories={(categories ?? []) as Category[]}
      products={(products ?? []) as Product[]}
    />
  );
}
