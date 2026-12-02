import Link from "next/link";
import {
  ArrowRightIcon,
  BanknoteIcon,
  MapPinIcon,
  ShoppingBagIcon,
  UtensilsIcon,
  WhatsAppIcon,
} from "@/components/Icons";

const CONNECT_WHATSAPP_URL = `https://wa.me/996550127124?text=${encodeURIComponent(
  "Здравствуйте, хочу подключить онлайн-меню для своего заведения"
)}`;

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900 antialiased">
      <main className="max-w-md mx-auto min-h-screen bg-white px-5 py-12 flex flex-col justify-center gap-8 shadow-sm">
        <div className="space-y-8">
          {/* Brand Mark */}
          <div className="inline-flex items-center gap-2.5 rounded-full bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-700">
            <UtensilsIcon size={15} className="text-[#DC2626]" />
            <span>Витрина для фастфуда и доставки</span>
          </div>

          {/* Hero Copy */}
          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 leading-tight">
              Онлайн-меню для заведений с заказом в WhatsApp
            </h1>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Принимайте прямые заказы из Instagram и 2ГИС без 15–30% комиссий
              агрегаторов. Запуск за 1 день
            </p>
          </div>

          {/* 3 Concise Benefits */}
          <ul className="space-y-3.5 pt-1">
            <li className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center shrink-0">
                <ShoppingBagIcon size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  Быстрая корзина с допродажами
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Сетка меню, поиск и блок «К этому часто берут» увеличивают
                  средний чек
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center shrink-0">
                <MapPinIcon size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  Выбор филиала и оплаты Перевод / QR и Наличные
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Готовый чек сразу улетает в WhatsApp нужного филиала
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center shrink-0">
                <BanknoteIcon size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  Учет всех заказов
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Фиксация каждого перехода и состава корзины в аналитике
                </p>
              </div>
            </li>
          </ul>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <Link
            href="/demo-burger"
            className="w-full h-12 rounded-2xl bg-[#DC2626] hover:opacity-95 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all"
          >
            <span>Посмотреть демо-меню</span>
            <ArrowRightIcon size={16} />
          </Link>

          <a
            href={CONNECT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 rounded-2xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <WhatsAppIcon size={16} className="text-zinc-600" />
            <span>Подключить заведение</span>
          </a>

          <p className="text-xs text-zinc-500 text-center pt-1">
            Запуск под ключ — 2 500 сом · тестовое меню для вашей точки сделаем
            бесплатно
          </p>
        </div>
      </main>
    </div>
  );
}
