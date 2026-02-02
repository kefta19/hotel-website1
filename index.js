// ...existing code...
document.addEventListener("DOMContentLoaded", () => {
  // Helpers
  const q = (sel, ctx = document) => ctx.querySelector(sel);
  const qAll = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const parsePrice = (v) => {
    if (v == null) return 0;
    // Accept numbers or strings like "2100", "2,100", "ETB 2,100", "ETB 1,200 / night"
    const digits = String(v).replace(/[^\d]/g, "");
    return digits ? parseInt(digits, 10) : 0;
  };
  const formatETB = (n) => {
    return "ETB " + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // Elements
  const roomCards = qAll(".room-type-card");
  const carouselItems = qAll(".carousel-item");
  const selectedRoomDisplay = q("#selectedRoomDisplay");
  const selectedPriceDisplay = q("#selectedPriceDisplay");
  const checkIn = q("#checkIn");
  const checkOut = q("#checkOut");
  const nightsEl = q("#nights");
  const totalAmountEl = q("#totalAmount");
  const proceedBtn = q("#proceedToPayment");
  const paymentSection = q("#paymentSection");
  const paymentMethods = qAll(".payment-method");
  const cardPayment = q("#cardPayment");
  const telebirrPayment = q("#telebirrPayment");
  const paypalPayment = q("#paypalPayment");
  const submitPayment = q("#submitPayment");
  const telebirrBtn = q("#telebirrBtn");
  const paypalBtn = q("#paypalBtn");
  const bookingMessage = q("#bookingMessage");

  const fullName = q("#fullName");
  const email = q("#email");
  const phone = q("#phone");
  const guests = q("#guests");

  // State
  let selected = { type: null, price: 0 };
  let nights = 0;

  // Select room helper
  function setSelectedRoom(type, price) {
    selected.type = type;
    selected.price = parsePrice(price);
    selectedRoomDisplay.textContent = type;
    selectedPriceDisplay.textContent = formatETB(selected.price) + " / night";
    recalcTotal();
    validateForm();
    // visual highlight for room cards
    roomCards.forEach((c) =>
      c.classList.toggle("border-primary", c.dataset.type === type)
    );
    carouselItems.forEach((ci) =>
      ci.classList.toggle("active-selected", ci.dataset.type === type)
    );
  }

  // Attach click handlers
  roomCards.forEach((card) => {
    card.addEventListener("click", () => {
      setSelectedRoom(
        card.dataset.type || "",
        card.dataset.price || card.querySelector(".price-display")?.textContent
      );
    });
  });
  carouselItems.forEach((item) => {
    item.addEventListener("click", () => {
      setSelectedRoom(
        item.dataset.type || "",
        item.dataset.price || item.dataset.price
      );
    });
  });

  // Date calculations
  function computeNights() {
    const inVal = checkIn.value;
    const outVal = checkOut.value;
    nights = 0;
    if (inVal && outVal) {
      const inDate = new Date(inVal);
      const outDate = new Date(outVal);
      const diffMs = outDate - inDate;
      const day = 1000 * 60 * 60 * 24;
      const days = Math.floor(diffMs / day);
      if (days > 0) nights = days;
    }
    nightsEl.textContent = nights;
    recalcTotal();
    validateForm();
  }
  checkIn.addEventListener("change", computeNights);
  checkOut.addEventListener("change", computeNights);

  // Recalculate total
  function recalcTotal() {
    const total = selected.price * Math.max(nights, 0);
    totalAmountEl.textContent = formatETB(total);
  }

  // Basic validation to enable proceed button
  function validateForm() {
    const requiredFilled =
      fullName.value.trim() &&
      email.value.trim() &&
      phone.value.trim() &&
      guests.value;
    const ready = requiredFilled && selected.type && nights > 0;
    proceedBtn.disabled = !ready;
    return ready;
  }
  [fullName, email, phone, guests].forEach((el) =>
    el.addEventListener("input", validateForm)
  );

  // Proceed to payment
  proceedBtn.addEventListener("click", () => {
    if (!validateForm()) return;
    paymentSection.style.display = "block";
    // default select first payment method
    selectPaymentMethod(
      q(".payment-method.selected")?.dataset.method || "card"
    );
    paymentSection.scrollIntoView({ behavior: "smooth" });
  });

  // Payment method switching
  function selectPaymentMethod(method) {
    paymentMethods.forEach((pm) =>
      pm.classList.toggle("selected", pm.dataset.method === method)
    );
    if (method === "card") {
      cardPayment.style.display = "block";
      telebirrPayment.style.display = "none";
      paypalPayment.style.display = "none";
    } else if (method === "telebirr") {
      cardPayment.style.display = "none";
      telebirrPayment.style.display = "block";
      paypalPayment.style.display = "none";
    } else if (method === "paypal") {
      cardPayment.style.display = "none";
      telebirrPayment.style.display = "none";
      paypalPayment.style.display = "block";
    }
  }
  paymentMethods.forEach((pm) =>
    pm.addEventListener("click", () => selectPaymentMethod(pm.dataset.method))
  );

  // Simulated payment handlers
  function completeBooking(paymentMethod) {
    const total = selected.price * nights;
    const summary = `
      Booking confirmed!<br>
      Name: ${escapeHtml(fullName.value)}<br>
      Room: ${escapeHtml(selected.type)}<br>
      Nights: ${nights}<br>
      Guests: ${escapeHtml(guests.value)}<br>
      Total paid: ${formatETB(total)} via ${paymentMethod}
    `;
    bookingMessage.innerHTML = summary;
    // reset UI lightly
    paymentSection.style.display = "none";
    proceedBtn.disabled = true;
  }

  submitPayment.addEventListener("click", () => {
    submitPayment.disabled = true;
    submitPayment.textContent = "Processing...";
    setTimeout(() => {
      completeBooking("Card");
      submitPayment.disabled = false;
      submitPayment.textContent = "Pay Now";
    }, 1200);
  });

  telebirrBtn?.addEventListener("click", () => {
    telebirrBtn.disabled = true;
    telebirrBtn.textContent = "Redirecting...";
    setTimeout(() => {
      completeBooking("TeleBirr");
      telebirrBtn.disabled = false;
      telebirrBtn.textContent = "Pay with TeleBirr";
    }, 1200);
  });

  paypalBtn?.addEventListener("click", () => {
    paypalBtn.disabled = true;
    paypalBtn.textContent = "Redirecting...";
    setTimeout(() => {
      completeBooking("PayPal");
      paypalBtn.disabled = false;
      paypalBtn.textContent = "Pay with PayPal";
    }, 1200);
  });

  // Small utility to prevent XSS in inserted summary
  function escapeHtml(s) {
    return String(s).replace(
      /[&<>"']/g,
      (m) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[m])
    );
  }

  // Initial compute for cases with prefilled dates
  computeNights();
});
// ...existing code...
// Contact form handler — opens user's mail client prefilled to abirhamalemu63@gmail.com
document.addEventListener("DOMContentLoaded", () => {
  const contactForm = document.getElementById("contactForm");
  const formMessage = document.getElementById("formMessage");

  if (!contactForm) return;

  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = (contactForm.querySelector("#name")?.value || "").trim();
    const email = (contactForm.querySelector("#cemail")?.value || "").trim();
    const message = (contactForm.querySelector("#message")?.value || "").trim();

    if (!name || !email || !message) {
      formMessage.innerHTML =
        '<div class="alert alert-danger">Please complete all fields.</div>';
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      formMessage.innerHTML =
        '<div class="alert alert-danger">Enter a valid email address.</div>';
      return;
    }

    const subject = `Website message from ${name}`;
    const bodyLines = [
      `Name: ${name}`,
      `Email: ${email}`,
      "",
      "Message:",
      message,
    ];
    const mailto = `mailto:kefi712@gmail.com?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(bodyLines.join("\n"))}`;

    // Try to open user's mail client
    window.location.href = mailto;

    formMessage.innerHTML =
      '<div class="alert alert-success">Opening your mail app to send the message. If nothing opens, email kefi712@gmail.com manually.</div>';
    contactForm.reset();
  });
});
// ...existing code...
// ...existing code... add to cart for food ordering ...
document.addEventListener("DOMContentLoaded", () => {
  // Helpers
  const q = (s, ctx = document) => ctx.querySelector(s);
  const qAll = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));
  const formatETB = (n) =>
    "ETB " + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  // Elements
  const addBtns = qAll(".add-to-cart");
  const cartItemsEl = q("#cart-items");
  const cartTotalEl = q("#cart-total");
  const cartCountBadge = q("#cart-count");
  const cartCountHeader = q("#cart-count-header");
  const checkoutBtn = q("#checkout-btn");
  const floatingBadge = q("#cart-badge");

  // State (persist in sessionStorage so delivery page can read)
  let cart = JSON.parse(sessionStorage.getItem("cart") || "[]");

  function saveCart() {
    sessionStorage.setItem("cart", JSON.stringify(cart));
  }

  function updateBadges() {
    const count = cart.reduce((s, it) => s + it.qty, 0);
    cartCountBadge.textContent = count;
    if (cartCountHeader) cartCountHeader.textContent = count;
    if (floatingBadge)
      floatingBadge.style.display = count ? "inline-flex" : "none";
  }

  function computeTotal() {
    return cart.reduce((s, it) => s + it.price * it.qty, 0);
  }

  function renderCart() {
    if (!cartItemsEl) return;
    cartItemsEl.innerHTML = "";
    cart.forEach((it, idx) => {
      const li = document.createElement("li");
      li.className =
        "list-group-item d-flex justify-content-between align-items-center";
      li.innerHTML = `
        <div>
          <strong>${escapeHtml(it.name)}</strong><br>
          <small class="text-muted">Unit: ${formatETB(it.price)} × ${
        it.qty
      }</small>
        </div>
        <div class="btn-group btn-group-sm" role="group" aria-label="qty controls">
          <button class="btn btn-outline-secondary decrement">-</button>
          <button class="btn btn-outline-secondary increment">+</button>
          <button class="btn btn-outline-danger ms-2 remove">Remove</button>
        </div>
      `;
      // attach handlers
      li.querySelector(".increment").addEventListener("click", () => {
        it.qty += 1;
        saveCart();
        renderCart();
        updateBadges();
      });
      li.querySelector(".decrement").addEventListener("click", () => {
        it.qty = Math.max(1, it.qty - 1);
        saveCart();
        renderCart();
        updateBadges();
      });
      li.querySelector(".remove").addEventListener("click", () => {
        cart.splice(idx, 1);
        saveCart();
        renderCart();
        updateBadges();
      });
      cartItemsEl.appendChild(li);
    });

    cartTotalEl.textContent = formatETB(computeTotal());
    checkoutBtn.disabled = cart.length === 0;
    updateBadges();
  }

  function escapeHtml(s) {
    return String(s).replace(
      /[&<>"']/g,
      (m) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[m])
    );
  }

  // Add to cart buttons
  addBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const name =
        btn.dataset.name ||
        btn.closest(".card")?.querySelector(".card-title")?.textContent?.trim();
      const priceRaw =
        btn.dataset.price ||
        btn.closest(".card")?.querySelector(".currency")?.textContent;
      const price = parseInt(String(priceRaw).replace(/[^\d]/g, ""), 10) || 0;
      if (!name) return;
      const existing = cart.find((i) => i.name === name);
      if (existing) existing.qty += 1;
      else cart.push({ name: name.trim(), price, qty: 1 });
      saveCart();
      renderCart();
    });
  });
});
// ...existing code...
//

// add to cart for food ordering ...
// ...existing code...
document.addEventListener('DOMContentLoaded', () => {
  // show payment accounts modal when user clicks Checkout
  const checkoutBtn = document.getElementById('checkout-btn');
  if (!checkoutBtn) return;

  // build modal (minimal inline styles so no CSS changes required)
  const modal = document.createElement('div');
  modal.id = 'paymentInfoModal';
  modal.style.cssText = [
    'position:fixed','inset:0','display:none','align-items:center','justify-content:center',
    'background:rgba(0,0,0,0.5)','z-index:1050','padding:20px'
  ].join(';');

  modal.innerHTML = `
    <div style="background:#fff;border-radius:8px;max-width:520px;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.25);">
      <div style="padding:18px 20px;border-bottom:1px solid #eee;display:flex;justify-content:space-between;align-items:center;">
        <strong>Payment Instructions</strong>
        <button id="paymentModalClose" style="background:transparent;border:0;font-size:18px;cursor:pointer;">&times;</button>
      </div>
      <div style="padding:18px 20px;">
        <div style="display:flex;gap:8px;margin-bottom:12px;">
          <button id="tab-telebirr" class="pay-tab" style="flex:1;padding:8px;border-radius:6px;border:1px solid #ddd;background:#e9f7ef;cursor:pointer;font-weight:600;">TeleBirr</button>
          <button id="tab-cbe" class="pay-tab" style="flex:1;padding:8px;border-radius:6px;border:1px solid #ddd;background:#fff;cursor:pointer;">CBE Account</button>
        </div>

        <div id="pay-content">
          <!-- TeleBirr content (default) -->
          <div id="telebirr-content">
            <p style="margin:0 0 6px 0"><strong>TeleBirr (default)</strong></p>
            <p style="margin:0 0 6px 0">Send payment to TeleBirr phone: <strong id="telebirr-number">+251 948 841228</strong></p>
            <button data-copy="#telebirr-number" class="btn btn-sm btn-outline-secondary">Copy Phone</button>
          </div>

          <!-- CBE content -->
          <div id="cbe-content" style="display:none;">
            <p style="margin:0 0 6px 0"><strong>CBE Account</strong></p>
            <p style="margin:0 0 6px 0">Account name: <strong>kefyibel gedefaw</strong></p>
            <p style="margin:0 0 6px 0">Account number: <strong id="cbe-account">1000207193481</strong></p>
            <button data-copy="#cbe-account" class="btn btn-sm btn-outline-secondary">Copy Account</button>
          </div>
        </div>

        <div style="margin-top:14px;display:flex;gap:8px;justify-content:flex-end;">
          <button id="paidContinue" class="btn btn-success">I've Paid — Continue</button>
          <button id="paymentModalCancel" class="btn btn-secondary">Close</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  // utilities
  const showModal = () => { modal.style.display = 'flex'; };
  const hideModal = () => { modal.style.display = 'none'; };

  // tab switching
  const tabTele = modal.querySelector('#tab-telebirr');
  const tabCbe = modal.querySelector('#tab-cbe');
  const teleContent = modal.querySelector('#telebirr-content');
  const cbeContent = modal.querySelector('#cbe-content');

  function selectTab(which) {
    if (which === 'telebirr') {
      teleContent.style.display = '';
      cbeContent.style.display = 'none';
      tabTele.style.background = '#e9f7ef';
      tabCbe.style.background = '#fff';
    } else {
      teleContent.style.display = 'none';
      cbeContent.style.display = '';
      tabTele.style.background = '#fff';
      tabCbe.style.background = '#e9f7ef';
    }
  }

  tabTele.addEventListener('click', () => selectTab('telebirr'));
  tabCbe.addEventListener('click', () => selectTab('cbe'));

  // copy buttons
  modal.addEventListener('click', (ev) => {
    const target = ev.target;
    if (target && target.dataset && target.dataset.copy) {
      const sel = document.querySelector(target.dataset.copy);
      if (!sel) return;
      const text = sel.textContent.trim();
      navigator.clipboard?.writeText(text).then(() => {
        target.textContent = 'Copied';
        setTimeout(() => target.textContent = 'Copy Phone' || 'Copy Account', 1300);
      }).catch(() => {
        // fallback
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); target.textContent = 'Copied'; } catch {}
        ta.remove();
      });
    }
  });

  // close handlers
  modal.querySelector('#paymentModalClose').addEventListener('click', hideModal);
  modal.querySelector('#paymentModalCancel').addEventListener('click', hideModal);

  // When user confirms payment, keep cart and navigate to delivery page
  modal.querySelector('#paidContinue').addEventListener('click', () => {
    // ensure cart saved (sessionStorage used elsewhere)
    // leave cart in sessionStorage so delivery page can use it
    window.location.href = 'delivery-food.html';
  });

  // Intercept checkout button: show modal (TeleBirr selected by default)
  checkoutBtn.addEventListener('click', (e) => {
    e.preventDefault();
    // ensure cart saved (some earlier code saves on actions)
    // default select TeleBirr tab
    selectTab('telebirr');
    showModal();
  });
});
// ...existing code...