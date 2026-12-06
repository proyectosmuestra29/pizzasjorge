// =====================================================
// 1. CONFIGURACIÓN (EDITA AQUÍ)
// =====================================================
const CONFIG = {
  telefono: "6621015611",       // 52 + 1 + 10 dígitos (cambiar por el real)
  nombre: "La Pizzería",
  tiempoEstimado: "45 - 60 min",
  zonas: [
    { id: "centro", nombre: "Centro", costo: 0 },
    { id: "norte",  nombre: "Norte / Poniente",  costo: 60 },
    { id: "sur",    nombre: "Sur",   costo: 0 }
  ],
  pagos: ["Efectivo al recibir", "Transferencia bancaria", "Tarjeta (llevar terminal)"]
};

const TAMANOS = [
  { id: "chica",  nombre: "Chica",  medida: "30 cm",      precio: 110 },
  { id: "grande", nombre: "Grande", medida: "40 cm",      precio: 140 },
  { id: "jumbo",  nombre: "Jumbo",  medida: "47 × 35 cm", precio: 210 }
];

const MENU_PIZZAS = [
  { id: "pepperoni", nombre: "Pepperoni", tag: "Clásica",
    ingredientes: "Queso mozzarella y abundante pepperoni dorado.",
    imagen: "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80" },
  { id: "carnes-frias", nombre: "Carnes Frías", tag: "⭐ La más pedida",
    ingredientes: "Queso, jamón, tocino crujiente y salchicha.",
    imagen: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80" },
  { id: "hawaiana", nombre: "Hawaiana", tag: "Dulce y salada",
    ingredientes: "Queso, jamón, piña dulce y cereza.",
    imagen: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80" },
  { id: "mexicana", nombre: "Mexicana", tag: "🌶️ Con picante",
    ingredientes: "Queso, chorizo, jalapeño, cebolla y frijol.",
    imagen: "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?auto=format&fit=crop&w=800&q=80" },
  { id: "italiana", nombre: "Italiana", tag: "Especialidad",
    ingredientes: "Queso, jamón, pimientos, aceitunas negras y cebolla.",
    imagen: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80" }
];

// =====================================================
// 2. UTILIDADES Y ESTADO
// =====================================================
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const money = n => "$" + Number(n).toLocaleString("es-MX");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

let cart = load("pizzeria_cart_v3", []);   // [{key, nombre, sizeId, sizeNombre, medida, precio, qty}]
let cliente = load("pizzeria_cliente_v3", {});
let fulfillment = "domicilio";

let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 1800);
}

// =====================================================
// 3. MENÚ
// =====================================================
function qtyInCart(pizzaId, sizeId) {
  const it = cart.find(i => i.key === pizzaId + "|" + sizeId);
  return it ? it.qty : 0;
}

function renderMenu() {
  $("#sizes-legend").innerHTML = TAMANOS.map(t =>
    `<span><b>${t.nombre}</b> ${t.medida}</span>`).join("");

  $("#pizza-grid").innerHTML = MENU_PIZZAS.map(p => `
    <article class="pizza-card">
      <div class="pizza-img">
        <img src="${p.imagen}" alt="Pizza ${esc(p.nombre)}" loading="lazy" onerror="this.remove()">
        <span class="pizza-tag">${esc(p.tag)}</span>
      </div>
      <div class="pizza-body">
        <h3>${esc(p.nombre)}</h3>
        <p>${esc(p.ingredientes)}</p>
        <div class="size-btns">
          ${TAMANOS.map(t => {
            const q = qtyInCart(p.id, t.id);
            return `<button class="size-btn ${q ? "has" : ""}" data-pizza="${p.id}" data-size="${t.id}" aria-label="Agregar ${esc(p.nombre)} ${t.nombre} por ${t.precio} pesos">
              ${q ? `<i class="size-count">${q}</i>` : ""}
              <span class="sb-name">${t.nombre}</span>
              <span class="sb-price">${money(t.precio)}</span>
            </button>`;
          }).join("")}
        </div>
      </div>
    </article>
  `).join("");
}

function addPizza(pizzaId, sizeId) {
  const p = MENU_PIZZAS.find(x => x.id === pizzaId);
  const t = TAMANOS.find(x => x.id === sizeId);
  const key = p.id + "|" + t.id;
  const ex = cart.find(i => i.key === key);
  if (ex) ex.qty++;
  else cart.push({ key, nombre: p.nombre, sizeNombre: t.nombre, medida: t.medida, precio: t.precio, qty: 1 });
  persist();
  bump();
  toast(`✓ ${p.nombre} ${t.nombre} agregada`);
}

// =====================================================
// 4. CARRITO
// =====================================================
const subtotal = () => cart.reduce((a, i) => a + i.precio * i.qty, 0);
const zonaActual = () => CONFIG.zonas.find(z => z.id === $("#cust-zone").value) || null;

function shipping() {
  if (fulfillment === "recoger") return 0;
  const z = zonaActual();
  return z ? z.costo : null;
}

function persist() {
  save("pizzeria_cart_v3", cart);
  renderMenu();
  renderCart();
  updateBadges();
}

function updateBadges() {
  const n = cart.reduce((a, i) => a + i.qty, 0);
  $("#nav-badge").textContent = n;
  $("#float-count").textContent = n;
  $("#float-total").textContent = money(subtotal());
  const open = !$("#cart-drawer").classList.contains("hidden");
  $("#floating-bar").classList.toggle("hidden", n === 0 || open);
}

function bump() {
  const b = $("#nav-badge");
  b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
}

function renderCart() {
  const list = $("#cart-items-container");
  const form = $("#checkout-form");
  const foot = $("#cart-footer");

  if (!cart.length) {
    list.innerHTML = `
      <div class="empty">
        <p class="empty-emoji">🍕</p>
        <p><b>Tu pedido está vacío</b></p>
        <p class="empty-sub">Elige una pizza del menú</p>
        <button type="button" class="btn-main small" id="btn-go-menu">Ver el menú</button>
      </div>`;
    form.classList.add("hidden");
    foot.classList.add("hidden");
    return;
  }
  form.classList.remove("hidden");
  foot.classList.remove("hidden");

  list.innerHTML = cart.map((it, i) => `
    <div class="cart-item">
      <div>
        <div class="ci-title">${esc(it.nombre)}</div>
        <div class="ci-sub">${esc(it.sizeNombre)} · ${esc(it.medida)}</div>
        <div class="ci-price">${money(it.precio * it.qty)}</div>
      </div>
      <div class="qty">
        <button data-act="minus" data-idx="${i}" aria-label="Quitar uno">−</button>
        <span>${it.qty}</span>
        <button data-act="plus" data-idx="${i}" aria-label="Agregar uno">+</button>
      </div>
    </div>`).join("");

  renderTotals();
}

function renderTotals() {
  const sub = subtotal();
  const ship = shipping();
  $("#cart-subtotal").textContent = money(sub);
  $("#cart-shipping").textContent = ship === null ? "Elige tu zona" : ship === 0 ? "Gratis" : money(ship);
  $("#cart-total").textContent = money(sub + (ship || 0));
}

let locked = false;
function openCart() {
  $("#cart-drawer").classList.remove("hidden");
  document.body.style.overflow = "hidden";
  renderCart();
  updateBadges();
}
function closeCart() {
  $("#cart-drawer").classList.add("hidden");
  document.body.style.overflow = "";
  updateBadges();
}

// =====================================================
// 5. FORMULARIO Y WHATSAPP
// =====================================================
function setFulfillment(t) {
  fulfillment = t;
  $$("#f-type button").forEach(b => b.classList.toggle("active", b.dataset.type === t));
  $("#delivery-fields").classList.toggle("hidden", t !== "domicilio");
  renderTotals();
}

function setError(id, msg) {
  $("#err-" + id).textContent = msg || "";
  $("#cust-" + id).classList.toggle("invalid", !!msg);
}

function validate() {
  ["name", "zone", "address"].forEach(id => setError(id, ""));
  let first = null;
  const fail = (id, msg) => { setError(id, msg); if (!first) first = $("#cust-" + id); };
  if (!$("#cust-name").value.trim()) fail("name", "Escribe tu nombre");
  if (fulfillment === "domicilio") {
    if (!$("#cust-zone").value) fail("zone", "Elige tu zona");
    if (!$("#cust-address").value.trim()) fail("address", "Escribe tu dirección");
  }
  if (first) {
    first.scrollIntoView({ behavior: "smooth", block: "center" });
    first.focus({ preventScroll: true });
    return false;
  }
  return true;
}

function sendWhatsAppOrder() {
  if (!cart.length || !validate()) return;

  const name = $("#cust-name").value.trim();
  const address = $("#cust-address").value.trim();
  const payment = $("#cust-payment").value;
  const comments = $("#cust-comments").value.trim();
  const sub = subtotal();
  const ship = shipping() || 0;
  const zona = zonaActual();

  save("pizzeria_cliente_v3", { name, address, zone: $("#cust-zone").value, payment, type: fulfillment });

  let m = `🍕 *NUEVO PEDIDO - ${CONFIG.nombre.toUpperCase()}*\n\n`;
  m += `*Cliente:* ${name}\n`;
  if (fulfillment === "domicilio") {
    m += `*Entrega:* A domicilio (${zona.nombre})\n*Dirección:* ${address}\n`;
  } else {
    m += `*Entrega:* Paso a recoger\n`;
  }
  m += `*Pago:* ${payment}\n\n*PEDIDO:*\n`;
  cart.forEach(i => {
    m += `• ${i.qty}x ${i.nombre} (${i.sizeNombre} ${i.medida}) - ${money(i.precio * i.qty)}\n`;
  });
  if (comments) m += `\n*Comentarios:* ${comments}\n`;
  m += `\n*Subtotal:* ${money(sub)}`;
  m += `\n*Envío:* ${fulfillment === "recoger" ? "Recoge en casa" : money(ship)}`;
  m += `\n*TOTAL A PAGAR: ${money(sub + ship)}*`;

  window.open(`https://wa.me/${CONFIG.telefono}?text=${encodeURIComponent(m)}`, "_blank");
}

// =====================================================
// 6. EVENTOS Y ARRANQUE
// =====================================================
function init() {
  $("#hero-from").textContent = money(Math.min(...TAMANOS.map(t => t.precio)));
  $("#eta-text").textContent = CONFIG.tiempoEstimado;
  $("#footer-wa").href = `https://wa.me/${CONFIG.telefono}`;
  $("#cust-zone").innerHTML = `<option value="">Elige tu zona…</option>` +
    CONFIG.zonas.map(z => `<option value="${z.id}">${esc(z.nombre)} (+${money(z.costo)})</option>`).join("");
  $("#cust-payment").innerHTML = CONFIG.pagos.map(p => `<option>${esc(p)}</option>`).join("");

  if (cliente.name) $("#cust-name").value = cliente.name;
  if (cliente.address) $("#cust-address").value = cliente.address;
  if (cliente.zone) $("#cust-zone").value = cliente.zone;
  if (cliente.payment) $("#cust-payment").value = cliente.payment;
  if (cliente.type) setFulfillment(cliente.type);

  renderMenu();
  renderCart();
  updateBadges();

  $("#pizza-grid").addEventListener("click", e => {
    const b = e.target.closest(".size-btn");
    if (b) addPizza(b.dataset.pizza, b.dataset.size);
  });
  $("#btn-open-cart").addEventListener("click", openCart);
  $("#btn-float-cart").addEventListener("click", openCart);
  $("#btn-close-cart").addEventListener("click", closeCart);
  $("#cart-drawer").addEventListener("click", e => { if (e.target.id === "cart-drawer") closeCart(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeCart(); });

  $("#cart-items-container").addEventListener("click", e => {
    const b = e.target.closest("[data-act]");
    if (b) {
      const i = Number(b.dataset.idx);
      cart[i].qty += b.dataset.act === "plus" ? 1 : -1;
      if (cart[i].qty <= 0) cart.splice(i, 1);
      persist();
    } else if (e.target.id === "btn-go-menu") {
      closeCart();
      $("#menu").scrollIntoView({ behavior: "smooth" });
    }
  });

  $("#f-type").addEventListener("click", e => {
    const b = e.target.closest("[data-type]");
    if (b) setFulfillment(b.dataset.type);
  });
  $("#cust-zone").addEventListener("change", () => { setError("zone", ""); renderTotals(); });
  $("#cust-name").addEventListener("input", () => setError("name", ""));
  $("#cust-address").addEventListener("input", () => setError("address", ""));
  $("#checkout-form").addEventListener("submit", e => e.preventDefault());
  $("#btn-send-whatsapp").addEventListener("click", sendWhatsAppOrder);
  $("#btn-clear-cart").addEventListener("click", () => {
    if (confirm("¿Vaciar todo tu pedido?")) { cart = []; persist(); }
  });
}

init();
