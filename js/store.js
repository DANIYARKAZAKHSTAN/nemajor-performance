/* ==========================================================================
   Работа с базой данных (Supabase).
   Зависит от js/data.js (CONFIG, PRODUCTS) и библиотеки supabase-js,
   которая подключается в HTML раньше этого файла.

   Все методы асинхронные: вызываем с await. Если запрос не удался,
   метод бросает ошибку, а вызывающий код решает, что показать человеку.

   Структура файла:
   1. Подключение
   2. Товары и фото и марки
   3. Вход в админку
   ========================================================================== */


/* 1. Подключение ---------------------------------------------------------- */

const db = supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);

const IMAGES_BUCKET = "product-images";

/** Достаёт данные из ответа Supabase или бросает ошибку, если она есть */
function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

/** Заполнены ли настройки подключения в data.js */
function isSupabaseConfigured() {
  return !CONFIG.supabaseUrl.includes("YOUR-") && !CONFIG.supabaseAnonKey.includes("YOUR-");
}


const Store = {

  /* 2. Товары и фото ------------------------------------------------------ */

  async getProducts() {
    return unwrap(await db.from("products").select("*").order("id"));
  },

  /** Товар с id обновляется, товар без id добавляется */
  async saveProduct(product) {
    const { id, ...fields } = product;

    const query = id
      ? db.from("products").update(fields).eq("id", id)
      : db.from("products").insert(fields);

    unwrap(await query);
  },

  async deleteProduct(id) {
    unwrap(await db.from("products").delete().eq("id", id));
  },

  /** Удаляет сразу несколько товаров по списку id */
  async deleteProducts(ids) {
    unwrap(await db.from("products").delete().in("id", ids));
  },

  /** Загружает демо-товары из data.js в базу (для первого запуска) */
  async importDemoProducts() {
    const rows = PRODUCTS.map((product) => ({
      name: product.name,
      category: product.category,
      price: product.price,
      delivery: product.delivery,
      description: product.description,
      colors: product.colors,
      universal: Boolean(product.universal),
      compat: product.compat || [],
      images: [],
    }));

    unwrap(await db.from("products").insert(rows));
  },

  /** Загружает фото в хранилище и возвращает публичную ссылку */
  async uploadImage(blob) {
    const fileName = Date.now() + "-" + Math.random().toString(36).slice(2, 8) + ".jpg";

    unwrap(
      await db.storage.from(IMAGES_BUCKET).upload(fileName, blob, {
        contentType: "image/jpeg",
        cacheControl: "31536000",
      })
    );

    return db.storage.from(IMAGES_BUCKET).getPublicUrl(fileName).data.publicUrl;
  },


  /* Марки и модели авто --------------------------------------------------- */

  /** Для админки: [{ id, name, models: [{ id, name }] }] */
  async getCarBrands() {
    const rows = unwrap(
      await db.from("car_brands").select("id, name, car_models(id, name)").order("name")
    );

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      models: row.car_models.slice().sort((a, b) => a.name.localeCompare(b.name, "ru")),
    }));
  },

  /** Для витрины: { BMW: ["3 Series", "5 Series"], Toyota: [...] } */
  async getCars() {
    const brands = await this.getCarBrands();
    const cars = {};

    brands.forEach((brand) => {
      cars[brand.name] = brand.models.map((model) => model.name);
    });

    return cars;
  },

  async addBrand(name) {
    unwrap(await db.from("car_brands").insert({ name }));
  },

  /** Вместе с маркой удаляются и все её модели */
  async deleteBrand(id) {
    unwrap(await db.from("car_brands").delete().eq("id", id));
  },

  async addModel(brandId, name) {
    unwrap(await db.from("car_models").insert({ brand_id: brandId, name }));
  },

  async deleteModel(id) {
    unwrap(await db.from("car_models").delete().eq("id", id));
  },


  /* 3. Вход в админку ----------------------------------------------------- */

  async signIn(email, password) {
    unwrap(await db.auth.signInWithPassword({ email, password }));
  },

  async signOut() {
    await db.auth.signOut();
  },

  /** true, если человек вошёл и его аккаунт есть в таблице admins */
  async isAdmin() {
    const { data } = await db.auth.getSession();
    if (!data.session) return false;

    const rows = unwrap(await db.from("admins").select("user_id"));
    return rows.length > 0;
  },
};
