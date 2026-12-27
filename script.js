
/* =====================================================
   RAGHAVENDRA ONLINE STORE
   Swiss Minimalism + Playful Product Motion
   Supabase + Public Reviews + Product View Tracking
===================================================== */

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

const $ = id => document.getElementById(id);
const t = (en, te) => language === "te" ? te : en;

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);

/* =====================================================
   UTILITIES
===================================================== */

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function categoryName(product) {
  return product.categories?.name ||
    categories.find(c => c.id === product.category_id)?.name ||
    t("Products", "ఉత్పత్తులు");
}

/* =====================================================
   LANGUAGE
===================================================== */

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

/* =====================================================
   CATEGORIES
===================================================== */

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

/* =====================================================
   PRODUCTS
===================================================== */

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

/* =====================================================
   PRODUCT TAP ANIMATION
===================================================== */

async function animateProductTap(card, productId) {
  if (!card || card.dataset.opening === "true") return;

  card.dataset.opening = "true";
  card.setAttribute("aria-busy", "true");

  if (reducedMotion.matches) {
    card.dataset.opening = "false";
    card.removeAttribute("aria-busy");
    openProduct(productId);
    return;
  }

  const image = card.querySelector(".product-visual img");

  try {
    const cardAnimation = card.animate([
      {
        transform: "translateY(0) rotate(0deg) scale(1)",
        offset: 0
      },
      {
        transform: "translateY(-10px) rotate(-2deg) scale(1.025)",
        offset: 0.25
      },
      {
        transform: "translateY(2px) rotate(2deg) scale(.985)",
        offset: 0.50
      },
      {
        transform: "translateY(-5px) rotate(-1deg) scale(1.015)",
        offset: 0.75
      },
      {
        transform: "translateY(0) rotate(0deg) scale(1)",
        offset: 1
      }
    ], {
      duration: 520,
      easing: "cubic-bezier(.22,1,.36,1)",
      fill: "none"
    });

    let imageAnimation = null;

    if (image) {
      imageAnimation = image.animate([
        { transform: "scale(1) rotate(0deg)" },
        { transform: "scale(1.12) rotate(-5deg)" },
        { transform: "scale(.94) rotate(4deg)" },
        { transform: "scale(1.07) rotate(-2deg)" },
        { transform: "scale(1) rotate(0deg)" }
      ], {
        duration: 520,
        easing: "cubic-bezier(.22,1,.36,1)",
        fill: "none"
      });
    }

    await Promise.all([
      cardAnimation.finished,
      ...(imageAnimation ? [imageAnimation.finished] : [])
    ]);

  } catch (error) {
    // Continue navigation if animation is interrupted.
  }

  // Reset so the card can be opened again after returning.
  card.dataset.opening = "false";
  card.removeAttribute("aria-busy");

  openProduct(productId);
}

/* =====================================================
   PRODUCT SHARING
===================================================== */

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

/* =====================================================
   PRODUCT VIEW COUNTER
===================================================== */

function hasViewedProductThisSession(productId) {
  try {
    return sessionStorage.getItem(`rk_viewed_${productId}`) === "1";
  } catch {
    return false;
  }
}

function markProductViewedThisSession(productId) {
  try {
    sessionStorage.setItem(`rk_viewed_${productId}`, "1");
  } catch (error) {
    console.warn("Session storage unavailable:", error);
  }
}

async function trackProductView(productId) {
  if (hasViewedProductThisSession(productId)) {
    await loadProductViewCount(productId);
    return;
  }

  try {
    const { data, error } = await db.rpc(
      "increment_product_view",
      { p_product_id: productId }
    );

    if (error) throw error;

    markProductViewedThisSession(productId);

    // Find the current element after the async request.
    if (activeProductId === productId && $("detailViewCount")) {
      $("detailViewCount").textContent = formatViewCount(data);
    }

  } catch (error) {
    console.error("Product view tracking failed:", error);
    await loadProductViewCount(productId);
  }
}

async function loadProductViewCount(productId) {
  try {
    const { data, error } = await db
      .from("product_view_counts")
      .select("view_count")
      .eq("product_id", productId)
      .maybeSingle();

    if (error) throw error;

    if (activeProductId === productId && $("detailViewCount")) {
      $("detailViewCount").textContent =
        formatViewCount(data?.view_count || 0);
    }

  } catch (error) {
    console.error("Could not load product views:", error);
  }
}

function formatViewCount(count) {
  const value = Number(count) || 0;

  return t(
    `👁 ${value.toLocaleString("en-IN")} views`,
    `👁 ${value.toLocaleString("en-IN")} వీక్షణలు`
  );
}

/* =====================================================
   CUSTOMER REVIEWS — NO LOGIN
===================================================== */

function ensureReviewSection() {
  let section = $("publicReviewSection");

  if (section) return section;

  section = document.createElement("section");
  section.id = "publicReviewSection";
  section.className = "public-review-section";

  $("productDetails").appendChild(section);

  return section;
}

function renderReviewSection() {
  const section = ensureReviewSection();
  const sameProduct = section.dataset.productId === activeProductId;

  // Preserve unfinished form values when changing language.
  const savedName = sameProduct
    ? $("reviewCustomerName")?.value || ""
    : "";

  const savedRating = sameProduct
    ? $("reviewRating")?.value || "5"
    : "5";

  const savedText = sameProduct
    ? $("reviewText")?.value || ""
    : "";

  const wasSubmitting = sameProduct
    ? $("submitPublicReview")?.disabled || false
    : false;

  section.dataset.productId = activeProductId || "";

  section.innerHTML = `
    <div class="review-heading">
      <h2>
        ${esc(t("Customer reviews", "కస్టమర్ సమీక్షలు"))}
      </h2>

      <p>
        ${esc(t(
          "Share your experience. No account or login required.",
          "మీ అనుభవాన్ని పంచుకోండి. ఖాతా లేదా లాగిన్ అవసరం లేదు."
        ))}
      </p>
    </div>

    <div id="publicReviewList" class="public-review-list">
      <p>
        ${esc(t("Loading reviews…", "సమీక్షలు లోడ్ అవుతున్నాయి…"))}
      </p>
    </div>

    <div class="review-form-wrapper">
      <h3>
        ${esc(t("Write a review", "సమీక్ష రాయండి"))}
      </h3>

      <form id="publicReviewForm" class="public-review-form">
        <label for="reviewCustomerName">
          ${esc(t("Your name", "మీ పేరు"))}
        </label>

        <input
          id="reviewCustomerName"
          type="text"
          maxlength="60"
          minlength="2"
          required
          autocomplete="name"
          placeholder="${esc(t("Enter your name", "మీ పేరు నమోదు చేయండి"))}">

        <label for="reviewRating">
          ${esc(t("Your rating", "మీ రేటింగ్"))}
        </label>

        <select id="reviewRating" required>
          <option value="5">★★★★★ — Excellent</option>
          <option value="4">★★★★☆ — Very good</option>
          <option value="3">★★★☆☆ — Good</option>
          <option value="2">★★☆☆☆ — Fair</option>
          <option value="1">★☆☆☆☆ — Poor</option>
        </select>

        <label for="reviewText">
          ${esc(t("Your review", "మీ సమీక్ష"))}
        </label>

        <textarea
          id="reviewText"
          required
          minlength="3"
          maxlength="1000"
          rows="4"
          placeholder="${esc(t("Write about your experience…", "మీ అనుభవం గురించి రాయండి…"))}"></textarea>

        <button id="submitPublicReview" type="submit">
          ${esc(t("Submit review", "సమీక్ష సమర్పించండి"))}
        </button>

        <p
          id="reviewFormMessage"
          class="review-form-message"
          role="status"
          aria-live="polite">
        </p>

        <p class="review-approval-note">
          ${esc(t(
            "Reviews are checked by the store before appearing publicly.",
            "సమీక్షలు పబ్లిక్‌గా కనిపించే ముందు షాప్ ద్వారా పరిశీలించబడతాయి."
          ))}
        </p>
      </form>
    </div>
  `;

  $("reviewCustomerName").value = savedName;
  $("reviewRating").value = savedRating;
  $("reviewText").value = savedText;

  $("submitPublicReview").disabled = wasSubmitting;

  $("publicReviewForm").addEventListener(
    "submit",
    submitPublicReview
  );

  loadPublicReviews(activeProductId);
}

async function loadPublicReviews(productId) {
  if (!productId) return;

  const list = $("publicReviewList");
  if (!list) return;

  list.innerHTML = `
    <p>${esc(t("Loading reviews…", "సమీక్షలు లోడ్ అవుతున్నాయి…"))}</p>
  `;

  try {
    const { data, error } = await db
      .from("product_public_reviews")
      .select("id,customer_name,rating,review_text,created_at")
      .eq("product_id", productId)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    const currentList = $("publicReviewList");

    if (activeProductId !== productId || !currentList) return;

    if (!data || !data.length) {
      currentList.innerHTML = `
        <p class="no-reviews-message">
          ${esc(t(
            "No approved reviews yet. Be the first to share your experience!",
            "ఇంకా సమీక్షలు లేవు. మీ అనుభవాన్ని మొదటగా పంచుకోండి!"
          ))}
        </p>
      `;
      return;
    }

    currentList.innerHTML = data.map(review => {
      const date = new Date(review.created_at).toLocaleDateString(
        language === "te" ? "te-IN" : "en-IN"
      );

      const rating = Math.max(
        1,
        Math.min(5, Number(review.rating) || 1)
      );

      return `
        <article class="public-review-card">
          <div class="public-review-top">
            <strong>${esc(review.customer_name)}</strong>
            <span>${esc(date)}</span>
          </div>

          <p class="public-review-stars">
            ${"★".repeat(rating)}${"☆".repeat(5 - rating)}
          </p>

          <p class="public-review-text">
            ${esc(review.review_text)}
          </p>
        </article>
      `;
    }).join("");

  } catch (error) {
    console.error("Review loading failed:", error);

    const currentList = $("publicReviewList");

    if (activeProductId === productId && currentList) {
      currentList.innerHTML = `
        <p>
          ${esc(t(
            "Reviews are temporarily unavailable.",
            "సమీక్షలు ప్రస్తుతం అందుబాటులో లేవు."
          ))}
        </p>
      `;
    }
  }
}

async function submitPublicReview(event) {
  event.preventDefault();

  const productId = activeProductId;
  if (!productId) return;

  const name = $("reviewCustomerName").value.trim();
  const rating = Number($("reviewRating").value);
  const reviewText = $("reviewText").value.trim();

  const message = $("reviewFormMessage");
  const button = $("submitPublicReview");

  if (name.length < 2 || name.length > 60) {
    message.textContent = t(
      "Please enter a name between 2 and 60 characters.",
      "దయచేసి 2 నుండి 60 అక్షరాల మధ్య పేరు నమోదు చేయండి."
    );
    return;
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    message.textContent = t(
      "Please select a valid rating.",
      "దయచేసి సరైన రేటింగ్ ఎంచుకోండి."
    );
    return;
  }

  if (reviewText.length < 3 || reviewText.length > 1000) {
    message.textContent = t(
      "Your review must be between 3 and 1000 characters.",
      "మీ సమీక్ష 3 నుండి 1000 అక్షరాల మధ్య ఉండాలి."
    );
    return;
  }

  button.disabled = true;

  message.textContent = t(
    "Submitting your review…",
    "మీ సమీక్ష సమర్పించబడుతోంది…"
  );

  try {
    const { error } = await db
      .from("product_public_reviews")
      .insert({
        product_id: productId,
        customer_name: name,
        rating,
        review_text: reviewText,
        status: "pending"
      });

    if (error) throw error;

    // Do not reset a different product's form if navigation occurred.
    if (activeProductId === productId) {
      const form = $("publicReviewForm");

      if (form) form.reset();

      if ($("reviewFormMessage")) {
        $("reviewFormMessage").textContent = t(
          "Thank you! Your review was submitted and is waiting for store approval.",
          "ధన్యవాదాలు! మీ సమీక్ష సమర్పించబడింది. షాప్ ఆమోదం కోసం వేచి ఉంది."
        );
      }
    }

  } catch (error) {
    console.error("Review submission failed:", error);

    if (activeProductId === productId && $("reviewFormMessage")) {
      $("reviewFormMessage").textContent = t(
        "Couldn't submit your review. Please try again.",
        "మీ సమీక్ష సమర్పించలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి."
      );
    }

  } finally {
    if (activeProductId === productId && $("submitPublicReview")) {
      $("submitPublicReview").disabled = false;
    }
  }
}

/* =====================================================
   PRODUCT DETAILS
===================================================== */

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

  let viewElement = $("detailViewCount");

  if (!viewElement) {
    viewElement = document.createElement("p");
    viewElement.id = "detailViewCount";
    viewElement.className = "detail-view-count";

    $("detailSpecifications").insertAdjacentElement(
      "afterend",
      viewElement
    );
  }

  viewElement.textContent = t(
    "👁 Loading views…",
    "👁 వీక్షణలు లోడ్ అవుతున్నాయి…"
  );

  renderReviewSection();
}

function openProduct(id, push = true) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  closeCart();

  renderDetails(p);

  $("homePage").hidden = true;
  $("productDetails").hidden = false;

  if (push) {
    history.pushState(
      { page: "product", id },
      "",
      `#product-${id}`
    );
  }

  trackProductView(id);

  window.scrollTo({
    top: 0,
    behavior: reducedMotion.matches ? "auto" : "smooth"
  });
}

function backToShop(push = true) {
  $("productDetails").hidden = true;
  $("homePage").hidden = false;
  activeProductId = null;

  if (push) {
    history.pushState({ page: "home" }, "", "#shop");
  }

  requestAnimationFrame(() => {
    $("shop").scrollIntoView({
      behavior: reducedMotion.matches ? "auto" : "smooth",
      block: "start"
    });
  });
}

/* =====================================================
   PRODUCT EVENTS
===================================================== */

$("productGrid").addEventListener("click", e => {
  if (e.target.closest("[data-add]")) return;

  const card = e.target.closest("[data-product]");
  if (!card) return;

  animateProductTap(card, card.dataset.product);
});

$("productGrid").addEventListener("keydown", e => {
  const card = e.target.closest("[data-product]");

  if (
    card &&
    (e.key === "Enter" || e.key === " ") &&
    !e.target.closest("button")
  ) {
    e.preventDefault();
    animateProductTap(card, card.dataset.product);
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

/* =====================================================
   ENQUIRY BAG
===================================================== */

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

$("shareProductButton").addEventListener(
  "click",
  shareActiveProduct
);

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

/* =====================================================
   WHATSAPP ENQUIRY CHECKOUT
===================================================== */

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

/* =====================================================
   TOAST
===================================================== */

let toastTimer;

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    $("toast").classList.remove("show");
  }, 2600);
}

/* =====================================================
   SUPABASE CATALOGUE
===================================================== */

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

/* =====================================================
   PAGE EVENTS
===================================================== */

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

/* =====================================================
   SURREAL INTERACTION ENGINE
===================================================== */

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

/* =====================================================
   POINTER-BASED 3D EFFECT
===================================================== */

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

/* =====================================================
   INITIALIZATION
===================================================== */

$("year").textContent = new Date().getFullYear();

renderLanguage();
loadCatalogue();
activateSurrealCards();

if (window.matchMedia("(hover: none)").matches) {
  productGrid.classList.add("touch-device");
}
