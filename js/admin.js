/* ==========================================================================
   Логика админки.
   Зависит от js/data.js, js/utils.js и js/store.js.

   Структура файла:
   1. Элементы и состояние
   2. Вход и выход
   3. Заказы
   4. Товары
   5. Форма товара и загрузка фото
   6. Марки и модели
   7. Вкладки и запуск
   ========================================================================== */


/* 1. Элементы и состояние ------------------------------------------------- */

const els = {
  configNotice: document.getElementById("configNotice"),
  loginPanel: document.getElementById("loginPanel"),
  loginForm: document.getElementById("loginForm"),
  loginError: document.getElementById("loginError"),
  logoutBtn: document.getElementById("logoutBtn"),
  adminApp: document.getElementById("adminApp"),
  tabs: document.getElementById("adminTabs"),
  ordersPanel: document.getElementById("ordersPanel"),
  ordersBody: document.getElementById("ordersBody"),
  ordersEmpty: document.getElementById("ordersEmpty"),
  refreshOrdersBtn: document.getElementById("refreshOrdersBtn"),
  productsPanel: document.getElementById("productsPanel"),
  productsBody: document.getElementById("productsBody"),
  addProductBtn: document.getElementById("addProductBtn"),
  importDemoBtn: document.getElementById("importDemoBtn"),
  deleteSelectedBtn: document.getElementById("deleteSelectedBtn"),
  selectedCount: document.getElementById("selectedCount"),
  selectAll: document.getElementById("selectAll"),
  carsPanel: document.getElementById("carsPanel"),
  brandForm: document.getElementById("brandForm"),
  brandsList: document.getElementById("brandsList"),
  compatField: document.getElementById("compatField"),
  compatPicker: document.getElementById("compatPicker"),
  dialog: document.getElementById("productDialog"),
  form: document.getElementById("productForm"),
  formTitle: document.getElementById("productFormTitle"),
  formError: document.getElementById("formError"),
  saveBtn: document.getElementById("saveProductBtn"),
  cancelBtn: document.getElementById("cancelProductBtn"),
  categorySelect: document.getElementById("categorySelect"),
  photoInput: document.getElementById("photoInput"),
  photoStatus: document.getElementById("photoStatus"),
};

/** Загруженные товары: из них берём данные при редактировании */
let products = [];

/** Марки с моделями: из них строятся вкладка «Марки и модели» и выбор авто в товаре */
let brands = [];

/** Цвета заглушки для товаров без фото */
const DEFAULT_COLORS = ["#e4160b", "#1a1a1f"];

/** Фото сжимаем до этой стороны в пикселях: фото с телефона весят 5 МБ и тормозят сайт */
const MAX_PHOTO_SIZE = 1600;


/* 2. Вход и выход --------------------------------------------------------- */

function showError(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function showLogin() {
  els.loginPanel.hidden = false;
  els.adminApp.hidden = true;
  els.logoutBtn.hidden = true;
}

async function showAdmin() {
  els.loginPanel.hidden = true;
  els.adminApp.hidden = false;
  els.logoutBtn.hidden = false;

  await Promise.all([loadOrders(), loadProducts(), loadBrands()]);
}

async function onLogin(event) {
  event.preventDefault();
  showError(els.loginError, "");

  const form = els.loginForm;
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;

  try {
    await Store.signIn(form.email.value.trim(), form.password.value);

    if (!(await Store.isAdmin())) {
      await Store.signOut();
      showError(els.loginError, "У этого аккаунта нет доступа к админке.");
      return;
    }

    form.reset();
    await showAdmin();
  } catch (error) {
    showError(els.loginError, "Неверная почта или пароль.");
  } finally {
    button.disabled = false;
  }
}

async function onLogout() {
  await Store.signOut();
  showLogin();
}


/* 3. Заказы --------------------------------------------------------------- */

function renderStatusSelect(order) {
  const options = Store.STATUSES.map((status) => {
    const selected = status.value === order.status ? " selected" : "";
    return '<option value="' + status.value + '"' + selected + ">" + status.label + "</option>";
  }).join("");

  return '<select data-order="' + escapeHtml(order.number) + '" aria-label="Статус заказа">' + options + "</select>";
}

function renderOrderRow(order) {
  const date = new Date(order.createdAt).toLocaleString("ru-RU");
  const customer = order.customer;

  return (
    "<tr>" +
      "<td><b>" + escapeHtml(order.number) + "</b><small>" + date + "</small></td>" +
      "<td>" +
        escapeHtml(customer.name) +
        '<small><a href="tel:' + escapeHtml(customer.phone) + '">' + escapeHtml(customer.phone) + "</a></small>" +
        "<small>" + escapeHtml(customer.city) + "</small>" +
      "</td>" +
      "<td>" + escapeHtml(order.productName) + "<small>" + formatPrice(order.price) + "</small></td>" +
      "<td>" + renderStatusSelect(order) + "</td>" +
    "</tr>"
  );
}

async function loadOrders() {
  try {
    const orders = await Store.getOrders();
    els.ordersBody.innerHTML = orders.map(renderOrderRow).join("");
    els.ordersEmpty.hidden = orders.length > 0;
  } catch (error) {
    console.error(error);
    alert("Не удалось загрузить заказы.\n\nПричина: " + (error.message || error));
  }
}

async function onOrderStatusChange(event) {
  const select = event.target.closest("select[data-order]");
  if (!select) return;

  select.disabled = true;
  try {
    await Store.updateOrderStatus(select.dataset.order, select.value);
  } catch (error) {
    alert("Не удалось сменить статус. Попробуйте ещё раз.");
    await loadOrders(); // вернуть актуальное значение
  } finally {
    select.disabled = false;
  }
}


/* 4. Товары --------------------------------------------------------------- */

function renderProductRow(product) {
  return (
    "<tr>" +
      '<td class="col-check"><input type="checkbox" data-select="' + product.id + '" aria-label="Выбрать товар"></td>' +
      "<td>" + escapeHtml(product.name) + "</td>" +
      "<td>" + escapeHtml(product.category) + "</td>" +
      "<td>" + formatPrice(product.price) + "</td>" +
      '<td><div class="actions">' +
        '<button class="btn btn--outline btn--small" data-action="edit" data-id="' + product.id + '">Изменить</button>' +
        '<button class="btn btn--danger btn--small" data-action="delete" data-id="' + product.id + '">Удалить</button>' +
      "</div></td>" +
    "</tr>"
  );
}

async function loadProducts() {
  try {
    products = await Store.getProducts();
    els.productsBody.innerHTML = products.map(renderProductRow).join("");
    // кнопка демо-товаров нужна только пока каталог пустой
    els.importDemoBtn.hidden = products.length > 0;
    updateSelectionUi();
  } catch (error) {
    console.error(error);
    alert("Не удалось загрузить товары.\n\nПричина: " + (error.message || error));
  }
}

async function onProductsClick(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = Number(button.dataset.id);

  if (button.dataset.action === "edit") {
    openProductForm(products.find((item) => item.id === id));
    return;
  }

  if (button.dataset.action === "delete" && confirm("Удалить товар?")) {
    try {
      await Store.deleteProduct(id);
      await loadProducts();
    } catch (error) {
      alert("Не удалось удалить товар.");
    }
  }
}

/** id всех отмеченных товаров */
function getSelectedIds() {
  const boxes = els.productsBody.querySelectorAll("input[data-select]:checked");
  return Array.from(boxes).map((box) => Number(box.dataset.select));
}

/** Обновляет счётчик, кнопку «Удалить выбранные» и галочку «выбрать все» */
function updateSelectionUi() {
  const selected = getSelectedIds().length;
  const total = els.productsBody.querySelectorAll("input[data-select]").length;

  els.selectedCount.textContent = selected;
  els.deleteSelectedBtn.hidden = selected === 0;

  els.selectAll.checked = total > 0 && selected === total;
  els.selectAll.indeterminate = selected > 0 && selected < total; // «часть выбрана»
}

function onProductSelectChange(event) {
  if (event.target.matches("input[data-select]")) updateSelectionUi();
}

function onSelectAllChange() {
  els.productsBody.querySelectorAll("input[data-select]").forEach((box) => {
    box.checked = els.selectAll.checked;
  });
  updateSelectionUi();
}

async function onDeleteSelected() {
  const ids = getSelectedIds();
  if (!ids.length) return;

  if (!confirm("Удалить выбранные товары: " + ids.length + " шт.? Это нельзя отменить.")) return;

  els.deleteSelectedBtn.disabled = true;
  try {
    await Store.deleteProducts(ids);
    await loadProducts();
  } catch (error) {
    console.error(error);
    alert("Не удалось удалить товары.\n\nПричина: " + (error.message || error));
  } finally {
    els.deleteSelectedBtn.disabled = false;
  }
}

async function onImportDemo() {
  els.importDemoBtn.disabled = true;
  try {
    await Store.importDemoProducts();
    await loadProducts();
  } catch (error) {
    alert("Не удалось загрузить демо-товары.");
  } finally {
    els.importDemoBtn.disabled = false;
  }
}


/* 5. Форма товара и загрузка фото ----------------------------------------- */

/**
 * Рисует список марок с галочками.
 * selected — совместимость товара: [{ brand }, { brand, model }]
 */
function renderCompatPicker(selected) {
  if (!brands.length) {
    els.compatPicker.innerHTML =
      '<span class="field__hint">Сначала добавьте марки на вкладке «Марки и модели».</span>';
    return;
  }

  const isChecked = (brand, model) =>
    selected.some((car) => car.brand === brand && (car.model || "") === model);

  const checkbox = (brand, model, label) =>
    '<label class="check"><input type="checkbox"' +
    ' data-brand="' + escapeHtml(brand) + '" data-model="' + escapeHtml(model) + '"' +
    (isChecked(brand, model) ? " checked" : "") + ">" + label + "</label>";

  els.compatPicker.innerHTML = brands
    .map((brand) => {
      const models = brand.models
        .map((model) => checkbox(brand.name, model.name, escapeHtml(model.name)))
        .join("");

      return (
        '<fieldset class="compat__brand">' +
          "<legend>" + escapeHtml(brand.name) + "</legend>" +
          checkbox(brand.name, "", "<b>Все модели</b>") +
          models +
        "</fieldset>"
      );
    })
    .join("");
}

/** Собирает отмеченные галочки обратно в список [{ brand }, { brand, model }] */
function readCompatPicker() {
  const selected = [];

  els.compatPicker.querySelectorAll("input:checked").forEach((box) => {
    const car = { brand: box.dataset.brand };
    if (box.dataset.model) car.model = box.dataset.model;
    selected.push(car);
  });

  return selected;
}

/** Если товар подходит ко всем авто, выбор конкретных марок не нужен */
function updateCompatVisibility() {
  els.compatField.hidden = els.form.universal.checked;
}

/** Заполняет форму. Без аргумента открывает пустую форму нового товара */
function openProductForm(product) {
  const data = product || { category: CATEGORIES[0] };

  els.formTitle.textContent = product ? "Редактирование товара" : "Новый товар";
  showError(els.formError, "");
  els.photoStatus.textContent = "";

  els.form.reset();
  els.form.id.value = data.id || "";
  els.form.name.value = data.name || "";
  els.form.category.value = data.category;
  els.form.price.value = data.price || "";
  els.form.delivery.value = data.delivery || "";
  els.form.description.value = data.description || "";
  els.form.universal.checked = Boolean(data.universal);
  renderCompatPicker(data.compat || []);
  updateCompatVisibility();
  els.form.images.value = (data.images || []).join("\n");

  els.dialog.showModal();
}

async function onProductSubmit(event) {
  event.preventDefault();
  showError(els.formError, "");

  const form = els.form;
  const id = Number(form.id.value);
  const existing = id ? products.find((item) => item.id === id) : null;

  els.saveBtn.disabled = true;
  try {
    await Store.saveProduct({
      id: id || undefined,
      name: form.name.value.trim(),
      category: form.category.value,
      price: Number(form.price.value),
      delivery: form.delivery.value.trim(),
      description: form.description.value.trim(),
      universal: form.universal.checked,
      compat: form.universal.checked ? [] : readCompatPicker(),
      images: form.images.value.split("\n").map((line) => line.trim()).filter(Boolean),
      colors: existing ? existing.colors : DEFAULT_COLORS,
    });

    els.dialog.close();
    await loadProducts();
  } catch (error) {
    showError(els.formError, "Не удалось сохранить товар. Проверьте поля и попробуйте ещё раз.");
  } finally {
    els.saveBtn.disabled = false;
  }
}

/** Уменьшает фото и превращает его в JPEG */
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);

    image.onload = () => {
      const scale = Math.min(1, MAX_PHOTO_SIZE / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);

      URL.revokeObjectURL(url);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Не удалось сжать фото"))),
        "image/jpeg",
        0.85
      );
    };

    image.onerror = () => reject(new Error("Файл не похож на картинку"));
    image.src = url;
  });
}

/** Загружает выбранные фото и дописывает их ссылки в поле формы */
async function onPhotosSelected() {
  const files = Array.from(els.photoInput.files);
  if (!files.length) return;

  els.saveBtn.disabled = true;
  const urls = [];

  try {
    for (let i = 0; i < files.length; i++) {
      els.photoStatus.textContent = "Загружаем фото " + (i + 1) + " из " + files.length + "…";
      const blob = await compressImage(files[i]);
      urls.push(await Store.uploadImage(blob));
    }

    const field = els.form.images;
    field.value = (field.value.trim() ? field.value.trim() + "\n" : "") + urls.join("\n");
    els.photoStatus.textContent = "Загружено фото: " + urls.length + ". Не забудьте нажать «Сохранить».";
  } catch (error) {
    els.photoStatus.textContent = "Не удалось загрузить фото. Попробуйте ещё раз.";
  } finally {
    els.photoInput.value = "";
    els.saveBtn.disabled = false;
  }
}


/* 6. Марки и модели ------------------------------------------------------- */

async function loadBrands() {
  try {
    brands = await Store.getCarBrands();
    renderBrands();
  } catch (error) {
    console.error(error);
    alert("Не удалось загрузить марки.\n\nПричина: " + (error.message || error));
  }
}

function renderBrandCard(brand) {
  const models = brand.models
    .map(
      (model) =>
        '<span class="tag">' + escapeHtml(model.name) +
        '<button type="button" class="tag__remove" data-action="delete-model" data-id="' + model.id + '"' +
        ' aria-label="Удалить модель ' + escapeHtml(model.name) + '">✕</button></span>'
    )
    .join("");

  return (
    '<div class="brand">' +
      '<div class="brand__head">' +
        '<h3 class="brand__name">' + escapeHtml(brand.name) + "</h3>" +
        '<button class="btn btn--danger btn--small" data-action="delete-brand" data-id="' + brand.id + '">Удалить марку</button>' +
      "</div>" +
      '<div class="brand__models">' + (models || '<span class="field__hint">Моделей пока нет</span>') + "</div>" +
      '<form class="inline-form" data-brand-id="' + brand.id + '">' +
        '<input class="input" name="model" placeholder="Новая модель" required maxlength="60" aria-label="Название модели">' +
        '<button class="btn btn--outline btn--small" type="submit">Добавить модель</button>' +
      "</form>" +
    "</div>"
  );
}

function renderBrands() {
  els.brandsList.innerHTML = brands.length
    ? brands.map(renderBrandCard).join("")
    : '<p class="empty">Марок пока нет. Добавьте первую.</p>';
}

/** Понятное сообщение об ошибке: отдельно про повтор названия */
function describeCarError(error, what) {
  if (error && error.code === "23505") return "Такая " + what + " уже есть.";
  return "Не удалось сохранить.\n\nПричина: " + ((error && error.message) || error);
}

async function onBrandFormSubmit(event) {
  event.preventDefault();

  const input = els.brandForm.brand;
  const name = input.value.trim();
  if (!name) return;

  try {
    await Store.addBrand(name);
    input.value = "";
    await loadBrands();
  } catch (error) {
    alert(describeCarError(error, "марка"));
  }
}

async function onModelFormSubmit(event) {
  const form = event.target.closest("form[data-brand-id]");
  if (!form) return;
  event.preventDefault();

  const name = form.model.value.trim();
  if (!name) return;

  try {
    await Store.addModel(Number(form.dataset.brandId), name);
    await loadBrands();
  } catch (error) {
    alert(describeCarError(error, "модель"));
  }
}

async function onBrandsClick(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = Number(button.dataset.id);

  try {
    if (button.dataset.action === "delete-brand") {
      const brand = brands.find((item) => item.id === id);
      const question =
        "Удалить марку " + brand.name + " и все её модели?\n\n" +
        "Товары, привязанные к этой марке, перестанут подходить к ней в подборе по авто.";
      if (!confirm(question)) return;
      await Store.deleteBrand(id);
    }

    if (button.dataset.action === "delete-model") {
      if (!confirm("Удалить эту модель?")) return;
      await Store.deleteModel(id);
    }

    await loadBrands();
  } catch (error) {
    console.error(error);
    alert("Не удалось удалить.\n\nПричина: " + (error.message || error));
  }
}


/* 7. Вкладки и запуск ----------------------------------------------------- */

function showTab(name) {
  els.ordersPanel.hidden = name !== "orders";
  els.productsPanel.hidden = name !== "products";
  els.carsPanel.hidden = name !== "cars";

  els.tabs.querySelectorAll(".chip").forEach((chip) => {
    chip.setAttribute("aria-pressed", String(chip.dataset.tab === name));
  });
}

function onTabClick(event) {
  const chip = event.target.closest(".chip");
  if (!chip) return;

  showTab(chip.dataset.tab);
  if (chip.dataset.tab === "orders") loadOrders(); // вдруг появились новые заказы
}

function bindEvents() {
  els.loginForm.addEventListener("submit", onLogin);
  els.logoutBtn.addEventListener("click", onLogout);
  els.tabs.addEventListener("click", onTabClick);
  els.refreshOrdersBtn.addEventListener("click", loadOrders);
  els.ordersBody.addEventListener("change", onOrderStatusChange);
  els.productsBody.addEventListener("click", onProductsClick);
  els.addProductBtn.addEventListener("click", () => openProductForm());
  els.importDemoBtn.addEventListener("click", onImportDemo);
  els.productsBody.addEventListener("change", onProductSelectChange);
  els.selectAll.addEventListener("change", onSelectAllChange);
  els.brandForm.addEventListener("submit", onBrandFormSubmit);
  els.brandsList.addEventListener("submit", onModelFormSubmit);
  els.brandsList.addEventListener("click", onBrandsClick);
  els.form.universal.addEventListener("change", updateCompatVisibility);
  els.deleteSelectedBtn.addEventListener("click", onDeleteSelected);
  els.form.addEventListener("submit", onProductSubmit);
  els.photoInput.addEventListener("change", onPhotosSelected);
  els.cancelBtn.addEventListener("click", () => els.dialog.close());
}

async function init() {
  els.categorySelect.innerHTML = CATEGORIES.map((c) => "<option>" + c + "</option>").join("");
  bindEvents();

  if (!isSupabaseConfigured()) {
    els.configNotice.hidden = false;
    return;
  }

  // Если человек уже входил раньше, сессия сохранилась, и логин не нужен
  try {
    if (await Store.isAdmin()) {
      await showAdmin();
      return;
    }
  } catch (error) {
    // сессии нет или она устарела: показываем форму входа
  }

  showLogin();
}

init();
