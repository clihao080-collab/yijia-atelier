const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function notify(message) {
  const notice = $("[data-notice]");
  if (!notice) return;
  notice.textContent = message;
  notice.classList.add("show");
  window.setTimeout(() => notice.classList.remove("show"), 3800);
}

// Mobile navigation
const menuToggle = $("[data-menu-toggle]");
const mobileNav = $("[data-mobile-nav]");

if (menuToggle && mobileNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mobileNav.classList.toggle("open");
    menuToggle.classList.toggle("open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  $$("[data-mobile-nav] a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileNav.classList.remove("open");
      menuToggle.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// Hero slideshow
const slides = $$(".hero-slide");
const dots = $$(".dot");
let currentSlide = 0;

function showSlide(index) {
  if (slides.length < 2 || dots.length !== slides.length) return;
  slides[currentSlide].classList.remove("active");
  dots[currentSlide].classList.remove("active");
  currentSlide = (index + slides.length) % slides.length;
  slides[currentSlide].classList.add("active");
  dots[currentSlide].classList.add("active");
}

if (slides.length > 1) {
  window.setInterval(() => showSlide(currentSlide + 1), 5000);
}

// Product gallery
const galleryItems = [
  { product: "assets/g1-product.webp", model: "assets/g1-model.webp", name: "Wide Weave Belt", meta: "Brown / Open weave / Pin buckle", pp: "50% 80%", mp: "50% 35%" },
  { product: "assets/g2-product.webp", model: "assets/g2-model.webp", name: "Triple Keeper Belt", meta: "Black / Metal keeper / Brushed buckle", pp: "50% 80%", mp: "50% 35%" },
  { product: "assets/belt-collection.webp", model: "assets/hero-original.webp", name: "Classic Pin Buckle", meta: "Cognac / Debossed finish", pp: "20% 80%", mp: "50% 40%" },
  { product: "assets/belt-collection.webp", model: "assets/hero-original.webp", name: "Embroidered Accent", meta: "Burgundy / Stitched detail", pp: "40% 80%", mp: "60% 70%" },
  { product: "assets/belt-collection.webp", model: "assets/hero-original.webp", name: "Two Tone Belt", meta: "Navy and tan / Custom finish", pp: "10% 80%", mp: "20% 60%" },
  { product: "assets/belt-collection.webp", model: "assets/hero-original.webp", name: "Studded Detail", meta: "Dark brown / Studs", pp: "90% 80%", mp: "70% 40%" },
  { product: "assets/belt-collection.webp", model: "assets/hero-original.webp", name: "Slim Minimal", meta: "Black / Matte finish", pp: "50% 80%", mp: "10% 50%" },
  { product: "assets/belt-collection.webp", model: "assets/hero-original.webp", name: "Braided Belt", meta: "Olive / Woven construction", pp: "70% 80%", mp: "90% 70%" },
];

const galleryGrid = $("#gallery-lightbox-grid");
const gallery = $("#gallery-lightbox");
const galleryTrigger = $("#gallery-trigger");
const galleryClose = $("#gallery-close");

if (galleryGrid && gallery && galleryTrigger && galleryClose) {
  galleryGrid.innerHTML = galleryItems.map((item) => `
    <div class="mw-card">
      <div class="mw-img-wrap">
        <img class="mw-product" src="${item.product}" alt="${item.name}" loading="lazy" style="object-position:${item.pp};">
        <img class="mw-model" src="${item.model}" alt="${item.name} styled on model" loading="lazy" style="object-position:${item.mp};">
      </div>
      <p class="mw-name">${item.name}</p>
      <p class="mw-meta">${item.meta}</p>
    </div>
  `).join("");

  const closeGallery = () => {
    gallery.classList.remove("open");
    gallery.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  galleryTrigger.addEventListener("click", () => {
    gallery.classList.add("open");
    gallery.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  });

  galleryClose.addEventListener("click", closeGallery);
  gallery.addEventListener("click", (event) => {
    if (event.target === gallery) closeGallery();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && gallery.classList.contains("open")) closeGallery();
  });
}

// Set this after deploying the Alibaba Cloud Function Compute HTTP endpoint.
const ENQUIRY_ENDPOINT = "https://yijia-a-enquiry-mtguznrsvf.cn-hangzhou.fcapp.run";

// Inquiry form: email submissions go to Alibaba Cloud FC; WhatsApp opens a chat.
const inquiryForm = $("#inquiry-form");
const channelOptions = $$(".channel-option");
const emailRow = $("#email-row");
const whatsappRow = $("#whatsapp-row");
const emailInput = $("#inq-email");
const whatsappInput = $("#inq-whatsapp");
const submitBtn = $("#submit-btn");
const formStatus = $("#form-status");
let currentChannel = "email";

function setFormStatus(message, type = "") {
  if (!formStatus) return;
  formStatus.textContent = message;
  formStatus.className = `form-status ${type}`.trim();
}

function setChannel(channel) {
  currentChannel = channel;
  channelOptions.forEach((option) => {
    option.classList.toggle("active", option.dataset.channel === channel);
  });

  const isEmail = channel === "email";
  emailRow.hidden = !isEmail;
  whatsappRow.hidden = isEmail;
  emailInput.required = isEmail;
  whatsappInput.required = !isEmail;
  submitBtn.textContent = isEmail ? "Send enquiry" : "Continue to WhatsApp";
}

if (inquiryForm && emailRow && whatsappRow && emailInput && whatsappInput && submitBtn) {
  channelOptions.forEach((option) => {
    option.addEventListener("click", () => setChannel(option.dataset.channel));
  });
  setChannel("email");

  inquiryForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!inquiryForm.reportValidity()) return;

    const data = new FormData(inquiryForm);
    const payload = Object.fromEntries(data.entries());

    if (currentChannel === "email") {
      if (!ENQUIRY_ENDPOINT) {
        setFormStatus("Email enquiry setup is being completed. Please use WhatsApp for now.", "error");
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Sending...";
      setFormStatus("");

      try {
        const response = await fetch(ENQUIRY_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) throw new Error("Request failed");
        window.location.href = "/success.html";
      } catch {
        setFormStatus("We could not send your enquiry. Please try again or continue via WhatsApp.", "error");
        submitBtn.disabled = false;
        submitBtn.textContent = "Send enquiry";
      }
      return;
    }

    const lines = [
      "Hi YIJIA ATELIER,",
      "",
      `Name: ${payload.name || ""}`,
      payload.company ? `Company / Brand: ${payload.company}` : "",
      payload.country ? `Destination: ${payload.country}` : "",
      payload["product-type"] ? `Product type: ${payload["product-type"]}` : "",
      payload.quantity ? `Estimated quantity: ${payload.quantity}` : "",
      payload.timeline ? `Timeline: ${payload.timeline}` : "",
      payload.message ? `Design brief: ${payload.message}` : "",
    ].filter(Boolean);

    const url = `https://wa.me/8619557871774?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(url, "_blank", "noopener,noreferrer");
    notify("WhatsApp is opening in a new tab. Attach reference files there if needed.");
  });
}

// Scroll reveal
const revealItems = $$(".cap-card, .step-card, .detail-card, .case-card, .faq-item, .stat");
revealItems.forEach((item) => item.classList.add("reveal"));

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -24px 0px" });

  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("visible"));
}
