"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Product } from "@/lib/types";
import { formatPrice, withAlpha } from "@/lib/utils";
import { MinusIcon, PlusIcon, UtensilsIcon, XIcon } from "./Icons";

interface ProductSheetProps {
  product: Product | null;
  quantity: number;
  accent: string;
  onClose: () => void;
  onAdd: (productId: string) => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
}

export default function ProductSheet({
  product,
  quantity,
  accent,
  onClose,
  onAdd,
  onUpdateQuantity,
}: ProductSheetProps) {
  useEffect(() => {
    if (!product) return;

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
  }, [product, onClose]);

  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-sheet-title"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <ProductSheetBody
        key={product.id}
        product={product}
        quantity={quantity}
        accent={accent}
        onClose={onClose}
        onAdd={onAdd}
        onUpdateQuantity={onUpdateQuantity}
      />
    </div>
  );
}

function ProductSheetBody({
  product,
  quantity,
  accent,
  onClose,
  onAdd,
  onUpdateQuantity,
}: {
  product: Product;
  quantity: number;
  accent: string;
  onClose: () => void;
  onAdd: (productId: string) => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="relative z-10 max-w-md mx-auto w-full bg-white border border-zinc-200/70 rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
      {/* Top photo + floating close button */}
      <div className="relative h-56 w-full bg-zinc-100 shrink-0 overflow-hidden flex items-center justify-center">
        {product.image_url && !imgError ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(max-width: 448px) 100vw, 448px"
            className="h-56 w-full object-cover"
            onError={() => setImgError(true)}
            unoptimized
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-zinc-100 text-zinc-300">
            <UtensilsIcon size={44} />
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 backdrop-blur text-zinc-700 hover:text-zinc-900 shadow-sm flex items-center justify-center transition-colors"
          aria-label="Закрыть"
        >
          <XIcon size={18} />
        </button>
      </div>

      {/* Scrollable info */}
      <div className="flex-1 overflow-y-auto p-5">
        {product.badge && (
          <span
            style={{
              color: accent,
              backgroundColor: withAlpha(accent, "1A", 10),
            }}
            className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md mb-2"
          >
            {product.badge}
          </span>
        )}

        <h2
          id="product-sheet-title"
          className="text-xl font-bold text-zinc-900 leading-snug"
        >
          {product.name}
        </h2>

        {product.weight && (
          <p className="text-xs font-medium text-zinc-400 mt-1">
            {product.weight}
          </p>
        )}

        {product.description && (
          <p className="text-sm text-zinc-600 mt-3 leading-relaxed whitespace-pre-line">
            {product.description}
          </p>
        )}

        <p className="text-lg font-bold text-zinc-900 mt-4">
          {formatPrice(product.price)} сом
        </p>
      </div>

      {/* Bottom CTA */}
      <div className="p-4 border-t border-zinc-100 bg-white">
        {quantity === 0 ? (
          <button
            type="button"
            onClick={() => {
              onAdd(product.id);
              onClose();
            }}
            style={{ backgroundColor: accent }}
            className="w-full rounded-2xl py-3.5 px-5 text-white font-semibold text-[15px] shadow-md transition-transform active:scale-[0.99]"
          >
            Добавить · {formatPrice(product.price)} сом
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-zinc-100 rounded-2xl p-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, -1)}
                className="w-9 h-9 rounded-xl bg-white text-zinc-800 flex items-center justify-center shadow-2xs hover:bg-zinc-50 active:scale-95 transition-all"
                aria-label="Уменьшить количество"
              >
                <MinusIcon size={16} />
              </button>
              <span className="text-sm font-bold text-zinc-900 min-w-6 text-center">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, 1)}
                className="w-9 h-9 rounded-xl bg-white text-zinc-800 flex items-center justify-center shadow-2xs hover:bg-zinc-50 active:scale-95 transition-all"
                aria-label="Увеличить количество"
              >
                <PlusIcon size={16} />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              style={{ backgroundColor: accent }}
              className="flex-1 rounded-2xl py-3.5 px-5 text-white font-semibold text-[15px] shadow-md transition-transform active:scale-[0.99]"
            >
              Готово · {formatPrice(product.price * quantity)} сом
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
