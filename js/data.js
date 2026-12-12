/* ==========================================================================
   Данные и настройки сайта.
   Настоящие товары лежат в базе Supabase. Массив PRODUCTS ниже — это демо-набор:
   его можно загрузить в базу одной кнопкой в админке («Загрузить демо-товары»).
   ========================================================================== */

/** Настройки */
const CONFIG = {
  // Номер WhatsApp клиента: только цифры, без плюса и пробелов
  whatsappNumber: "77066606777",
  currency: "₸",

  // Подключение к Supabase: Project Settings → API.
  // anon key публичный, его можно хранить в коде: доступ защищают правила в sql/schema.sql.
  supabaseUrl: "https://ymrxqoadjsdxszocwtkt.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inltcnhxb2FkanNkeHN6b2N3dGt0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5ODQxODYsImV4cCI6MjExMjU2MDE4Nn0.07DThHjW9ZRvxLUBZ_nOwlQGMlh89USCAukVzUnM2Vs",
};

/** Демо-марки и модели. Настоящие хранятся в базе, клиент меняет их в админке (вкладка «Марки и модели») */
const CARS = {
  BMW: ["3 Series", "5 Series"],
  Mercedes: ["C-Class", "E-Class"],
  Toyota: ["Camry", "Land Cruiser"],
  Hyundai: ["Elantra", "Sonata"],
};

/** Категории каталога */
const CATEGORIES = ["Рули", "Салон", "Экстерьер", "Свет"];

/**
 * Товары.
 *
 * Поля:
 *   id          — уникальный номер
 *   category    — одна из CATEGORIES
 *   name        — название
 *   price       — цена в тенге
 *   delivery    — срок доставки из Китая
 *   description — короткое описание
 *   colors      — два цвета для заглушки фото (позже заменятся ссылками на фото)
 *   universal   — true, если деталь подходит к любому авто
 *   compat      — список подходящих авто: { brand } или { brand, model }
 *                 (если model не указан, подходит ко всем моделям марки)
 */
const PRODUCTS = [
  {
    id: 1,
    category: "Рули",
    name: "Спортивный руль в стиле M, карбон",
    price: 78000,
    delivery: "21 день",
    description: "Перфорированная кожа, карбоновые вставки, красная прошивка.",
    colors: ["#e4160b", "#1a1a1f"],
    compat: [{ brand: "BMW" }],
  },
  {
    id: 2,
    category: "Рули",
    name: "Руль Performance с плоским низом",
    price: 85000,
    delivery: "21 день",
    description: "Алькантара, подогрев, кнопки управления в комплекте.",
    colors: ["#1a1a1f", "#c8ccd2"],
    compat: [{ brand: "Mercedes" }],
  },
  {
    id: 3,
    category: "Салон",
    name: "Накладки на педали, алюминий",
    price: 14500,
    delivery: "14 дней",
    description: "Противоскользящие, крепятся без сверления.",
    colors: ["#c8ccd2", "#3a3a42"],
    universal: true,
  },
  {
    id: 4,
    category: "Салон",
    name: "3D-коврики из экокожи, красная строчка",
    price: 42000,
    delivery: "18 дней",
    description: "Высокие борта, делаются под конкретную модель.",
    colors: ["#2b0b0a", "#e4160b"],
    universal: true,
  },
  {
    id: 5,
    category: "Салон",
    name: "Подсветка салона Ambient, 64 цвета",
    price: 23000,
    delivery: "14 дней",
    description: "Управление с телефона, подключается к проводке авто.",
    colors: ["#e4160b", "#6a0f0a"],
    universal: true,
  },
  {
    id: 6,
    category: "Экстерьер",
    name: "Карбоновый спойлер багажника",
    price: 56000,
    delivery: "25 дней",
    description: "Настоящий карбон, комплект крепежа и инструкция.",
    colors: ["#16161a", "#e4160b"],
    compat: [
      { brand: "Toyota", model: "Camry" },
      { brand: "Hyundai", model: "Sonata" },
    ],
  },
  {
    id: 7,
    category: "Экстерьер",
    name: "Диффузор заднего бампера",
    price: 61000,
    delivery: "25 дней",
    description: "Глянцевый чёрный, подходит под штатный бампер.",
    colors: ["#0a0a0c", "#c8ccd2"],
    compat: [{ brand: "BMW", model: "3 Series" }],
  },
  {
    id: 8,
    category: "Свет",
    name: "Bi-LED линзы, комплект на две фары",
    price: 38000,
    delivery: "14 дней",
    description: "Яркий ближний и дальний, чёткая светотеневая граница.",
    colors: ["#c8ccd2", "#e4160b"],
    universal: true,
  },
];
