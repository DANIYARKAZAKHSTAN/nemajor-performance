/* ==========================================================================
   Логика витрины.
   Зависит от js/data.js (CONFIG, CATEGORIES), js/utils.js и js/store.js.

   Структура файла:
   1. Состояние и ссылки на элементы
   2. Вспомогательные функции
   3. Фильтрация товаров
   4. Отрисовка каталога
   5. Окно карточки товара
   6. Обработчики событий
   7. Запуск
   ========================================================================== */


/* 1. Состояние и элементы ------------------------------------------------- */

/** Выбранные фильтры. Любое изменение → renderCatalog(). */
const filters = {
  category: "",
  brand: "",
  model: "",
  search: "",
};

/** Что сейчас открыто в окне товара */
const modalState = {
  product: null,
  photoIndex: 0,
};

/** Товары, загруженные из базы один раз при открытии страницы */
let allProducts = [];

/** Марки и модели из базы: { BMW: ["3 Series", ...], ... } */
let cars = {};

const els = {
  brandSelect: document.getElementById("brandSelect"),
  modelSelect: document.getElementById("modelSelect"),
  resultCount: document.getElementById("resultCount"),
  searchInput: document.getElementById("searchInput"),
  categoryChips: document.getElementById("categoryChips"),
  productGrid: document.getElementById("productGrid"),
  modal: document.getElementById("productModal"),
  modalBody: document.getElementById("modalBody"),
  modalClose: document.getElementById("modalClose"),
};


/* 2. Вспомогательные функции ---------------------------------------------- */

/** Ссылка на чат WhatsApp с готовым текстом сообщения */
function buildWhatsAppLink(text) {
  return "https://wa.me/" + CONFIG.whatsappNumber + "?text=" + encodeURIComponent(text);
}

/** Градиент-заглушка вместо фото. shift меняет угол для разных «фото» */
function buildGradient(colors, shift = 0) {
  return "linear-gradient(" + (135 + shift * 40) + "deg, " + colors[0] + ", " + colors[1] + ")";
}

/** Человекочитаемый список совместимых авто */
function describeCompatibility(product) {
  if (product.universal) return "универсальная";

  return product.compat
    .map((car) => (car.model ? car.brand + " " + car.model : car.brand + " (все модели)"))
    .join(", ");
}

/** Получаем <option> для списка */
function buildOptions(values, placeholder) {
  const items = values.map((v) => "<option>" + escapeHtml(v) + "</option>").join("");
  return '<option value="">' + placeholder + "</option>" + items;
}


/* 3. Фильтрация ----------------------------------------------------------- */

/** Подходит ли товар под выбранные марку и модель */
function matchesCar(product) {
  if (!filters.brand || product.universal) return true;

  return product.compat.some((car) => {
    if (car.brand !== filters.brand) return false;
    // если модель в фильтре не выбрана или у товара «вся марка» — подходит
    return !filters.model || !car.model || car.model === filters.model;
  });
}

function matchesCategory(product) {
  return !filters.category || product.category === filters.category;
}

function matchesSearch(product) {
  const query = filters.search.trim().toLowerCase();
  return !query || product.name.toLowerCase().includes(query);
}

function getVisibleProducts() {
  return allProducts.filter(
    (product) => matchesCar(product) && matchesCategory(product) && matchesSearch(product)
  );
}


/* 4. Отрисовка каталога --------------------------------------------------- */

/** Фото товара: настоящая картинка, если есть ссылка, иначе цветная заглушка */
function renderPhoto(product, photoIndex = 0, withTag = true) {
  const tag = withTag ? '<span class="photo__tag">' + escapeHtml(product.category) + "</span>" : "";
  const image = product.images && product.images[photoIndex];

  if (image) {
    return (
      '<div class="photo">' +
        '<img class="photo__img" src="' + escapeHtml(image) + '" alt="' + escapeHtml(product.name) + '" loading="lazy">' +
        tag +
      "</div>"
    );
  }

  return (
    '<div class="photo" style="background:' + buildGradient(product.colors, photoIndex) + '">' +
      "NP" + tag +
    "</div>"
  );
}

function renderCard(product) {
  return (
    '<button class="card" data-id="' + product.id + '">' +
      renderPhoto(product) +
      '<div class="card__info">' +
        '<h3 class="card__title">' + escapeHtml(product.name) + "</h3>" +
        '<span class="card__meta">Под заказ, ' + product.delivery + "</span>" +
        '<span class="price">' + formatPrice(product.price) + "</span>" +
      "</div>" +
    "</button>"
  );
}

function renderCategoryChips() {
  const allCategories = [""].concat(CATEGORIES);

  els.categoryChips.innerHTML = allCategories
    .map((category) => {
      const isActive = filters.category === category;
      const label = category || "Все";
      return (
        '<button class="chip" data-category="' + category + '" aria-pressed="' + isActive + '">' +
          label +
        "</button>"
      );
    })
    .join("");
}

function renderResultCount(count) {
  const car = filters.brand
    ? filters.brand + (filters.model ? " " + filters.model : "")
    : "все авто";

  els.resultCount.innerHTML = "Подходит деталей для <b>" + escapeHtml(car) + "</b>: <b>" + count + "</b>";
}

function renderCatalog() {
  const products = getVisibleProducts();

  els.productGrid.innerHTML = products.length
    ? products.map(renderCard).join("")
    : '<div class="empty">Ничего не найдено. Измените фильтры или напишите нам в WhatsApp, подберём вручную.</div>';

  renderResultCount(products.length);
}


/* 5. Окно карточки товара ------------------------------------------------- */

function renderThumbs(product) {
  const hasImages = product.images && product.images.length > 0;
  const photoCount = hasImages ? product.images.length : 3; // 3 заглушки, пока нет фото
  let html = "";

  for (let index = 0; index < photoCount; index++) {
    const background = hasImages
      ? "url('" + encodeURI(product.images[index]).replace(/'/g, "%27") + "') center / cover"
      : buildGradient(product.colors, index);

    html +=
      '<button class="thumb" data-photo="' + index + '" aria-label="Фото ' + (index + 1) + '"' +
      ' aria-current="' + (index === modalState.photoIndex) + '"' +
      ' style="background:' + background + '"></button>';
  }

  return html;
}

function renderProductModal() {
  const product = modalState.product;
  const whatsappText =
    "Здравствуйте! Хочу заказать: " + product.name + " (" + formatPrice(product.price) + "). Мой авто: ";

  els.modalBody.innerHTML =
    '<div class="product">' +
      '<div class="product__gallery">' +
        renderPhoto(product, modalState.photoIndex, false) +
        '<div class="thumbs">' + renderThumbs(product) + "</div>" +
      "</div>" +
      '<div class="product__details">' +
        '<h2 class="product__title">' + escapeHtml(product.name) + "</h2>" +
        '<span class="price">' + formatPrice(product.price) + "</span>" +
        '<p class="product__description">' + escapeHtml(product.description) + "</p>" +
        '<ul class="facts">' +
          "<li><b>Срок:</b> под заказ, " + product.delivery + "</li>" +
          "<li><b>Доставка:</b> из Китая по Казахстану</li>" +
          "<li><b>Подходит:</b> " + describeCompatibility(product) + "</li>" +
        "</ul>" +
        '<a class="btn btn--whatsapp" target="_blank" rel="noopener" href="' + buildWhatsAppLink(whatsappText) + '">' +
          "Заказать в WhatsApp" +
        "</a>" +
        '<form class="order-form" id="orderForm">' +
          '<input class="input" name="name" placeholder="Ваше имя" required autocomplete="name">' +
          '<input class="input" name="phone" type="tel" placeholder="Телефон" required autocomplete="tel">' +
          '<input class="input" name="city" placeholder="Город" required autocomplete="address-level2">' +
          '<button class="btn btn--red" type="submit">Оформить заказ на сайте</button>' +
          '<span class="order-form__note">После оплаты заказ автоматически придёт в Telegram и таблицу.</span>' +
        "</form>" +
      "</div>" +
    "</div>";
}

function openProduct(productId) {
  modalState.product = allProducts.find((p) => p.id === productId);
  modalState.photoIndex = 0;
  renderProductModal();
  els.modal.showModal();
}

/**
 * Оформление заказа: запись в базу.
 * Дальше по плану: уведомление в Telegram → запись в таблицу → ссылка на оплату.
 */
async function submitOrder(form) {
  const product = modalState.product;
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;

  let order;
  try {
    order = await Store.createOrder({
      productId: product.id,
      name: form.name.value.trim(),
      phone: form.phone.value.trim(),
      city: form.city.value.trim(),
    });
  } catch (error) {
    button.disabled = false;
    alert("Не удалось отправить заказ. Попробуйте ещё раз или напишите нам в WhatsApp.");
    return;
  }

  const box = document.createElement("div");
  box.className = "order-success";

  const title = document.createElement("b");
  title.textContent = "Заказ " + order.number + " принят";

  // textContent, а не innerHTML: данные клиента нельзя вставлять как HTML
  const text = document.createElement("div");
  text.textContent =
    form.name.value + ", " + form.city.value + ". Мы свяжемся по номеру " + form.phone.value +
    ". В рабочей версии здесь будет ссылка на оплату.";

  box.append(title, text);
  form.replaceWith(box);
}


/* 6. Обработчики событий -------------------------------------------------- */

function onBrandChange() {
  filters.brand = els.brandSelect.value;
  filters.model = "";

  if (filters.brand) {
    els.modelSelect.disabled = false;
    els.modelSelect.innerHTML = buildOptions(cars[filters.brand], "Любая");
  } else {
    els.modelSelect.disabled = true;
    els.modelSelect.innerHTML = buildOptions([], "Сначала выберите марку");
  }

  renderCatalog();
}

function onModelChange() {
  filters.model = els.modelSelect.value;
  renderCatalog();
}

function onSearchInput() {
  filters.search = els.searchInput.value;
  renderCatalog();
}

function onChipClick(event) {
  const chip = event.target.closest(".chip");
  if (!chip) return;

  filters.category = chip.dataset.category;
  renderCategoryChips();
  renderCatalog();
}

function onGridClick(event) {
  const card = event.target.closest(".card");
  if (card) openProduct(Number(card.dataset.id));
}

function onModalClick(event) {
  // клик по затемнённому фону закрывает окно
  if (event.target === els.modal) {
    els.modal.close();
    return;
  }

  // переключение мини-фото
  const thumb = event.target.closest(".thumb");
  if (thumb) {
    modalState.photoIndex = Number(thumb.dataset.photo);
    renderProductModal();
  }
}

function onModalSubmit(event) {
  if (event.target.id !== "orderForm") return;
  event.preventDefault();
  submitOrder(event.target);
}

function bindEvents() {
  els.brandSelect.addEventListener("change", onBrandChange);
  els.modelSelect.addEventListener("change", onModelChange);
  els.searchInput.addEventListener("input", onSearchInput);
  els.categoryChips.addEventListener("click", onChipClick);
  els.productGrid.addEventListener("click", onGridClick);
  els.modal.addEventListener("click", onModalClick);
  els.modal.addEventListener("submit", onModalSubmit);
  els.modalClose.addEventListener("click", () => els.modal.close());
}


/* 7. Запуск --------------------------------------------------------------- */

async function init() {
  // Все кнопки WhatsApp без готового текста ведут в общий чат
  const generalLink = buildWhatsAppLink("Здравствуйте! Хочу подобрать запчасти.");
  document.querySelectorAll("[data-whatsapp]").forEach((link) => {
    link.href = generalLink;
  });

  renderCategoryChips();
  bindEvents();

  els.productGrid.innerHTML = '<div class="empty">Загружаем каталог…</div>';

  try {
    if (isSupabaseConfigured()) {
      [allProducts, cars] = await Promise.all([Store.getProducts(), Store.getCars()]);
    } else {
      // Пока база не подключена, показываем демо-данные, чтобы можно было оценить дизайн
      allProducts = PRODUCTS;
      cars = CARS;
    }
  } catch (error) {
    els.productGrid.innerHTML =
      '<div class="empty">Не удалось загрузить каталог. Обновите страницу или напишите нам в WhatsApp.</div>';
    return;
  }

  els.brandSelect.innerHTML = buildOptions(Object.keys(cars), "Любая");
  els.modelSelect.innerHTML = buildOptions([], "Сначала выберите марку");

  renderCatalog();
}

init();
