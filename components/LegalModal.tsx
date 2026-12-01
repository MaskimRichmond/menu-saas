"use client";

import React, { useEffect } from "react";
import { XIcon } from "./Icons";

export type LegalDocType = "privacy" | "terms";

interface LegalModalProps {
  docType: LegalDocType | null;
  onChangeDocType: (type: LegalDocType) => void;
  onClose: () => void;
  shopName: string;
  branchAddress?: string | null;
  branchPhone?: string | null;
  accent: string;
}

export default function LegalModal({
  docType,
  onChangeDocType,
  onClose,
  shopName,
  branchAddress,
  branchPhone,
  accent,
}: LegalModalProps) {
  useEffect(() => {
    if (!docType) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        e.preventDefault();
        onClose();
      }
    };

    // Capture phase so Escape closes LegalModal first without closing CheckoutModal underneath
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [docType, onClose]);

  if (!docType) return null;

  const isPrivacy = docType === "privacy";

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-md max-h-[88dvh] bg-white border border-zinc-200/70 rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        {/* Fixed Header */}
        <div className="shrink-0 px-4 pt-4 pb-3 border-b border-zinc-100 bg-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="legal-modal-title"
              className="text-base font-bold text-zinc-900"
            >
              {isPrivacy
                ? "Политика конфиденциальности"
                : "Пользовательское соглашение"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-600 transition-colors shrink-0"
              aria-label="Закрыть"
            >
              <XIcon size={18} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-100 rounded-xl">
            <button
              type="button"
              onClick={() => onChangeDocType("privacy")}
              style={
                isPrivacy
                  ? { backgroundColor: accent, color: "#ffffff" }
                  : undefined
              }
              className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all truncate ${
                isPrivacy
                  ? "shadow-xs"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              Конфиденциальность
            </button>
            <button
              type="button"
              onClick={() => onChangeDocType("terms")}
              style={
                !isPrivacy
                  ? { backgroundColor: accent, color: "#ffffff" }
                  : undefined
              }
              className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all truncate ${
                !isPrivacy
                  ? "shadow-xs"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              Соглашение
            </button>
          </div>
        </div>

        {/* Scrollable Legal Text */}
        <div className="flex-1 overflow-y-auto min-h-0 px-4 py-4 space-y-3 text-xs text-zinc-600 leading-relaxed">
          {isPrivacy ? (
            <>
              <p>
                Настоящая Политика описывает порядок работы с данными на
                онлайн-витрине заведения{" "}
                <strong className="text-zinc-900">{shopName}</strong>.
              </p>
              <p>
                <strong className="text-zinc-800">
                  1. Передача заказа в WhatsApp.
                </strong>{" "}
                Текст вашего заказа формируется локально на вашем устройстве и
                передаётся напрямую в чат WhatsApp выбранного филиала{" "}
                <strong className="text-zinc-900">{shopName}</strong> по вашей
                инициативе.
              </p>
              <p>
                <strong className="text-zinc-800">
                  2. Обезличенная статистика.
                </strong>{" "}
                На сервере витрины сохраняется только обезличенная техническая
                статистика состава заказов и факта нажатия кнопки оформления —
                без сбора или хранения ваших персональных данных (имя, адрес и
                комментарий не передаются в базу аналитики).
              </p>
              <p>
                <strong className="text-zinc-800">
                  3. Локальное хранилище браузера.
                </strong>{" "}
                Техническое хранилище браузера (localStorage и технические
                данные сессии) используется исключительно для работы и
                сохранения вашей корзины на этом устройстве.
              </p>
            </>
          ) : (
            <>
              <p>
                Настоящее Пользовательское соглашение регулирует порядок
                использования онлайн-витрины заведения{" "}
                <strong className="text-zinc-900">{shopName}</strong>.
              </p>
              <p>
                <strong className="text-zinc-800">
                  1. Информационный характер меню.
                </strong>{" "}
                Цены, состав, вес, внешний вид и наличие блюд на витрине носят
                информационный характер и окончательно подтверждаются оператором
                заведения <strong className="text-zinc-900">{shopName}</strong>{" "}
                в чате WhatsApp после получения заявки.
              </p>
              <p>
                <strong className="text-zinc-800">
                  2. Оформление и доставка.
                </strong>{" "}
                Отправка сообщения через витрину является заявкой на заказ.
                Точное время приготовления, стоимость и условия доставки
                уточняются оператором при подтверждении заказа.
              </p>
              <p>
                <strong className="text-zinc-800">3. Оплата заказа.</strong>{" "}
                Оплата производится выбранным при оформлении способом
                (наличными или переводом / по QR) непосредственно заведению{" "}
                <strong className="text-zinc-900">{shopName}</strong> при
                подтверждении или получении заказа.
              </p>
            </>
          )}

          <div className="rounded-xl bg-zinc-50 border border-zinc-200/70 p-3 space-y-1 text-[11px] text-zinc-500">
            <p className="font-semibold text-zinc-700">Контакты заведения</p>
            <p>Заведение: {shopName}</p>
            {branchAddress && <p>Адрес: {branchAddress}</p>}
            {branchPhone && <p>Телефон / WhatsApp: {branchPhone}</p>}
          </div>
        </div>

        {/* Footer Button */}
        <div className="shrink-0 p-4 border-t border-zinc-100 bg-white">
          <button
            type="button"
            onClick={onClose}
            style={{ backgroundColor: accent }}
            className="w-full h-11 rounded-xl text-white font-bold text-sm transition-opacity hover:opacity-95"
          >
            Понятно
          </button>
        </div>
      </div>
    </div>
  );
}
