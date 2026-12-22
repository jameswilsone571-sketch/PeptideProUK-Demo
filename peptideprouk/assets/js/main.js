/* PeptideProUK homepage behaviour. No dependencies. */
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header: transparent over the hero, solid once the page moves -------------- */

  const header = $("[data-header]");
  const setHeader = () => header.classList.toggle("is-solid", scrollY > 24);
  addEventListener("scroll", setHeader, { passive: true });
  setHeader();

  const navLinks = $$(".site-nav a");
  const spy = new IntersectionObserver(
    (entries) => {
      const current = entries.find((entry) => entry.isIntersecting);
      if (!current) return;
      navLinks.forEach((link) => {
        if (!link.hash) return; /* Page links keep their static marker. */
        if (link.hash === `#${current.target.id}`) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    },
    { rootMargin: "-42% 0px -57% 0px" }
  );
  $$("main > section").forEach((section) => spy.observe(section));

  /* Dialogs ------------------------------------------------------------------- */

  const openDialog = (dialog) => {
    if (dialog.open) return;
    dialog.showModal();
    if (dialog.id === "menu") document.documentElement.style.overflow = "hidden";
  };

  $$("[data-open]").forEach((button) =>
    button.addEventListener("click", () => openDialog($(`#${button.dataset.open}`)))
  );

  $$("dialog").forEach((dialog) => {
    dialog.addEventListener("close", () => (document.documentElement.style.overflow = ""));
    dialog.addEventListener("click", (event) => {
      const onBackdrop = event.target === dialog;
      if (onBackdrop || event.target.closest("[data-close]")) dialog.close();
    });
  });

  /* In-page links. Handled here so they also work inside embedded previews. ----- */

  const goTo = (id) => {
    const target = document.getElementById(id);
    if (!target) return;
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");

    $$(".is-target").forEach((item) => item.classList.remove("is-target"));
    if (target.matches(".trace li")) target.classList.add("is-target");

    target.scrollIntoView({
      behavior: calm ? "auto" : "smooth",
      block: target.matches(".trace li") ? "center" : "start",
    });
    target.focus({ preventScroll: true });
    try {
      history.replaceState(null, "", `#${id}`);
    } catch {
      /* Sandboxed previews do not allow history changes. */
    }
  };

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    event.preventDefault();

    link.closest("dialog")?.close();
    goTo(link.getAttribute("href").slice(1));
  });

  /* Search: indexes the site's pages ------------------------------------------------ */

  const query = $("[data-query]");
  const results = $("[data-results]");
  const textOf = (node) => node?.textContent.trim() ?? "";

  const index = [
    { title: "Home", text: "Science-led. Precision-focused. Professionally presented. Brand introduction, research information overview, documentation and contact.", href: "index.html" },
    { title: "About Us", text: "About PeptideProUK. Science, research, professionalism. Brand philosophy, professional standards and responsible communication.", href: "about-us.html" },
    { title: "Research Information", text: "Research information introduction, information categories, product identification, technical documentation, supplier information and documentation status.", href: "research-information.html" },
    { title: "Categories", text: "Research Information, Scientific Documentation, Technical Resources, Laboratory Information and General Enquiries.", href: "categories.html" },
    { title: "Product Information Directory", text: "Neutral placeholder directory. Information pending regulatory review. Nothing shown is offered for sale.", href: "product-information.html" },
    { title: "Quality & Documentation", text: "Product identification, supplier information, batch identification, certificates of analysis, laboratory documentation, technical specifications, storage and regulatory information.", href: "quality-documentation.html" },
    { title: "Contact Us", text: "Business enquiries. Name, email, subject and message. Contact information to be confirmed.", href: "contact-us.html" },
    { title: "Terms & Conditions", text: "Website use, information accuracy, intellectual property and limitation of liability. Drafted by a qualified UK legal professional.", href: "terms-and-conditions.html" },
    { title: "Privacy Policy", text: "Information collection, data usage, data protection, retention, third-party services and your rights.", href: "privacy-policy.html" },
    { title: "Cookie Policy", text: "What cookies are, types of cookies, essential cookies, analytics and preference management.", href: "cookie-policy.html" },
    { title: "Shipping Policy", text: "Delivery information, dispatch, areas, timeframes, tracking and shipping enquiries. To be confirmed.", href: "shipping-policy.html" },
    { title: "Returns & Refunds", text: "Returns information, refund process and customer enquiries. To be confirmed.", href: "returns-refunds.html" },
  ];

  const showResults = () => {
    const words = query.value.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = index.filter(({ title, text }) =>
      words.every((word) => `${title} ${text}`.toLowerCase().includes(word))
    );
    results.replaceChildren(
      ...matches.map(({ title, text, href }) => {
        const link = document.createElement("a");
        const name = document.createElement("strong");
        const summary = document.createElement("span");
        link.href = href;
        name.textContent = title;
        summary.textContent = text;
        link.append(name, summary);
        return link;
      })
    );
    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "search__empty";
      empty.textContent = "Nothing matches that. Try “documentation”, “batch” or “contact”.";
      results.append(empty);
    }
  };

  query.addEventListener("input", showResults);
  $('[data-open="search"]').addEventListener("click", () => {
    query.value = "";
    showResults();
    query.focus();
  });

  /* Mobile menu search: hands the query to the search dialog. */
  $$("[data-menu-search]").forEach((form) =>
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = $("input", form).value;
      $("#menu").close();
      openDialog($("#search"));
      query.value = value;
      showResults();
      query.focus();
    })
  );

  /* Directory ----------------------------------------------------------------- */

  $$("[data-entry]").forEach((button) =>
    button.addEventListener("click", () => {
      $("[data-record-title]").textContent = button.textContent;
      $("[data-record-vial]").src = $("img", button.closest(".entry")).src;
      openDialog($("#record"));
    })
  );

  const shelves = $("[data-shelves]");
  if (shelves && !calm && shelves.getBoundingClientRect().top > innerHeight) {
    shelves.classList.add("is-dark");
    const lights = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        lights.disconnect();
        shelves.classList.remove("is-dark");
        setTimeout(() => shelves.classList.add("is-lit"), 2400);
      },
      { rootMargin: "0px 0px -32% 0px" }
    );
    lights.observe(shelves);
  }

  /* Peptide backbone --------------------------------------------------------------- */

  const notes = {
    amino: "The end of the chain with a free amino group. By convention, sequences are written starting here.",
    bond: "The amide link formed between one amino acid's carboxyl group and the next one's amino group.",
    side: "Shown as R. It is the part that differs from one amino acid to the next.",
    carboxyl: "The end of the chain with a free carboxyl group. By convention, sequences finish here.",
  };

  const slide = $("[data-slide]");
  if (slide) {
    const showPart = (name) => {
      $$("[data-show]", slide).forEach((button) =>
        button.setAttribute("aria-pressed", String(button.dataset.show === name))
      );
      $$("[data-part]", slide).forEach((part) => part.classList.toggle("is-on", part.dataset.part === name));
      $("[data-note]", slide).textContent = notes[name];
    };
    slide.addEventListener("click", (event) => {
      const name =
        event.target.closest("[data-show]")?.dataset.show ?? event.target.closest("[data-part]")?.dataset.part;
      if (name) showPart(name);
    });
    showPart("bond");
  }

  /* Enquiry form. Validates only: connect it to a mail service before launch. ---------- */

  const form = $("[data-form]");
  if (form) {
    const missing = {
      name: "Enter your name.",
      email: "Enter your email address.",
      subject: "Enter a subject.",
      message: "Enter your message.",
    };

    const check = (field) => {
      const { valueMissing, typeMismatch } = field.validity;
      const message = valueMissing || !field.value.trim()
        ? missing[field.name]
        : typeMismatch
          ? "Enter an email address in the format name@example.com."
          : "";
      field.toggleAttribute("aria-invalid", false);
      if (message) field.setAttribute("aria-invalid", "true");
      $(`#e-${field.name}`).textContent = message;
      return !message;
    };

    const fields = $$("input, textarea", form);
    fields.forEach((field) =>
      field.addEventListener("input", () => field.hasAttribute("aria-invalid") && check(field))
    );

    const submit = (event) => {
      event.preventDefault();
      const done = $("[data-done]");
      done.textContent = "";
      const invalid = fields.filter((field) => !check(field));
      if (invalid.length) {
        invalid[0].focus();
        return;
      }
      form.reset();
      done.textContent = "Thank you. This is a design preview, so your enquiry has not been sent.";
    };

    /* Bound to the button as well: embedded previews can block form submission. */
    form.addEventListener("submit", submit);
    $('[type="submit"]', form).addEventListener("click", submit);
  }
})();
