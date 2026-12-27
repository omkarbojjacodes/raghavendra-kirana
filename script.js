
/* Raghavendra Online Store — Supabase storefront + Customer Authentication */

const SHOP_WHATSAPP_NUMBER = "919182368811";
const SUPABASE_URL = "https://qmpvfwdinfhfzpughsam.supabase.co";
const SUPABASE_KEY = "sb_publishable_u8og4u_4MLem7eefRXDcBA_YJZiniAG";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let products = [];
let categories = [];
let language = "en";
let activeCategory = "All";
let cart = {};
let activeProductId = null;
let currentUser = null;
let authMode = "login";

const $ = id => document.getElementById(id);
const t = (en, te) => language === "te" ? te : en;

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[c]));
}

function categoryName(product) {
  return product.categories?.name ||
    categories.find(c => c.id === product.category_id)?.name ||
    t("Products", "ఉత్పత్తులు");
}

/* =========================================
   CUSTOMER AUTHENTICATION
========================================= */

function setupCustomerAuth() {
  const actions = document.querySelector(".header-actions");
  if (!actions || $("customerAuthButton")) return;

  const button = document.createElement("button");
  button.id = "customerAuthButton";
  button.className = "language-toggle";
  button.type = "button";
  button.textContent = "Login";
  button.style.marginRight = "8px";
  actions.prepend(button);

  const panel = document.createElement("div");
  panel.id = "customerAuthPanel";
  panel.hidden = true;
  panel.style.cssText = `
    position:fixed;
    inset:0;
    z-index:10000;
    background:rgba(0,0,0,.68);
    display:flex;
    align-items:center;
    justify-content:center;
    padding:20px;
  `;

  panel.innerHTML = `
    <section style="
      background:#fff;
      color:#171717;
      padding:24px;
      width:100%;
      max-width:390px;
      border-radius:12px;
      max-height:90vh;
      overflow:auto;
      box-sizing:border-box;
    ">
      <div style="
        display:flex;
        justify-content:space-between;
        align-items:center;
        margin-bottom:20px;
      ">
        <h2 id="authHeading">Customer Login</h2>
        <button id="authClose" type="button"
          aria-label="Close">✕</button>
      </div>

      <form id="customerAuthForm">
        <label for="authName" id="authNameLabel" hidden>
          Full name
        </label>
        <input id="authName"
          type="text"
          placeholder="Full name"
          autocomplete="name"
          hidden
          style="box-sizing:border-box;width:100%;padding:12px;margin:8px 0 16px;">

        <label for="authEmail">Email address</label>
        <input id="authEmail"
          type="email"
          required
          autocomplete="email"
          placeholder="Enter your email"
          style="box-sizing:border-box;width:100%;padding:12px;margin:8px 0 16px;">

        <label for="authPassword">Password</label>
        <input id="authPassword"
          type="password"
          required
          minlength="6"
          autocomplete="current-password"
          placeholder="Enter password"
          style="box-sizing:border-box;width:100%;padding:12px;margin:8px 0 16px;">

        <button id="authSubmit"
          type="submit"
          style="
            width:100%;
            padding:13px;
            background:#171717;
            color:white;
            border:0;
            border-radius:6px;
            cursor:pointer;
          ">
          Login
        </button>
      </form>

      <p id="authMessage" role="status" aria-live="polite"></p>

      <button id="authSwitch"
        type="button"
        style="border:0;background:none;padding:8px 0;cursor:pointer;">
        New customer? Create account
      </button>

      <button id="authLogout"
        type="button"
        hidden
        style="display:block;margin-top:12px;">
        Log out
      </button>
    </section>
  `;

  document.body.appendChild(panel);

  function setMode(mode) {
    authMode = mode;
    const signup = mode === "signup";

    $("authHeading").textContent =
      signup ? "Create Customer Account" : "Customer Login";

    $("authSubmit").textContent =
      signup ? "Create Account" : "Login";

    $("authSwitch").textContent =
      signup
        ? "Already registered? Login"
        : "New customer? Create account";

    $("authName").hidden = !signup;
    $("authNameLabel").hidden = !signup;
    $("authName").required = signup;

    $("authPassword").autocomplete =
      signup ? "new-password" : "current-password";

    $("authMessage").textContent = "";
  }

  function openAuthPanel() {
    panel.hidden = false;
    $("authMessage").textContent = "";

    if (currentUser) {
      $("authHeading").textContent = "My Account";
      $("customerAuthForm").hidden = true;
      $("authSwitch").hidden = true;
      $("authLogout").hidden = false;
    } else {
      $("customerAuthForm").hidden = false;
      $("authSwitch").hidden = false;
      $("authLogout").hidden = true;
      setMode("login");
    }
  }

  button.addEventListener("click", openAuthPanel);

  $("authClose").addEventListener("click", () => {
    panel.hidden = true;
  });

  panel.addEventListener("click", e => {
    if (e.target === panel) panel.hidden = true;
  });

  $("authSwitch").addEventListener("click", () => {
    setMode(authMode === "login" ? "signup" : "login");
  });

  $("customerAuthForm").addEventListener("submit", async e => {
    e.preventDefault();

    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;
    const fullName = $("authName").value.trim();

    $("authSubmit").disabled = true;
    $("authMessage").textContent = "Please wait…";

    try {
      let result;

      if (authMode === "signup") {
        result = await db.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName
            }
          }
        });
      } else {
        result = await db.auth.signInWithPassword({
          email,
          password
        });
      }

      if (result.error) throw result.error;

      if (authMode === "signup" && !result.data.session) {
        $("authMessage").textContent =
          "Account created. Please check your email and verify your account before logging in.";
      } else {
        $("customerAuthForm").reset();
        panel.hidden = true;

        toast(
          authMode === "signup"
            ? "Account created successfully."
            : "Welcome back!"
        );
      }

    } catch (error) {
      $("authMessage").textContent =
        error.message || "Authentication failed.";

    } finally {
      $("authSubmit").disabled = false;
    }
  });

  $("authLogout").addEventListener("click", async () => {
    $("authLogout").disabled = true;

    try {
      const { error } = await db.auth.signOut();
      if (error) throw error;

      panel.hidden = true;
      toast("You have logged out.");

    } catch (error) {
      $("authMessage").textContent = error.message;

    } finally {
      $("authLogout").disabled = false;
    }
  });

  db.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    button.textContent = currentUser ? "My Account" : "Login";
  });

  db.auth.getSession().then(({ data, error }) => {
    if (error) {
      console.error("Session check failed:", error);
      return;
    }

    currentUser = data?.session?.user || null;
    button.textContent = currentUser ? "My Account" : "Login";
  });
}

/* =========================================
   LANGUAGE
========================================= */

function renderLanguage() {
  document.documentElement.lang = language === "te" ? "te" : "en";

  document.querySelectorAll("[data-en][data-te]").forEach(el => {
    el.innerHTML = el.dataset[language];
  });

  $("languageToggle").textContent =
    language === "en" ? "తెలుగు" : "English";

  $("searchInput").placeholder = t(
    "Search products…",
    "ఉత్పత్తులను వెతకండి…"
  );

  renderCategories();
  renderProducts();
  renderCart();

  const p = products.find(x => x.id === activeProductId);

  if (p && !$("productDetails").hidden) {
    renderDetails(p);
  }
}

/* =========================================
   CATEGORIES
========================================= */

function renderCategories() {
  const items = [
    { id: "All", name: t("All products", "అన్ని ఉత్పత్తులు") },
    ...categories
  ];

  $("categoryFilters").innerHTML = items.map(c => `
    <button
      class="filter-button ${activeCategory === c.id ? "active" : ""}"
      type="button"
      data-category="${esc(c.id)}">
      ${esc(c.name)}
    </button>
  `).join("");

  $("categoryFilters")
    .querySelectorAll("[data-category]")
    .forEach(b => {
      b.addEventListener("click", () => {
        activeCategory = b.dataset.category;
        renderCategories();
        renderProducts();
      });
    });
}

/* =========================================
   PRODUCTS
========================================= */

function renderProducts() {
  const q = $("searchInput").value.trim().toLocaleLowerCase();

  const list = products.filter(p => {
    const categoryOk =
      activeCategory === "All" ||
      p.category_id === activeCategory;

    const searchOk =
      !q ||
      [p.name, p.description, categoryName(p)]
        .some(v => String(v || "").toLocaleLowerCase().includes(q));

    return categoryOk && searchOk;
  });

  $("productGrid").innerHTML = list.length
    ? list.map(p => `
      <article
        class="product-card"
        data-product="${esc(p.id)}"
        tabindex="0"
        role="button"
        aria-label="${esc(t("View product details", "ఉత్పత్తి వివరాలను చూడండి"))}: ${esc(p.name)}">

        <div class="product-visual">
          ${
            p.image_url
              ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">`
              : `<div class="image-placeholder">${esc(t("Product image", "ఉత్పత్తి చిత్రం"))}</div>`
          }
        </div>

        <p class="product-category">${esc(categoryName(p))}</p>
        <h3>${esc(p.name)}</h3>
        <p class="product-meta">${esc(p.description || "")}</p>

        <div class="product-bottom">
          <span class="price-label">
            ${esc(t("Price on request", "ధర కోసం సంప్రదించండి"))}
          </span>

          <button
            class="add-button"
            type="button"
            data-add="${esc(p.id)}"
            aria-label="${esc(t("Add to enquiry bag", "విచారణ బ్యాగ్‌లో జోడించండి"))}"
            ${Number(p.stock_quantity) <= 0 ? "disabled" : ""}>
            +
          </button>
        </div>

        <p class="product-meta">
          ${esc(t(`In stock: ${p.stock_quantity}`, `స్టాక్: ${p.stock_quantity}`))}
          · ${esc(t("Delivery charges confirmed separately", "డెలివరీ ఛార్జీలు విడిగా నిర్ధారించబడతాయి"))}
        </p>

        <span class="view-details">
          ${esc(t("View details ↗", "వివరాలు చూడండి ↗"))}
        </span>
      </article>
    `).join("")
    : `
      <div class="empty-results">
        ${esc(t("No products found. Try another search.", "ఉత్పత్తులు కనిపించలేదు. మరోసారి వెతకండి."))}
      </div>
    `;

  $("productGrid").querySelectorAll("[data-add]").forEach(b => {
    b.addEventListener("click", e => {
      e.stopPropagation();
      addToCart(b.dataset.add);
    });
  });

  activateSurrealCards();
}

/* =========================================
   PRODUCT SHARING
========================================= */

function productShareUrl(product) {
  const url = new URL(window.location.href);
  url.hash = `product-${product.id}`;
  return url.toString();
}

function productShareText(product) {
  return `${product.name}
Price and availability on request.
Raghavendra Online Store
${productShareUrl(product)}`;
}

async function shareActiveProduct() {
  const product = products.find(p => p.id === activeProductId);
  if (!product) return;

  const url = productShareUrl(product);
  const title = `${product.name} | Raghavendra Online Store`;

  const text = `${product.name}
Price and availability on request.
Raghavendra Online Store`;

  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
    } catch (error) {
      if (error?.name !== "AbortError") {
        try {
          await copyProductLink(url);
        } catch {
          toast("Couldn't open sharing. Please copy the product link.");
        }
      }
    }
  } else {
    try {
      await copyProductLink(url);
    } catch {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(productShareText(product))}`,
        "_blank",
        "noopener"
      );
    }
  }
}

async function copyProductLink(url) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(url);
  } else {
    const field = document.createElement("textarea");
    field.value = url;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";

    document.body.appendChild(field);
    field.select();

    const copied = document.execCommand("copy");
    field.remove();

    if (!copied) throw new Error("Copy failed");
  }

  toast(t(
    "Product link copied. Share it anywhere!",
    "ఉత్పత్తి లింక్ కాపీ అయింది. ఎక్కడైనా షేర్ చేయండి!"
  ));
}

/* =========================================
   PRODUCT DETAILS
========================================= */

function renderDetails(p) {
  activeProductId = p.id;

  $("detailMainImage").src = p.image_url || "";
  $("detailMainImage").alt = p.name;

  $("detailEyebrow").textContent = categoryName(p);
  $("detailName").textContent = p.name;
  $("detailDescription").textContent = p.description || "";

  $("detailPrice").textContent =
    t("Price on request", "ధర కోసం సంప్రదించండి");

  $("detailStock").textContent =
    Number(p.stock_quantity) > 0
      ? t(
          `Available stock: ${p.stock_quantity}`,
          `అందుబాటులో ఉన్న స్టాక్: ${p.stock_quantity}`
        )
      : t("Out of stock", "స్టాక్ లేదు");

  $("detailAddLabel").textContent =
    t("Add to Enquiry Bag", "విచారణ బ్యాగ్‌లో జోడించండి");

  $("detailAddToBag").disabled =
    Number(p.stock_quantity) <= 0;

  $("detailSpecifications").innerHTML = `
    <div>
      <span>${esc(t("Category", "వర్గం"))}</span>
      <strong>${esc(categoryName(p))}</strong>
    </div>
    <div>
      <span>${esc(t("Price", "ధర"))}</span>
      <strong>${esc(t("Price on request", "ధర కోసం సంప్రదించండి"))}</strong>
    </div>
    <div>
      <span>${esc(t("Available stock", "అందుబాటులో ఉన్న స్టాక్"))}</span>
      <strong>${Number(p.stock_quantity)}</strong>
    </div>
  `;

  $("detailThumbnails").innerHTML = p.image_url
    ? `
      <button type="button" class="selected"
        data-image="${esc(p.image_url)}">
        <img src="${esc(p.image_url)}" alt="${esc(p.name)}">
      </button>
    `
    : "";
}

function openProduct(id, push = true) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  closeCart();
  renderDetails(p);

  $("homePage").hidden = true;
  $("productDetails").hidden = false;

  if (push) {
    history.pushState({ page: "product", id }, "", `#product-${id}`);
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function backToShop(push = true) {
  $("productDetails").hidden = true;
  $("homePage").hidden = false;
  activeProductId = null;

  if (push) history.pushState({ page: "home" }, "", "#shop");

  requestAnimationFrame(() => {
    $("shop").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });
}

/* =========================================
   PRODUCT EVENTS
========================================= */

$("productGrid").addEventListener("click", e => {
  if (e.target.closest("[data-add]")) return;

  const card = e.target.closest("[data-product]");
  if (card) openProduct(card.dataset.product);
});

$("productGrid").addEventListener("keydown", e => {
  const card = e.target.closest("[data-product]");

  if (card && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    openProduct(card.dataset.product);
  }
});

$("backToShop").addEventListener("click", () => backToShop());

$("detailThumbnails").addEventListener("click", e => {
  const b = e.target.closest("[data-image]");
  if (!b) return;

  $("detailMainImage").src = b.dataset.image;

  $("detailThumbnails")
    .querySelectorAll("button")
    .forEach(x => x.classList.remove("selected"));

  b.classList.add("selected");
});

/* =========================================
   ENQUIRY BAG
========================================= */

function addToCart(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  if ((cart[id] || 0) >= Number(p.stock_quantity || 0)) {
    toast(t(
      "Available stock limit reached.",
      "అందుబాటులో ఉన్న స్టాక్ పరిమితి చేరుకుంది."
    ));
    return;
  }

  cart[id] = (cart[id] || 0) + 1;
  renderCart();

  toast(t(
    "Added to your enquiry bag",
    "మీ విచారణ బ్యాగ్‌లో చేర్చబడింది"
  ));
}

function changeQty(id, delta) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  const next = (cart[id] || 0) + delta;

  if (next <= 0) {
    delete cart[id];
  } else if (next <= Number(p.stock_quantity || 0)) {
    cart[id] = next;
  } else {
    toast(t(
      "Available stock limit reached.",
      "అందుబాటులో ఉన్న స్టాక్ పరిమితి చేరుకుంది."
    ));
  }

  renderCart();
}

$("detailAddToBag").addEventListener("click", () => {
  if (activeProductId) {
    addToCart(activeProductId);
    openCart();
  }
});

$("shareProductButton").addEventListener("click", shareActiveProduct);

function renderCart() {
  const entries = Object.entries(cart);
  const count = entries.reduce((s, [, q]) => s + q, 0);

  $("cartCount").textContent = count;
  $("checkoutButton").disabled = !count;

  $("cartItems").innerHTML = entries.length
    ? entries.map(([id, q]) => {
        const p = products.find(x => x.id === id);
        if (!p) return "";

        return `
          <div class="cart-row">
            <div>
              <h3>${esc(p.name)}</h3>
              <small>${esc(t("Price to be confirmed", "ధర నిర్ధారించాల్సి ఉంది"))}</small>
            </div>
            <div class="quantity-control">
              <button type="button" data-qty="${esc(id)}"
                data-delta="-1" aria-label="Decrease quantity">−</button>
              <span>${q}</span>
              <button type="button" data-qty="${esc(id)}"
                data-delta="1" aria-label="Increase quantity">+</button>
            </div>
          </div>
        `;
      }).join("") +
      `<p class="product-meta">${esc(t(
        "The latest product price, availability and delivery charges will be confirmed by our store on WhatsApp.",
        "తాజా ఉత్పత్తి ధర, లభ్యత మరియు డెలివరీ ఛార్జీలను మా షాప్ వాట్సాప్‌లో నిర్ధారిస్తుంది."
      ))}</p>`
    : `
      <div class="cart-empty">
        ${esc(t("Your enquiry bag is empty.", "మీ విచారణ బ్యాగ్ ఖాళీగా ఉంది."))}
      </div>
    `;

  $("cartItems").querySelectorAll("[data-qty]").forEach(b => {
    b.addEventListener("click", () => {
      changeQty(b.dataset.qty, Number(b.dataset.delta));
    });
  });
}

function openCart() {
  $("cartDrawer").classList.add("open");
  $("cartBackdrop").classList.add("open");
  $("cartDrawer").setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");
}

function closeCart() {
  $("cartDrawer").classList.remove("open");
  $("cartBackdrop").classList.remove("open");
  $("cartDrawer").setAttribute("aria-hidden", "true");
  document.body.classList.remove("no-scroll");
}

/* =========================================
   WHATSAPP ENQUIRY CHECKOUT
   This is not a confirmed database order.
========================================= */

function orderMessage() {
  const lines = Object.entries(cart).map(([id, q]) => {
    const p = products.find(x => x.id === id);

    return p
      ? `• ${p.name} × ${q}
  Product link: ${productShareUrl(p)}`
      : "";
  }).filter(Boolean);

  return `Hello Raghavendra Online Store,

I would like to enquire about these products:

${lines.join("\n\n")}

Please confirm the latest prices, availability, delivery charges,
estimated delivery time and final payable amount.

This is a price enquiry, not a confirmed order.

Customer name: [Your name]
Order preference: [Pickup / Delivery]
Delivery address (if required): [Your address]

Thank you.`;
}

function checkout() {
  if (!Object.keys(cart).length) return;

  const number = SHOP_WHATSAPP_NUMBER.replace(/\D/g, "");

  if (!/^91\d{10}$/.test(number)) {
    toast("Please verify the shop WhatsApp number.");
    return;
  }

  const opened = window.open(
    `https://wa.me/${number}?text=${encodeURIComponent(orderMessage())}`,
    "_blank"
  );

  if (!opened) toast("Allow pop-ups to open WhatsApp.");
}

/* =========================================
   TOAST
========================================= */

let toastTimer;

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    $("toast").classList.remove("show");
  }, 2600);
}

/* =========================================
   SUPABASE CATALOGUE
========================================= */

async function loadCatalogue() {
  $("catalogueStatus").textContent = t(
    "Loading products…",
    "ఉత్పత్తులు లోడ్ అవుతున్నాయి…"
  );

  try {
    const [catRes, prodRes] = await Promise.all([
      db.from("categories")
        .select("id,name")
        .order("name"),

      db.from("products")
        .select(
          "id,name,description,stock_quantity,image_url,category_id,is_active,categories(name)"
        )
        .eq("is_active", true)
        .gt("stock_quantity", 0)
        .order("created_at", { ascending: false })
    ]);

    if (catRes.error) {
      console.error("Category query failed:", catRes.error);
    }

    categories = catRes.data || [];

    if (prodRes.error) {
      console.error("Product query failed:", prodRes.error);
      $("catalogueStatus").textContent =
        "Product query error: " + prodRes.error.message;
      $("productGrid").innerHTML = "";
      return;
    }

    products = prodRes.data || [];

    $("catalogueStatus").textContent = products.length
      ? ""
      : t(
          "Our catalogue is being updated. Please check back soon.",
          "మా ఉత్పత్తుల జాబితా నవీకరించబడుతోంది. త్వరలో మళ్లీ చూడండి."
        );

    renderCategories();
    renderProducts();

    const match = location.hash.match(/^#product-(.+)$/);

    if (match && products.some(p => p.id === match[1])) {
      openProduct(match[1], false);
    }

  } catch (error) {
    console.error("CATALOGUE DIAGNOSTIC:", error);

    $("catalogueStatus").textContent =
      "Diagnostic error: " + (error.message || String(error));

    $("productGrid").innerHTML = "";
  }
}

/* =========================================
   PAGE EVENTS
========================================= */

$("languageToggle").addEventListener("click", () => {
  language = language === "en" ? "te" : "en";
  renderLanguage();
});

$("searchInput").addEventListener("input", renderProducts);

$("cartTrigger").addEventListener("click", openCart);
$("closeCart").addEventListener("click", closeCart);
$("cartBackdrop").addEventListener("click", closeCart);
$("checkoutButton").addEventListener("click", checkout);

$("clearCart").addEventListener("click", () => {
  cart = {};
  renderCart();

  toast(t(
    "Your enquiry bag has been cleared.",
    "మీ విచారణ బ్యాగ్ ఖాళీ చేయబడింది."
  ));
});

window.addEventListener("popstate", () => {
  const m = location.hash.match(/^#product-(.+)$/);

  if (m && products.some(p => p.id === m[1])) {
    openProduct(m[1], false);
  } else {
    backToShop(false);
  }
});

/* =========================================
   SURREAL INTERACTION ENGINE
========================================= */

const surrealMotionSupported = "IntersectionObserver" in window;
let motionObserver = null;

if (surrealMotionSupported) {
  motionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        entry.target.classList.remove("is-hidden");
        motionObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.08,
    rootMargin: "0px 0px -35px 0px"
  });
}

function activateSurrealCards() {
  document.querySelectorAll(".product-card").forEach(card => {
    if (card.dataset.motionReady) return;

    card.dataset.motionReady = "true";

    if (!surrealMotionSupported) {
      card.classList.add("is-visible");
    } else {
      card.classList.add("is-hidden");
      motionObserver.observe(card);
    }
  });
}

/* =========================================
   POINTER-BASED 3D EFFECT
========================================= */

const productGrid = $("productGrid");

productGrid.addEventListener("pointermove", event => {
  if (!window.matchMedia(
    "(hover: hover) and (pointer: fine)"
  ).matches) return;

  const card = event.target.closest(".product-card");
  if (!card) return;

  const rect = card.getBoundingClientRect();

  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;

  card.style.setProperty("--pointer-x", `${x * 100}%`);
  card.style.setProperty("--pointer-y", `${y * 100}%`);

  card.style.setProperty(
    "--card-rotate-y",
    `${(x - 0.5) * 7}deg`
  );

  card.style.setProperty(
    "--card-rotate-x",
    `${(0.5 - y) * 7}deg`
  );
});

productGrid.addEventListener("pointerout", event => {
  const card = event.target.closest(".product-card");

  if (!card || card.contains(event.relatedTarget)) return;

  card.style.setProperty("--card-rotate-x", "0deg");
  card.style.setProperty("--card-rotate-y", "0deg");
  card.style.setProperty("--pointer-x", "50%");
  card.style.setProperty("--pointer-y", "50%");
});

productGrid.addEventListener("pointerleave", () => {
  productGrid.querySelectorAll(".product-card").forEach(card => {
    card.style.setProperty("--card-rotate-x", "0deg");
    card.style.setProperty("--card-rotate-y", "0deg");
    card.style.setProperty("--pointer-x", "50%");
    card.style.setProperty("--pointer-y", "50%");
  });
});

/* =========================================
   INITIALIZATION
========================================= */

$("year").textContent = new Date().getFullYear();

renderLanguage();
setupCustomerAuth();
loadCatalogue();
activateSurrealCards();

if (window.matchMedia("(hover: none)").matches) {
  productGrid.classList.add("touch-device");
}
