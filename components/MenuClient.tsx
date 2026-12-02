"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Shop, Branch, Category, Product, CartItem } from "@/lib/types";
import {
  formatPhonePretty,
  formatPrice,
  getBishkekMinutesNow,
  normalizeWhatsAppPhone,
  parseWorkHoursStatus,
  WorkHoursStatus,
} from "@/lib/utils";
import type { LegalDocType } from "./LegalModal";

const CheckoutModal = dynamic(() => import("./CheckoutModal"), { ssr: false });
const ProductSheet = dynamic(() => import("./ProductSheet"), { ssr: false });
const LegalModal = dynamic(() => import("./LegalModal"), { ssr: false });
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  InstagramIcon,
  MapPinIcon,
  MinusIcon,
  PhoneIcon,
  PlusIcon,
  SearchIcon,
  ShoppingBagIcon,
  TruckIcon,
  UtensilsIcon,
  XIcon,
} from "./Icons";

interface MenuClientProps {
  shop: Shop;
  branches: Branch[];
  categories: Category[];
  products: Product[];
}

function getPositionsWord(count: number): string {
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 19) return "позиций";
  const mod10 = count % 10;
  if (mod10 === 1) return "позиция";
  if (mod10 >= 2 && mod10 <= 4) return "позиции";
  return "позиций";
}

export default function MenuClient({
  shop,
  branches,
  categories,
  products,
}: MenuClientProps) {
  const accent = shop.accent_color || "#DC2626";

  // 1. Branch state & dropdown
  const [selectedBranchId, setSelectedBranchId] = useState<string>(
    branches[0]?.id || ""
  );
  const [isBranchMenuOpen, setIsBranchMenuOpen] = useState(false);
  const branchDropdownRef = useRef<HTMLDivElement>(null);

  const currentBranch: Branch | null =
    branches.find((b) => b.id === selectedBranchId) || branches[0] || null;

  const branchPhoneDigits = normalizeWhatsAppPhone(
    currentBranch?.whatsapp_phone
  );
  const branchPhonePretty = formatPhonePretty(currentBranch?.whatsapp_phone);

  // Close branch dropdown on outside click or Escape
  useEffect(() => {
    if (!isBranchMenuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        branchDropdownRef.current &&
        !branchDropdownRef.current.contains(e.target as Node)
      ) {
        setIsBranchMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsBranchMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isBranchMenuOpen]);

  // 2. Cart state with safe localStorage hydration (zero hydration mismatch)
  const [cart, setCart] = useState<Record<string, number>>({});
  const [isCartHydrated, setIsCartHydrated] = useState(false);

  // 3. Modals / Sheets
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [legalDocType, setLegalDocType] = useState<LegalDocType | null>(null);

  // 4. Image error fallbacks
  const [coverError, setCoverError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  // 5. Search state
  const [searchQuery, setSearchQuery] = useState("");

  // 6. Client-only Open / Closed status (Bishkek UTC+6)
  const [workStatus, setWorkStatus] = useState<WorkHoursStatus | null>(null);

  useEffect(() => {
    const updateStatus = () => {
      const nowMinutes = getBishkekMinutesNow();
      setWorkStatus(parseWorkHoursStatus(currentBranch?.work_hours, nowMinutes));
    };

    updateStatus();
    const interval = window.setInterval(updateStatus, 60_000);
    return () => window.clearInterval(interval);
  }, [currentBranch?.work_hours]);

  // Read cart from localStorage strictly in useEffect
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`menu_cart_${shop.slug}`);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const validIds = new Set(products.map((p) => p.id));
          const filtered: Record<string, number> = {};
          for (const [productId, qty] of Object.entries(parsed)) {
            if (
              validIds.has(productId) &&
              typeof qty === "number" &&
              Number.isFinite(qty) &&
              qty > 0
            ) {
              filtered[productId] = Math.floor(qty);
            }
          }
          setCart(filtered);
        }
      }
    } catch {
      // Ignore malformed localStorage or restricted WebView storage
    } finally {
      setIsCartHydrated(true);
    }
  }, [shop.slug, products]);

  // Persist cart only after initial hydration completes
  useEffect(() => {
    if (!isCartHydrated) return;
    try {
      const key = `menu_cart_${shop.slug}`;
      if (Object.keys(cart).length === 0) {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, JSON.stringify(cart));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [cart, isCartHydrated, shop.slug]);

  const updateQuantity = useCallback((productId: string, delta: number) => {
    setCart((prev) => {
      const current = prev[productId] || 0;
      const next = current + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  }, []);

  const addOne = useCallback(
    (productId: string) => updateQuantity(productId, 1),
    [updateQuantity]
  );

  const removeItem = useCallback((productId: string) => {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
  }, []);

  const clearCart = useCallback(() => setCart({}), []);

  // Computed cart items
  const cartItems: CartItem[] = useMemo(() => {
    const productMap = new Map(products.map((p) => [p.id, p]));
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([productId, quantity]) => {
        const product = productMap.get(productId);
        return product ? { product, quantity } : null;
      })
      .filter((item): item is CartItem => item !== null);
  }, [cart, products]);

  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  // Group all products by category
  const { categoryMap, visibleCategories, uncategorizedProducts } =
    useMemo(() => {
      const map = new Map<string, Product[]>();
      categories.forEach((cat) => {
        map.set(cat.id, []);
      });

      const uncategorized: Product[] = [];
      products.forEach((product) => {
        const bucket = map.get(product.category_id);
        if (bucket) {
          bucket.push(product);
        } else {
          uncategorized.push(product);
        }
      });

      const visible = categories.filter(
        (cat) => (map.get(cat.id)?.length || 0) > 0
      );

      return {
        categoryMap: map,
        visibleCategories: visible,
        uncategorizedProducts: uncategorized,
      };
    }, [categories, products]);

  // Search filtering (preserving category sections and hiding empty ones)
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const { filteredCategories, filteredCategoryMap, filteredUncategorized, totalSearchMatches } =
    useMemo(() => {
      if (!isSearching) {
        return {
          filteredCategories: visibleCategories,
          filteredCategoryMap: categoryMap,
          filteredUncategorized: uncategorizedProducts,
          totalSearchMatches: products.length,
        };
      }

      const matchesProduct = (p: Product) => {
        const inName = p.name.toLowerCase().includes(normalizedQuery);
        const inDesc = p.description
          ? p.description.toLowerCase().includes(normalizedQuery)
          : false;
        return inName || inDesc;
      };

      const nextMap = new Map<string, Product[]>();
      let count = 0;

      visibleCategories.forEach((cat) => {
        const matches = (categoryMap.get(cat.id) || []).filter(matchesProduct);
        nextMap.set(cat.id, matches);
        count += matches.length;
      });

      const nextUncategorized = uncategorizedProducts.filter(matchesProduct);
      count += nextUncategorized.length;

      const nextCategories = visibleCategories.filter(
        (cat) => (nextMap.get(cat.id)?.length || 0) > 0
      );

      return {
        filteredCategories: nextCategories,
        filteredCategoryMap: nextMap,
        filteredUncategorized: nextUncategorized,
        totalSearchMatches: count,
      };
    }, [
      isSearching,
      normalizedQuery,
      visibleCategories,
      categoryMap,
      uncategorizedProducts,
      products.length,
    ]);

  // 7. Scroll-Spy state & refs (rAF-throttled scroll listener)
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(
    visibleCategories[0]?.id ?? null
  );
  const stickyNavRef = useRef<HTMLDivElement>(null);
  const isManualScrollRef = useRef(false);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasMountedTabScrollRef = useRef(false);

  const getStickyOffset = useCallback(() => {
    if (stickyNavRef.current) {
      return Math.ceil(stickyNavRef.current.getBoundingClientRect().bottom);
    }
    return 152;
  }, []);

  // Keep activeCategoryId valid if categories change
  useEffect(() => {
    if (visibleCategories.length === 0) {
      setActiveCategoryId(null);
      return;
    }
    setActiveCategoryId((prev) =>
      prev && visibleCategories.some((c) => c.id === prev)
        ? prev
        : visibleCategories[0].id
    );
  }, [visibleCategories]);

  // Clean up manual scroll timer on unmount
  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  // Scroll-Spy via scroll + requestAnimationFrame
  useEffect(() => {
    if (visibleCategories.length === 0) return;

    const updateActiveOnScroll = () => {
      rafRef.current = null;
      if (isManualScrollRef.current || isSearching) return;

      const docEl = document.documentElement;
      const scrollY = window.scrollY;

      if (scrollY < 50) {
        const firstId = visibleCategories[0]?.id ?? null;
        setActiveCategoryId((prev) => (prev === firstId ? prev : firstId));
        return;
      }

      const isScrollable = docEl.scrollHeight > window.innerHeight + 80;
      const isAtBottom =
        window.innerHeight + scrollY >= docEl.scrollHeight - 24;

      if (isAtBottom && isScrollable) {
        const lastId =
          visibleCategories[visibleCategories.length - 1]?.id ?? null;
        setActiveCategoryId((prev) => (prev === lastId ? prev : lastId));
        return;
      }

      const stickyOffset = getStickyOffset();
      let currentId = visibleCategories[0]?.id ?? null;

      for (const cat of visibleCategories) {
        const el = document.getElementById(`cat-${cat.id}`);
        if (el && el.getBoundingClientRect().top <= stickyOffset + 24) {
          currentId = cat.id;
        }
      }

      setActiveCategoryId((prev) => (prev === currentId ? prev : currentId));
    };

    const handleScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(updateActiveOnScroll);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [visibleCategories, isSearching, getStickyOffset]);

  // Smoothly center active pill in horizontal category strip
  useEffect(() => {
    if (!activeCategoryId) return;
    if (!hasMountedTabScrollRef.current) {
      hasMountedTabScrollRef.current = true;
      return;
    }
    const btn = tabButtonRefs.current[activeCategoryId];
    if (btn) {
      btn.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [activeCategoryId]);

  const handleCategoryClick = (categoryId: string) => {
    const hadSearch = searchQuery.trim().length > 0;
    if (hadSearch) {
      setSearchQuery("");
    }

    setActiveCategoryId(categoryId);
    isManualScrollRef.current = true;
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = setTimeout(() => {
      isManualScrollRef.current = false;
    }, 650);

    const scrollToSection = () => {
      const el = document.getElementById(`cat-${categoryId}`);
      if (!el) return;
      const stickyOffset = getStickyOffset();
      const elTop = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: Math.max(0, elTop - stickyOffset - 12),
        behavior: "smooth",
      });
    };

    if (hadSearch) {
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(scrollToSection)
      );
    } else {
      scrollToSection();
    }
  };

  return (
    <div
      style={{ "--accent": accent } as React.CSSProperties}
      className="bg-zinc-100 min-h-screen text-zinc-900 antialiased"
    >
      <div className="max-w-md mx-auto bg-[#FAFAFA] min-h-screen shadow-sm pb-24 relative flex flex-col">
        {/* ================= A. STICKY TOP BAR ================= */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-zinc-200/70 h-14 px-3.5 flex items-center justify-between gap-2">
          {/* Left: Logo + Full Shop Name (min-w-0 flex-1 truncate) */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {shop.logo_url && !logoError ? (
              <div className="relative w-9 h-9 rounded-full overflow-hidden bg-zinc-100 shrink-0 border border-zinc-200/70">
                <Image
                  src={shop.logo_url}
                  alt={shop.name}
                  fill
                  sizes="36px"
                  className="w-9 h-9 rounded-full object-cover"
                  onError={() => setLogoError(true)}
                  unoptimized
                  priority
                />
              </div>
            ) : (
              <div
                style={{ backgroundColor: accent }}
                className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center font-bold text-white text-sm"
              >
                {shop.name.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="font-bold text-base text-zinc-900 min-w-0 flex-1 truncate">
              {shop.name}
            </span>
          </div>

          {/* Right: Branch Switcher + Call + Cart Bag */}
          <div className="flex items-center gap-1 shrink-0">
            {currentBranch && (
              <div ref={branchDropdownRef} className="relative shrink-0">
                {branches.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsBranchMenuOpen((prev) => !prev)}
                      aria-expanded={isBranchMenuOpen}
                      aria-label="Выбрать филиал"
                      className="rounded-full border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-800 flex items-center gap-1.5 shrink-0 transition-colors"
                    >
                      <span style={{ color: accent }} className="shrink-0">
                        <MapPinIcon size={13} />
                      </span>
                      <span className="truncate max-w-[105px]">
                        {currentBranch.name}
                      </span>
                      <ChevronDownIcon
                        size={12}
                        className={`text-zinc-400 transition-transform ${
                          isBranchMenuOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isBranchMenuOpen && (
                      <div className="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-zinc-200/70 shadow-xl py-1.5 z-40">
                        {branches.map((branch) => {
                          const isSelected = branch.id === currentBranch.id;
                          return (
                            <button
                              key={branch.id}
                              type="button"
                              onClick={() => {
                                setSelectedBranchId(branch.id);
                                setIsBranchMenuOpen(false);
                              }}
                              className="w-full text-left px-3.5 py-2.5 hover:bg-zinc-50 flex items-start justify-between gap-2 transition-colors"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-zinc-900 truncate">
                                  {branch.name}
                                </p>
                                {branch.address && (
                                  <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                                    {branch.address}
                                  </p>
                                )}
                              </div>
                              {isSelected && (
                                <span
                                  style={{ color: accent }}
                                  className="shrink-0 mt-0.5"
                                >
                                  <CheckIcon size={14} />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-800 flex items-center gap-1.5 shrink-0">
                    <span style={{ color: accent }} className="shrink-0">
                      <MapPinIcon size={13} />
                    </span>
                    <span className="truncate max-w-[115px]">
                      {currentBranch.name || currentBranch.address}
                    </span>
                  </div>
                )}
              </div>
            )}

            {branchPhoneDigits.length >= 9 && (
              <a
                href={`tel:+${branchPhoneDigits}`}
                className="w-9 h-9 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-700 transition-colors shrink-0"
                aria-label="Позвонить в заведение"
              >
                <PhoneIcon size={18} />
              </a>
            )}

            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              className="relative w-9 h-9 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-700 transition-colors shrink-0"
              aria-label="Открыть корзину"
            >
              <ShoppingBagIcon size={18} />
              {totalCount > 0 && (
                <span
                  style={{ backgroundColor: accent }}
                  className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-white"
                >
                  {totalCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* ================= B. COMPACT COVER & SHOP INFO CARD ================= */}
        {shop.cover_url && !coverError && (
          <div className="h-32 mx-3.5 mt-3 rounded-2xl overflow-hidden relative bg-zinc-100 shrink-0 border border-zinc-200/70">
            <Image
              src={shop.cover_url}
              alt={shop.name}
              fill
              sizes="(max-width: 448px) 100vw, 448px"
              className="object-cover w-full h-full"
              onError={() => setCoverError(true)}
              unoptimized
              priority
            />
          </div>
        )}

        <section className="mx-3.5 mt-3 rounded-2xl bg-white border border-zinc-200/70 p-3.5 shadow-2xs">
          {/* Status & Hours Row */}
          {currentBranch ? (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-500">
              {workStatus && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    workStatus.isOpen
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      workStatus.isOpen ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                  />
                  {workStatus.isOpen
                    ? `Открыто до ${workStatus.closeStr}`
                    : `Закрыто · откроется в ${workStatus.openStr}`}
                </span>
              )}

              {currentBranch.work_hours && (
                <span className="inline-flex items-center gap-1 shrink-0 text-[11px] text-zinc-500">
                  <ClockIcon size={12} className="text-zinc-400" />
                  <span>{currentBranch.work_hours}</span>
                </span>
              )}
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200/70 px-2.5 py-1 text-xs font-medium text-amber-800">
              <AlertCircleIcon size={14} className="text-amber-600" />
              <span>Прием заказов временно недоступен</span>
            </div>
          )}

          {/* Full Shop Name + Items Count */}
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <h1 className="text-xl font-bold text-zinc-900 leading-tight">
              {shop.name}
            </h1>
            <span className="text-[11px] font-medium text-zinc-400 shrink-0">
              {products.length} {getPositionsWord(products.length)}
            </span>
          </div>

          {/* Short Description */}
          {shop.description && (
            <p className="text-sm text-zinc-600 leading-relaxed mt-1 line-clamp-2">
              {shop.description}
            </p>
          )}

          {/* Delivery Info + 2GIS / Instagram Chips */}
          {(shop.delivery_info ||
            shop.twogis_url ||
            shop.instagram_url ||
            currentBranch?.address) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {shop.delivery_info && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100/80 px-2.5 py-1 text-[11px] font-medium text-zinc-700">
                  <TruckIcon size={12} className="text-zinc-500" />
                  <span>{shop.delivery_info}</span>
                </span>
              )}

              {shop.twogis_url ? (
                <a
                  href={shop.twogis_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 transition-colors max-w-full"
                >
                  <span style={{ color: accent }} className="shrink-0">
                    <MapPinIcon size={12} />
                  </span>
                  <span className="truncate max-w-[190px]">
                    {currentBranch?.address
                      ? `2ГИС · ${currentBranch.address}`
                      : "Открыть в 2ГИС"}
                  </span>
                </a>
              ) : (
                currentBranch?.address && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 min-w-0">
                    <MapPinIcon size={12} className="text-zinc-400" />
                    <span className="truncate">{currentBranch.address}</span>
                  </span>
                )
              )}

              {shop.instagram_url && (
                <a
                  href={shop.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 transition-colors"
                >
                  <InstagramIcon size={12} className="text-zinc-600" />
                  <span>Instagram</span>
                </a>
              )}
            </div>
          )}
        </section>

        {/* ================= C. STICKY CATEGORIES + SEARCH ================= */}
        <div
          ref={stickyNavRef}
          className="sticky top-14 z-20 mt-3 bg-white/95 backdrop-blur border-y border-zinc-200/70 px-3.5 py-2.5 space-y-2.5"
        >
          {visibleCategories.length > 0 && (
            <nav aria-label="Категории меню">
              <div className="overflow-x-auto no-scrollbar flex gap-2">
                {visibleCategories.map((category) => {
                  const isActive = activeCategoryId === category.id;
                  return (
                    <button
                      key={category.id}
                      ref={(el) => {
                        tabButtonRefs.current[category.id] = el;
                      }}
                      type="button"
                      onClick={() => handleCategoryClick(category.id)}
                      style={
                        isActive
                          ? { backgroundColor: accent, color: "#ffffff" }
                          : undefined
                      }
                      className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all whitespace-nowrap shrink-0 ${
                        isActive
                          ? "shadow-xs"
                          : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                      }`}
                    >
                      {category.name}
                    </button>
                  );
                })}
              </div>
            </nav>
          )}

          {/* Search input */}
          <div className="relative">
            <SearchIcon
              size={16}
              className="text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по меню..."
              aria-label="Поиск по меню"
              className="w-full h-10 rounded-full bg-zinc-100/80 border border-zinc-200/70 pl-9 pr-9 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:bg-white focus:border-zinc-300 transition-colors"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-zinc-200/70 flex items-center justify-center text-zinc-500 transition-colors"
                aria-label="Очистить поиск"
              >
                <XIcon size={14} />
              </button>
            )}
          </div>
        </div>

        {/* ================= D. 2-COLUMN PRODUCT GRID ================= */}
        <main className="flex-1 px-3.5 pt-4 space-y-6">
          {isSearching && totalSearchMatches === 0 ? (
            <div className="py-14 text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-2xl bg-white border border-zinc-200/70 text-zinc-300 flex items-center justify-center mb-3">
                <SearchIcon size={22} />
              </div>
              <p className="text-sm font-semibold text-zinc-700">
                Ничего не найдено
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Попробуйте изменить запрос
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                style={{ color: accent }}
                className="mt-3 text-xs font-bold px-4 py-2 rounded-xl bg-white border border-zinc-200/70 hover:bg-zinc-50 transition-colors"
              >
                Сбросить поиск
              </button>
            </div>
          ) : (
            <>
              {filteredCategories.map((category) => {
                const catProducts = filteredCategoryMap.get(category.id) || [];
                if (catProducts.length === 0) return null;

                return (
                  <section
                    key={category.id}
                    id={`cat-${category.id}`}
                    data-category-id={category.id}
                  >
                    <h2 className="text-base font-bold text-zinc-900 mb-3">
                      {category.name}
                    </h2>
                    <div className="grid grid-cols-2 gap-3">
                      {catProducts.map((product) => (
                        <DishGridCard
                          key={product.id}
                          product={product}
                          quantity={cart[product.id] || 0}
                          accent={accent}
                          onOpen={() => setActiveProduct(product)}
                          onAdd={() => addOne(product.id)}
                          onDecrease={() => updateQuantity(product.id, -1)}
                          onIncrease={() => updateQuantity(product.id, 1)}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}

              {filteredUncategorized.length > 0 && (
                <section id="cat-other" data-category-id="other">
                  <h2 className="text-base font-bold text-zinc-900 mb-3">
                    Другое
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    {filteredUncategorized.map((product) => (
                      <DishGridCard
                        key={product.id}
                        product={product}
                        quantity={cart[product.id] || 0}
                        accent={accent}
                        onOpen={() => setActiveProduct(product)}
                        onAdd={() => addOne(product.id)}
                        onDecrease={() => updateQuantity(product.id, -1)}
                        onIncrease={() => updateQuantity(product.id, 1)}
                      />
                    ))}
                  </div>
                </section>
              )}

              {!isSearching && products.length === 0 && (
                <div className="text-center py-16 text-zinc-400 flex flex-col items-center">
                  <div className="w-14 h-14 rounded-2xl bg-white border border-zinc-200/70 flex items-center justify-center mb-3 text-zinc-300">
                    <UtensilsIcon size={28} />
                  </div>
                  <p className="text-sm font-medium text-zinc-500">
                    Меню пока заполняется
                  </p>
                </div>
              )}
            </>
          )}
        </main>

        {/* ================= E. SHOP FOOTER & LEGAL INFO ================= */}
        <footer className="px-4 py-8 mt-8 border-t border-zinc-200/70 bg-white space-y-4">
          <div className="flex items-center gap-3">
            {shop.logo_url && !logoError ? (
              <div className="relative w-10 h-10 rounded-full overflow-hidden bg-zinc-100 shrink-0 border border-zinc-200/70">
                <Image
                  src={shop.logo_url}
                  alt={shop.name}
                  fill
                  sizes="40px"
                  className="w-10 h-10 rounded-full object-cover"
                  unoptimized
                />
              </div>
            ) : (
              <div
                style={{ backgroundColor: accent }}
                className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center font-bold text-white text-sm"
              >
                {shop.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-bold text-base text-zinc-900 truncate">
                {shop.name}
              </p>
              {shop.description && (
                <p className="text-xs text-zinc-500 line-clamp-2 mt-0.5">
                  {shop.description}
                </p>
              )}
            </div>
          </div>

          {currentBranch && (
            <div className="space-y-3">
              {(currentBranch.address || currentBranch.name) && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Адрес
                  </p>
                  <p className="text-sm text-zinc-700 mt-0.5 flex items-start gap-1.5">
                    <MapPinIcon size={15} className="text-zinc-400 mt-0.5" />
                    <span>{currentBranch.address || currentBranch.name}</span>
                  </p>
                </div>
              )}

              {(currentBranch.work_hours || branchPhoneDigits.length >= 9) && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Время работы и телефон
                  </p>
                  <div className="mt-1 space-y-1">
                    {currentBranch.work_hours && (
                      <p className="text-sm text-zinc-700 flex items-center gap-1.5">
                        <ClockIcon size={15} className="text-zinc-400" />
                        <span>{currentBranch.work_hours}</span>
                      </p>
                    )}
                    {branchPhoneDigits.length >= 9 && (
                      <a
                        href={`tel:+${branchPhoneDigits}`}
                        style={{ color: accent }}
                        className="text-sm font-semibold inline-flex items-center gap-1.5 hover:underline"
                      >
                        <PhoneIcon size={15} />
                        <span>{branchPhonePretty}</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {(shop.twogis_url || shop.instagram_url) && (
            <div className="flex flex-wrap gap-2">
              {shop.twogis_url && (
                <a
                  href={shop.twogis_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200/70 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition-colors"
                >
                  <span style={{ color: accent }} className="shrink-0">
                    <MapPinIcon size={14} />
                  </span>
                  <span>Мы в 2ГИС</span>
                </a>
              )}
              {shop.instagram_url && (
                <a
                  href={shop.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200/70 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition-colors"
                >
                  <InstagramIcon size={14} className="text-zinc-600" />
                  <span>Instagram</span>
                </a>
              )}
            </div>
          )}

          {/* Legal Links + Storage Notice */}
          <div className="pt-3 border-t border-zinc-200/70 space-y-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <button
                type="button"
                onClick={() => setLegalDocType("privacy")}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-900 underline underline-offset-2 transition-colors"
              >
                Политика конфиденциальности
              </button>
              <button
                type="button"
                onClick={() => setLegalDocType("terms")}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-900 underline underline-offset-2 transition-colors"
              >
                Пользовательское соглашение
              </button>
            </div>

            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Мы используем техническое хранилище браузера только для сохранения
              вашей корзины
            </p>

            <p className="text-[11px] text-zinc-400">
              © {shop.name} · Работает на онлайн-витрине для WhatsApp
            </p>
          </div>
        </footer>

        {/* ================= F. FLOATING BOTTOM CART BAR ================= */}
        {totalCount > 0 && (
          <div className="fixed bottom-4 left-0 right-0 z-30 px-4 pointer-events-none">
            <div className="max-w-md mx-auto pointer-events-auto">
              <button
                type="button"
                disabled={!currentBranch}
                onClick={() => setIsCheckoutOpen(true)}
                style={{ backgroundColor: accent }}
                className="w-full rounded-2xl shadow-lg py-3.5 px-5 flex justify-between items-center text-white font-semibold transition-transform active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <div className="flex items-center gap-2">
                  <span className="bg-white/20 text-white rounded-lg px-2 py-0.5 text-xs font-bold">
                    {totalCount}
                  </span>
                  <span className="text-sm font-bold">Корзина</span>
                </div>

                <div className="flex items-center gap-1.5 text-sm font-bold">
                  <span>{formatPrice(totalPrice)} сом</span>
                  <ArrowRightIcon size={16} />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* ================= PRODUCT DETAILS SHEET ================= */}
        {activeProduct && (
          <ProductSheet
            product={activeProduct}
            quantity={cart[activeProduct.id] || 0}
            accent={accent}
            onClose={() => setActiveProduct(null)}
            onAdd={addOne}
            onUpdateQuantity={updateQuantity}
          />
        )}

        {/* ================= CHECKOUT MODAL ================= */}
        {isCheckoutOpen && (
          <CheckoutModal
            isOpen={isCheckoutOpen}
            onClose={() => setIsCheckoutOpen(false)}
            shop={shop}
            branches={branches}
            selectedBranchId={selectedBranchId}
            onSelectBranch={setSelectedBranchId}
            cart={cart}
            cartItems={cartItems}
            allProducts={products}
            onUpdateQuantity={updateQuantity}
            onRemoveItem={removeItem}
            onClearCart={clearCart}
            onOpenLegal={(type) => setLegalDocType(type)}
            accent={accent}
          />
        )}

        {/* ================= LEGAL DOCUMENTS MODAL ================= */}
        {legalDocType && (
          <LegalModal
            docType={legalDocType}
            onChangeDocType={(type) => setLegalDocType(type)}
            onClose={() => setLegalDocType(null)}
            shopName={shop.name}
            branchAddress={currentBranch?.address || currentBranch?.name}
            branchPhone={branchPhonePretty}
            accent={accent}
          />
        )}
      </div>
    </div>
  );
}

// ================= 2-COLUMN DISH CARD =================
function DishGridCard({
  product,
  quantity,
  accent,
  onOpen,
  onAdd,
  onDecrease,
  onIncrease,
}: {
  product: Product;
  quantity: number;
  accent: string;
  onOpen: () => void;
  onAdd: () => void;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  const [imgError, setImgError] = useState(false);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen();
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={handleKeyDown}
      className="rounded-2xl border border-zinc-200/70 bg-white p-2.5 shadow-2xs flex flex-col justify-between cursor-pointer hover:border-zinc-300 transition-colors text-left focus:outline-none focus:ring-2 focus:ring-zinc-300"
    >
      <div>
        {/* Top Square Image */}
        <div className="relative aspect-square w-full rounded-xl bg-zinc-50 overflow-hidden flex items-center justify-center">
          {product.badge && (
            <span
              style={{ backgroundColor: accent }}
              className="absolute top-2 left-2 z-10 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow-xs"
            >
              {product.badge}
            </span>
          )}

          {product.image_url && !imgError ? (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              sizes="(max-width: 448px) 45vw, 200px"
              className="w-full h-full object-cover"
              onError={() => setImgError(true)}
              unoptimized
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-300">
              <UtensilsIcon size={28} />
            </div>
          )}
        </div>

        {/* Center Info */}
        <div className="mt-2.5">
          <h3 className="text-sm font-bold text-zinc-900 leading-snug line-clamp-2">
            {product.name}
          </h3>

          {product.description && (
            <p className="text-[11px] text-zinc-500 leading-relaxed line-clamp-2 mt-1">
              {product.description}
            </p>
          )}

          {product.weight && (
            <p className="text-[11px] text-zinc-400 mt-1">{product.weight}</p>
          )}
        </div>
      </div>

      {/* Bottom Price + Action */}
      <div className="mt-3 pt-1">
        <p className="text-[15px] font-extrabold text-zinc-900 mb-2">
          {formatPrice(product.price)} сом
        </p>

        {quantity === 0 ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAdd();
            }}
            style={{ backgroundColor: accent }}
            className="w-full h-9 rounded-xl text-xs font-bold text-white transition-opacity hover:opacity-95 active:scale-[0.98]"
          >
            В корзину
          </button>
        ) : (
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full h-9 rounded-xl bg-zinc-100 flex items-center justify-between px-1.5"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDecrease();
              }}
              className="w-7 h-7 rounded-lg bg-white text-zinc-800 flex items-center justify-center shadow-2xs hover:bg-zinc-50 active:scale-95 transition-all"
              aria-label="Уменьшить количество"
            >
              <MinusIcon size={13} />
            </button>

            <span className="text-xs font-bold text-zinc-900">{quantity}</span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onIncrease();
              }}
              style={{ color: accent }}
              className="w-7 h-7 rounded-lg bg-white flex items-center justify-center shadow-2xs hover:bg-zinc-50 active:scale-95 transition-all"
              aria-label="Увеличить количество"
            >
              <PlusIcon size={13} />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
