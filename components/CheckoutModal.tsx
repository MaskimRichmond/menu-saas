"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Shop, Branch, CartItem, Product } from "@/lib/types";
import {
  formatPrice,
  normalizeWhatsAppPhone,
  withAlpha,
} from "@/lib/utils";
import {
  AlertCircleIcon,
  BanknoteIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  ExternalLinkIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  QrCodeIcon,
  ShoppingBagIcon,
  TrashIcon,
  TruckIcon,
  UtensilsIcon,
  WhatsAppIcon,
  XIcon,
} from "./Icons";
import type { LegalDocType } from "./LegalModal";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  shop: Shop;
  branches: Branch[];
  selectedBranchId: string;
  onSelectBranch: (id: string) => void;
  cart: Record<string, number>;
  cartItems: CartItem[];
  allProducts: Product[];
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onOpenLegal: (type: LegalDocType) => void;
  accent?: string;
}

function getItemsWord(count: number): string {
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 19) return "товаров";
  const mod10 = count % 10;
  if (mod10 === 1) return "товар";
  if (mod10 >= 2 && mod10 <= 4) return "товара";
  return "товаров";
}

export default function CheckoutModal({
  isOpen,
  onClose,
  shop,
  branches,
  selectedBranchId,
  onSelectBranch,
  cart,
  cartItems,
  allProducts,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOpenLegal,
  accent = shop.accent_color || "#DC2626",
}: CheckoutModalProps) {
  const [orderType, setOrderType] = useState<"delivery" | "pickup">("delivery");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer">(
    "cash"
  );
  const [customerName, setCustomerName] = useState("");
  const [address, setAddress] = useState("");
  const [comment, setComment] = useState("");
  const [addressError, setAddressError] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const addressFieldRef = useRef<HTMLDivElement>(null);
  const addressInputRef = useRef<HTMLTextAreaElement>(null);
  const [fallbackData, setFallbackData] = useState<{
    waUrl: string;
    orderText: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Lock body scroll & close on Escape while open
  useEffect(() => {
    if (!isOpen) {
      setFallbackData(null);
      setCopied(false);
      setPhoneError(null);
      setAddressError(false);
      setIsSubmitting(false);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentBranch =
    branches.find((b) => b.id === selectedBranchId) || branches[0] || null;

  const upsellProducts = allProducts.filter(
    (p) => p.is_upsell === true && !cart[p.id]
  );

  const totalPrice = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleClearAll = () => {
    onClearCart();
    onClose();
  };

  const handleCopyOrder = async () => {
    if (!fallbackData) return;
    try {
      await navigator.clipboard.writeText(fallbackData.orderText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = fallbackData.orderText;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // Ignore clipboard failure
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (cartItems.length === 0) return;

    if (!currentBranch) {
      setPhoneError("Прием заказов временно недоступен: нет активных филиалов.");
      return;
    }

    const cleanPhone = normalizeWhatsAppPhone(currentBranch.whatsapp_phone);
    if (cleanPhone.length < 9) {
      setPhoneError(
        "Некорректный номер WhatsApp у выбранного филиала. Пожалуйста, свяжитесь с заведением."
      );
      return;
    }

    if (orderType === "delivery" && !address.trim()) {
      setAddressError(true);
      addressFieldRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      addressInputRef.current?.focus({ preventScroll: true });
      return;
    }

    setPhoneError(null);
    setAddressError(false);
    setIsSubmitting(true);

    const itemsPayload = cartItems.slice(0, 50).map((item) => {
      const unitPrice = Number(item.product.price) || 0;
      return {
        id: item.product.id,
        name: item.product.name,
        price: unitPrice,
        quantity: item.quantity,
        total: unitPrice * item.quantity,
      };
    });

    const payload = {
      shop_id: shop.id,
      branch_id: currentBranch.id,
      order_type: orderType,
      items_json: itemsPayload,
      total_price: Math.round(totalPrice),
    };
    const payloadString = JSON.stringify(payload);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500);
    let tracked = false;

    try {
      const response = await fetch("/api/track-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payloadString,
        keepalive: true,
        signal: controller.signal,
      });
      if (response.ok) {
        tracked = true;
      }
    } catch {
      // Handled via sendBeacon fallback below
    } finally {
      clearTimeout(timeoutId);
    }

    if (
      !tracked &&
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
    ) {
      try {
        navigator.sendBeacon(
          "/api/track-order",
          new Blob([payloadString], { type: "application/json" })
        );
      } catch {
        // Never block checkout redirect
      }
    }

    // Readable WhatsApp receipt message
    const lines: string[] = [];
    lines.push(`🍽 *НОВЫЙ ЗАКАЗ — ${shop.name}*`);
    lines.push(`━━━━━━━━━━━━━━━━━━━━`);
    lines.push(
      orderType === "delivery"
        ? `🛵 *Способ получения:* Доставка`
        : `🛍 *Способ получения:* Самовывоз`
    );

    lines.push(`📍 *Филиал:* ${currentBranch.name}`);
    if (currentBranch.address) {
      lines.push(`   (${currentBranch.address})`);
    }

    lines.push(
      `💳 *Способ оплаты:* ${
        paymentMethod === "transfer" ? "Перевод / QR" : "Наличные"
      }`
    );

    if (customerName.trim()) {
      lines.push(`👤 *Имя:* ${customerName.trim()}`);
    }

    lines.push(``);
    lines.push(`📋 *Состав заказа:*`);
    cartItems.forEach((item, index) => {
      const itemTotal = item.product.price * item.quantity;
      lines.push(
        `${index + 1}. ${item.product.name} × ${item.quantity} шт. = ${formatPrice(
          itemTotal
        )} сом`
      );
    });

    lines.push(``);
    lines.push(`💰 *ИТОГО К ОПЛАТЕ:* ${formatPrice(totalPrice)} сом`);

    if (orderType === "delivery") {
      lines.push(``);
      lines.push(`🏠 *Адрес / Ориентир:* ${address.trim()}`);
    }

    if (comment.trim()) {
      lines.push(`📝 *Комментарий:* ${comment.trim()}`);
    }

    lines.push(`━━━━━━━━━━━━━━━━━━━━`);
    lines.push(`_Заказ с онлайн-витрины_`);

    const orderText = lines.join("\n");
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
      orderText
    )}`;

    setFallbackData({ waUrl, orderText });
    setCopied(false);
    setIsSubmitting(false);

    // Strictly window.location.href for Instagram In-App Browser compatibility
    window.location.href = waUrl;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-md max-h-[92dvh] bg-white border border-zinc-200/70 rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        {/* ================= FIXED HEADER ================= */}
        <div className="shrink-0 flex items-center justify-between px-4 py-3.5 border-b border-zinc-100 bg-white">
          <div>
            <h2
              id="checkout-modal-title"
              className="text-lg font-bold text-zinc-900 leading-tight"
            >
              Корзина
            </h2>
            <p className="text-xs text-zinc-500">
              {totalCount} {getItemsWord(totalCount)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs font-semibold text-zinc-500 hover:text-rose-600 px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                Очистить
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-600 transition-colors shrink-0"
              aria-label="Закрыть"
            >
              <XIcon size={18} />
            </button>
          </div>
        </div>

        {/* ================= BODY + FIXED FOOTER ================= */}
        {cartItems.length === 0 ? (
          <div className="p-8 text-center flex flex-col items-center justify-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-zinc-100 text-zinc-300 flex items-center justify-center">
              <ShoppingBagIcon size={26} />
            </div>
            <p className="text-sm font-semibold text-zinc-700">
              Корзина пока пуста
            </p>
            <button
              type="button"
              onClick={onClose}
              style={{ backgroundColor: accent }}
              className="rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-xs"
            >
              Вернуться к меню
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex-1 flex flex-col min-h-0"
          >
            {/* Scrollable Body (Strict Block Order 1 -> 6) */}
            <div className="flex-1 overflow-y-auto min-h-0 px-4 pt-4 pb-4 space-y-5">
              {/* 1. Cart items list */}
              <div className="divide-y divide-zinc-100 border border-zinc-200/70 rounded-2xl overflow-hidden bg-white">
                {cartItems.map((item) => (
                  <CheckoutCartItemRow
                    key={item.product.id}
                    item={item}
                    accent={accent}
                    onUpdateQuantity={onUpdateQuantity}
                    onRemove={() => onRemoveItem(item.product.id)}
                  />
                ))}
              </div>

              {/* 2. Upsell block («К этому часто берут») */}
              {upsellProducts.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-2">
                    К этому часто берут
                  </h3>
                  <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                    {upsellProducts.map((item) => (
                      <UpsellCard
                        key={item.id}
                        product={item}
                        accent={accent}
                        onAdd={() => onUpdateQuantity(item.id, 1)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Delivery / Pickup toggle */}
              <div>
                <label className="block text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-2">
                  Способ получения
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setOrderType("delivery")}
                    style={
                      orderType === "delivery"
                        ? { backgroundColor: accent, color: "#ffffff" }
                        : undefined
                    }
                    className={`py-2.5 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                      orderType === "delivery"
                        ? "shadow-sm"
                        : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    <TruckIcon size={16} />
                    <span>Доставка</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderType("pickup");
                      setAddressError(false);
                    }}
                    style={
                      orderType === "pickup"
                        ? { backgroundColor: accent, color: "#ffffff" }
                        : undefined
                    }
                    className={`py-2.5 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                      orderType === "pickup"
                        ? "shadow-sm"
                        : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    <ShoppingBagIcon size={16} />
                    <span>Самовывоз</span>
                  </button>
                </div>
              </div>

              {/* 4. Branch visual cards */}
              <div>
                <label className="block text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-2">
                  {branches.length > 1 ? "Выберите филиал" : "Филиал"}
                </label>
                {branches.length > 0 ? (
                  <div className="space-y-2">
                    {branches.map((branch) => {
                      const isSelected = currentBranch?.id === branch.id;
                      return (
                        <button
                          key={branch.id}
                          type="button"
                          onClick={() => {
                            onSelectBranch(branch.id);
                            setPhoneError(null);
                          }}
                          style={
                            isSelected
                              ? {
                                  borderColor: accent,
                                  backgroundColor: withAlpha(accent, "0D", 5),
                                }
                              : undefined
                          }
                          className={`w-full text-left rounded-2xl border p-3 transition-all flex items-start justify-between gap-3 ${
                            isSelected
                              ? "shadow-2xs"
                              : "border-zinc-200 bg-white hover:border-zinc-300"
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <MapPinIcon
                              size={16}
                              className="mt-0.5 text-zinc-400"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-zinc-900 leading-snug">
                                {branch.name}
                              </p>
                              {branch.address && (
                                <p className="text-xs text-zinc-500 mt-0.5 leading-snug">
                                  {branch.address}
                                </p>
                              )}
                              {branch.work_hours && (
                                <p className="inline-flex items-center gap-1 text-[11px] text-zinc-400 mt-1">
                                  <ClockIcon size={12} />
                                  <span>{branch.work_hours}</span>
                                </p>
                              )}
                            </div>
                          </div>

                          <div
                            style={
                              isSelected
                                ? {
                                    backgroundColor: accent,
                                    borderColor: accent,
                                  }
                                : undefined
                            }
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                              isSelected
                                ? "text-white"
                                : "border-zinc-300 bg-white text-transparent"
                            }`}
                          >
                            <CheckIcon size={12} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center gap-2 text-xs text-amber-800">
                    <AlertCircleIcon size={16} className="text-amber-600" />
                    <span>Прием заказов временно недоступен</span>
                  </div>
                )}
              </div>

              {/* 5. Payment method (Cash / Transfer QR) */}
              <div>
                <label className="block text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-2">
                  Способ оплаты
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cash")}
                    style={
                      paymentMethod === "cash"
                        ? { backgroundColor: accent, color: "#ffffff" }
                        : undefined
                    }
                    className={`py-2.5 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                      paymentMethod === "cash"
                        ? "shadow-sm"
                        : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    <BanknoteIcon size={16} />
                    <span>Наличные</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("transfer")}
                    style={
                      paymentMethod === "transfer"
                        ? { backgroundColor: accent, color: "#ffffff" }
                        : undefined
                    }
                    className={`py-2.5 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                      paymentMethod === "transfer"
                        ? "shadow-sm"
                        : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    <QrCodeIcon size={16} />
                    <span>Перевод / QR</span>
                  </button>
                </div>
              </div>

              {/* 6. Customer fields */}
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-1.5">
                    Ваше имя
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Например, Азамат"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 px-3.5 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:bg-white transition-all"
                  />
                </div>

                {orderType === "delivery" && (
                  <div ref={addressFieldRef}>
                    <label className="block text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-1.5">
                      Адрес доставки и ориентир{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      ref={addressInputRef}
                      rows={2}
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        if (addressError) {
                          setAddressError(false);
                        }
                      }}
                      placeholder="Улица, дом, квартира/офис, ориентир"
                      className={`w-full bg-zinc-50 border rounded-xl p-3 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:bg-white transition-all resize-none ${
                        addressError ? "border-red-500" : "border-zinc-200"
                      }`}
                    />
                    {addressError && (
                      <p className="text-xs text-red-500 mt-1 font-medium">
                        Пожалуйста, укажите адрес доставки
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-1.5">
                    Комментарий к заказу
                  </label>
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Без лука, приборы на 2 персоны..."
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 px-3.5 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:bg-white transition-all"
                  />
                </div>
              </div>
            </div>

            {/* ================= FIXED BOTTOM FOOTER ================= */}
            <div className="shrink-0 border-t border-zinc-100 bg-white px-4 pt-3 pb-5 space-y-2">
              {phoneError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 flex items-start gap-2 text-xs text-rose-700">
                  <AlertCircleIcon size={15} className="text-rose-500 mt-0.5" />
                  <span>{phoneError}</span>
                </div>
              )}

              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-zinc-500">Итого</span>
                <span className="text-xl font-extrabold text-zinc-900">
                  {formatPrice(totalPrice)} сом
                </span>
              </div>

              {addressError && orderType === "delivery" && (
                <p className="text-xs font-medium text-rose-600 text-center">
                  Укажите адрес доставки выше
                </p>
              )}

              <button
                type="submit"
                disabled={
                  isSubmitting || cartItems.length === 0 || !currentBranch
                }
                style={{ backgroundColor: accent }}
                className="w-full h-12 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all hover:opacity-95 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <WhatsAppIcon size={19} className="text-white" />
                <span>
                  {isSubmitting
                    ? "Переход в WhatsApp..."
                    : "Оформить заказ в WhatsApp"}
                </span>
              </button>

              <p className="text-[11px] text-zinc-400 text-center leading-snug">
                Нажимая кнопку, вы соглашаетесь с{" "}
                <button
                  type="button"
                  onClick={() => onOpenLegal("terms")}
                  className="underline hover:text-zinc-600 transition-colors"
                >
                  условиями заказа
                </button>{" "}
                и{" "}
                <button
                  type="button"
                  onClick={() => onOpenLegal("privacy")}
                  className="underline hover:text-zinc-600 transition-colors"
                >
                  политикой конфиденциальности
                </button>
              </p>

              {fallbackData && (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 space-y-2">
                  <p className="text-[11px] font-medium text-zinc-600 text-center">
                    Не открылся WhatsApp?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={fallbackData.waUrl}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 transition-colors"
                    >
                      <ExternalLinkIcon size={13} />
                      <span>Открыть еще раз</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyOrder}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 transition-colors"
                    >
                      {copied ? (
                        <>
                          <CheckIcon size={13} className="text-emerald-600" />
                          <span className="text-emerald-700">Скопировано</span>
                        </>
                      ) : (
                        <>
                          <CopyIcon size={13} />
                          <span>Скопировать заказ</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function UpsellCard({
  product,
  accent,
  onAdd,
}: {
  product: Product;
  accent: string;
  onAdd: () => void;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="w-36 shrink-0 rounded-xl border border-zinc-100 bg-zinc-50/70 p-2 flex flex-col justify-between">
      <div>
        <div className="h-20 w-full rounded-lg overflow-hidden bg-zinc-100 relative flex items-center justify-center mb-1.5 border border-zinc-100">
          {product.image_url && !imgError ? (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              sizes="144px"
              className="object-cover"
              onError={() => setImgError(true)}
              unoptimized
            />
          ) : (
            <UtensilsIcon size={20} className="text-zinc-300" />
          )}
        </div>
        <p className="text-xs font-medium text-zinc-900 truncate">
          {product.name}
        </p>
      </div>

      <div className="flex items-center justify-between gap-1.5 mt-2">
        <span className="text-xs font-bold text-zinc-900">
          {formatPrice(product.price)} сом
        </span>
        <button
          type="button"
          onClick={onAdd}
          style={{ backgroundColor: accent }}
          className="w-7 h-7 rounded-lg text-white flex items-center justify-center shadow-2xs transition-transform active:scale-95 shrink-0"
          aria-label={`Добавить ${product.name}`}
        >
          <PlusIcon size={14} />
        </button>
      </div>
    </div>
  );
}

function CheckoutCartItemRow({
  item,
  accent,
  onUpdateQuantity,
  onRemove,
}: {
  item: CartItem;
  accent: string;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemove: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const lineTotal = item.product.price * item.quantity;

  return (
    <div className="p-3 flex items-center gap-3 bg-white">
      {item.product.image_url && !imgError ? (
        <div className="relative w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-zinc-50 border border-zinc-100">
          <Image
            src={item.product.image_url}
            alt={item.product.name}
            fill
            sizes="56px"
            className="object-cover"
            onError={() => setImgError(true)}
            unoptimized
          />
        </div>
      ) : (
        <div className="w-14 h-14 shrink-0 rounded-xl bg-zinc-50 flex items-center justify-center text-zinc-300 border border-zinc-100">
          <UtensilsIcon size={20} />
        </div>
      )}

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-zinc-900 truncate">
            {item.product.name}
          </p>
          <button
            type="button"
            onClick={onRemove}
            className="text-zinc-400 hover:text-rose-600 p-0.5 transition-colors shrink-0"
            aria-label={`Удалить ${item.product.name}`}
          >
            <TrashIcon size={15} />
          </button>
        </div>

        <p className="text-xs text-zinc-400 mt-0.5">
          {formatPrice(item.product.price)} сом / шт.
        </p>

        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex items-center gap-1.5 bg-zinc-100 rounded-xl px-1.5 py-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onUpdateQuantity(item.product.id, -1)}
              className="w-6 h-6 rounded-lg bg-white text-zinc-700 flex items-center justify-center shadow-2xs hover:bg-zinc-50 active:scale-95"
              aria-label="Уменьшить количество"
            >
              <MinusIcon size={12} />
            </button>
            <span className="text-xs font-bold text-zinc-900 min-w-4 text-center">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateQuantity(item.product.id, 1)}
              style={{ color: accent }}
              className="w-6 h-6 rounded-lg bg-white flex items-center justify-center shadow-2xs hover:bg-zinc-50 active:scale-95"
              aria-label="Увеличить количество"
            >
              <PlusIcon size={12} />
            </button>
          </div>

          <span className="text-sm font-bold text-zinc-900">
            {formatPrice(lineTotal)} сом
          </span>
        </div>
      </div>
    </div>
  );
}
