"use strict";

(() => {
  const $ = (selector, parent = document) => parent?.querySelector(selector) ?? null;
  const $$ = (selector, parent = document) => parent ? [...parent.querySelectorAll(selector)] : [];
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  const storage = {
    get(key, fallback) {
      try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Private browsing or disabled storage must not break the UI.
      }
    },
  };

  const STORAGE_KEYS = Object.freeze({
    theme: "portfolio-theme",
    font: "portfolio-font",
    colors: "portfolio-colors",
  });

  const DEFAULTS = Object.freeze({
    theme: "dark",
    font: "tajawal",
    colors: Object.freeze({
      primary: "#6366f1",
      secondary: "#8b5cf6",
      accent: "#a855f7",
    }),
  });

  const COLOR_THEMES = Object.freeze([
    { name: "بنفسجي", primary: "#6366f1", secondary: "#8b5cf6", accent: "#a855f7" },
    { name: "محيطي", primary: "#0284c7", secondary: "#06b6d4", accent: "#14b8a6" },
    { name: "زمردي", primary: "#059669", secondary: "#10b981", accent: "#84cc16" },
    { name: "غروب", primary: "#ea580c", secondary: "#f59e0b", accent: "#e11d48" },
    { name: "وردي", primary: "#db2777", secondary: "#c026d3", accent: "#7c3aed" },
    { name: "ليلي", primary: "#334155", secondary: "#475569", accent: "#0f766e" },
    { name: "ياقوتي", primary: "#dc2626", secondary: "#e11d48", accent: "#f97316" },
    { name: "نيلي", primary: "#4f46e5", secondary: "#2563eb", accent: "#0891b2" },
  ]);

  const appearance = {
    setTheme(theme, save = true) {
      const value = ["light", "dark"].includes(theme) ? theme : DEFAULTS.theme;
      const dark = value === "dark";
      const button = $("#theme-toggle-button");

      document.documentElement.classList.toggle("dark", dark);
      button?.setAttribute("aria-pressed", String(dark));
      button?.setAttribute("aria-label", dark ? "تفعيل الوضع الفاتح" : "تفعيل الوضع الداكن");

      const themeColor = $('meta[name="theme-color"]');
      if (themeColor) themeColor.content = dark ? "#020617" : "#6366f1";
      if (save) storage.set(STORAGE_KEYS.theme, value);
    },

    setFont(font, save = true) {
      const fonts = ["alexandria", "tajawal", "cairo"];
      const value = fonts.includes(font) ? font : DEFAULTS.font;

      document.body.classList.remove(...fonts.map((name) => `font-${name}`));
      document.body.classList.add(`font-${value}`);
      $$(".font-option").forEach((option) => {
        const active = option.dataset.font === value;
        option.classList.toggle("active", active);
        option.classList.toggle("border-primary", active);
        option.setAttribute("aria-checked", String(active));
      });
      if (save) storage.set(STORAGE_KEYS.font, value);
    },

    setColors(colors, save = true) {
      const colorNames = ["primary", "secondary", "accent"];
      const valid = colors && colorNames.every((name) => /^#[\da-f]{6}$/i.test(colors[name]));
      const value = valid ? colors : DEFAULTS.colors;

      colorNames.forEach((name) => {
        document.documentElement.style.setProperty(`--color-${name}`, value[name]);
      });
      $$(".theme-color-option").forEach((option) => {
        const active = option.dataset.primary?.toLowerCase() === value.primary.toLowerCase();
        option.classList.toggle("ring-2", active);
        option.classList.toggle("ring-offset-2", active);
        option.classList.toggle("ring-primary", active);
        option.setAttribute("aria-pressed", String(active));
      });
      if (save) storage.set(STORAGE_KEYS.colors, value);
    },

    load() {
      const fallbackTheme = document.documentElement.classList.contains("dark")
        ? "dark"
        : DEFAULTS.theme;
      this.setTheme(storage.get(STORAGE_KEYS.theme, fallbackTheme), false);
      this.setFont(storage.get(STORAGE_KEYS.font, DEFAULTS.font), false);
      this.setColors(storage.get(STORAGE_KEYS.colors, DEFAULTS.colors), false);
    },

    reset() {
      this.setTheme(DEFAULTS.theme);
      this.setFont(DEFAULTS.font);
      this.setColors(DEFAULTS.colors);
    },
  };

  function initThemeToggle() {
    $("#theme-toggle-button")?.addEventListener("click", () => {
      const nextTheme = document.documentElement.classList.contains("dark") ? "light" : "dark";
      appearance.setTheme(nextTheme);
    });
  }

  function initNavigation() {
    const header = $("#header");
    const menu = $(".nav-links", header);
    if (!header || !menu) return;

    menu.id ||= "primary-navigation";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mobile-menu-btn text-2xl text-slate-700 dark:text-white p-2 rounded-lg";
    button.setAttribute("aria-controls", menu.id);
    button.innerHTML = '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
    menu.before(button);

    const setOpen = (open) => {
      menu.classList.toggle("active", open);
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "إغلاق قائمة التنقل" : "فتح قائمة التنقل");
      const icon = $("i", button);
      icon?.classList.toggle("fa-bars", !open);
      icon?.classList.toggle("fa-xmark", open);
    };

    setOpen(false);
    button.addEventListener("click", () => setOpen(!menu.classList.contains("active")));
    menu.addEventListener("click", (event) => {
      if (event.target.closest('a[href^="#"]')) setOpen(false);
    });
    document.addEventListener("click", (event) => {
      if (!header.contains(event.target)) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpen(false);
    });

    const links = $$('a[href^="#"]', menu);
    const targets = links
      .map((link) => $(link.getAttribute("href")))
      .filter(Boolean);
    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      const current = entries
        .filter(({ isIntersecting }) => isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]?.target;
      if (!current) return;

      links.forEach((link) => {
        const active = link.hash === `#${current.id}`;
        link.classList.toggle("active", active);
        link.toggleAttribute("aria-current", active);
        if (active) link.setAttribute("aria-current", "page");
      });
    }, { rootMargin: "-25% 0px -60%", threshold: [0, 0.1, 0.5] });

    targets.forEach((target) => observer.observe(target));
  }

  function initPortfolio() {
    const filters = $("#portfolio-filters");
    const buttons = $$(".portfolio-filter", filters);
    const projects = $$(".portfolio-item");
    if (!filters || !buttons.length || !projects.length) return;

    const activeClasses = ["bg-linear-to-r", "from-primary", "to-secondary", "text-white", "shadow-lg"];
    const inactiveClasses = [
      "bg-white", "dark:bg-slate-800", "text-slate-600", "dark:text-slate-300",
      "border", "border-slate-300", "dark:border-slate-700",
    ];

    const updateButton = (button, active) => {
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
      button.classList[active ? "add" : "remove"](...activeClasses);
      button.classList[active ? "remove" : "add"](...inactiveClasses);
    };

    filters.addEventListener("click", (event) => {
      const selected = event.target.closest(".portfolio-filter");
      if (!selected) return;

      buttons.forEach((button) => updateButton(button, button === selected));
      projects.forEach((project) => {
        const visible = selected.dataset.filter === "all"
          || selected.dataset.filter === project.dataset.category;
        project.hidden = !visible;
        project.setAttribute("aria-hidden", String(!visible));

        if (visible && !reducedMotion()) {
          project.animate(
            [
              { opacity: 0, transform: "translateY(14px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 280, easing: "ease-out" },
          );
        }
      });
    });
  }

  function initCarousel() {
    const track = $("#testimonials-carousel");
    const indicators = $('[role="tablist"][aria-label="مؤشرات التوصيات"]');
    const cards = $$(".testimonial-card", track);
    if (!track || !indicators || !cards.length) return;

    let index = 0;
    let timer;
    let touchStart = 0;

    const visibleCards = () => (innerWidth >= 1024 ? 3 : innerWidth >= 640 ? 2 : 1);
    const pageCount = () => Math.max(1, cards.length - visibleCards() + 1);
    const normalize = (value) => (value + pageCount()) % pageCount();

    const render = () => {
      index = Math.min(index, pageCount() - 1);
      const direction = getComputedStyle(track).direction === "rtl" ? 1 : -1;
      track.style.transform = `translateX(${direction * index * (100 / visibleCards())}%)`;
      [...indicators.children].forEach((dot, dotIndex) => {
        const active = dotIndex === index;
        dot.setAttribute("aria-selected", String(active));
        dot.classList.toggle("bg-accent", active);
        dot.classList.toggle("w-8", active);
        dot.classList.toggle("w-3", !active);
      });
    };

    const goTo = (newIndex) => {
      index = normalize(newIndex);
      render();
    };

    const buildIndicators = () => {
      indicators.replaceChildren(...Array.from({ length: pageCount() }, (_, dotIndex) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "carousel-indicator w-3 h-3 rounded-full bg-slate-400 dark:bg-slate-600 transition-all duration-300 hover:scale-125 cursor-pointer";
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-label", `مجموعة التوصيات ${dotIndex + 1}`);
        dot.addEventListener("click", () => goTo(dotIndex));
        return dot;
      }));
    };

    const stop = () => clearInterval(timer);
    const play = () => {
      stop();
      if (!reducedMotion() && !document.hidden) timer = setInterval(() => goTo(index + 1), 6000);
    };
    const navigate = (step) => {
      goTo(index + step);
      play();
    };

    $("#next-testimonial")?.addEventListener("click", () => navigate(1));
    $("#prev-testimonial")?.addEventListener("click", () => navigate(-1));
    track.parentElement?.addEventListener("mouseenter", stop);
    track.parentElement?.addEventListener("mouseleave", play);
    track.addEventListener("focusin", stop);
    track.addEventListener("focusout", play);
    track.addEventListener("touchstart", ({ touches }) => {
      touchStart = touches[0].clientX;
    }, { passive: true });
    track.addEventListener("touchend", ({ changedTouches }) => {
      const distance = changedTouches[0].clientX - touchStart;
      if (Math.abs(distance) > 45) navigate(distance < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : play()));

    let resizeTimer;
    addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        buildIndicators();
        render();
      }, 120);
    });

    buildIndicators();
    render();
    play();
  }

  function initCustomSelects() {
    const selects = $$(".custom-select");

    const setOpen = (select, open) => {
      select.nextElementSibling?.classList.toggle("hidden", !open);
      select.setAttribute("aria-expanded", String(open));
      const icon = $(".fa-chevron-down", select);
      if (icon) icon.style.transform = open ? "rotate(180deg)" : "";
    };

    const closeAll = (except = null) => {
      selects.forEach((select) => {
        if (select !== except) setOpen(select, false);
      });
    };

    selects.forEach((select) => {
      const options = $$(".custom-option", select.nextElementSibling);
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = select.dataset.name || "selection";
      select.parentElement.append(input);

      const choose = (option) => {
        input.value = option.dataset.value || option.textContent.trim();
        const text = $(".selected-text", select);
        if (text) {
          text.textContent = input.value;
          text.classList.remove("text-slate-500", "dark:text-slate-400");
        }
        options.forEach((item) => {
          const active = item === option;
          item.setAttribute("aria-selected", String(active));
          item.classList.toggle("bg-primary/20", active);
        });
        setOpen(select, false);
        select.focus();
      };

      const moveFocus = (current, step) => {
        const currentIndex = options.indexOf(current);
        options[(currentIndex + step + options.length) % options.length]?.focus();
      };

      select.addEventListener("click", () => {
        const open = select.getAttribute("aria-expanded") !== "true";
        closeAll(select);
        setOpen(select, open);
      });
      select.addEventListener("keydown", (event) => {
        if (event.key === "Escape") return setOpen(select, false);
        if (!["Enter", " ", "ArrowDown", "ArrowUp"].includes(event.key)) return;
        event.preventDefault();
        closeAll(select);
        setOpen(select, true);
        const selected = options.find((option) => option.getAttribute("aria-selected") === "true");
        moveFocus(selected || options[event.key === "ArrowUp" ? 0 : -1], event.key === "ArrowUp" ? -1 : 1);
      });

      options.forEach((option) => {
        option.tabIndex = -1;
        option.addEventListener("click", () => choose(option));
        option.addEventListener("keydown", (event) => {
          if (["Enter", " "].includes(event.key)) {
            event.preventDefault();
            choose(option);
          } else if (["ArrowDown", "ArrowUp"].includes(event.key)) {
            event.preventDefault();
            moveFocus(option, event.key === "ArrowDown" ? 1 : -1);
          } else if (event.key === "Escape") {
            setOpen(select, false);
            select.focus();
          }
        });
      });
    });

    document.addEventListener("click", (event) => {
      if (!event.target.closest(".custom-select-wrapper")) closeAll();
    });
  }

  function initContactForm() {
    const form = $('#contact form[aria-label="نموذج التواصل"]');
    if (!form) return;

    const status = document.createElement("p");
    status.className = "hidden rounded-xl px-4 py-3 text-center font-bold text-emerald-600 dark:text-emerald-400";
    status.style.backgroundColor = "rgba(16, 185, 129, 0.16)";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    form.append(status);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const data = new FormData(form);
      const field = (name, fallback = "غير محدد") => data.get(name) || fallback;
      const subject = `طلب مشروع جديد من ${field("full-name")}`;
      const body = [
        `الاسم: ${field("full-name")}`,
        `البريد: ${field("email")}`,
        `الهاتف: ${field("phone")}`,
        `نوع المشروع: ${field("project-type")}`,
        `الميزانية: ${field("budget", "غير محددة")}`,
        "",
        field("project-details"),
      ].join("\n");

      status.classList.remove("hidden");
      status.textContent = "تم تجهيز الرسالة — سيفتح تطبيق البريد لإرسالها.";
      location.href = `mailto:ahmed@example.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }

  function initScrollToTop() {
    const button = $("#scroll-to-top");
    if (!button) return;

    let framePending = false;
    const render = () => {
      const visible = scrollY > 500;
      button.classList.toggle("opacity-0", !visible);
      button.classList.toggle("invisible", !visible);
      button.classList.toggle("opacity-100", visible);
      framePending = false;
    };

    addEventListener("scroll", () => {
      if (!framePending) requestAnimationFrame(render);
      framePending = true;
    }, { passive: true });
    button.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
    render();
  }

  function initCounters() {
    const section = $("#statistics-section");
    const counters = $$(".text-5xl", section);
    if (!section || !counters.length || !("IntersectionObserver" in window)) return;

    const values = counters.map((counter) => parseInt(counter.textContent, 10));
    counters.forEach((counter) => { counter.textContent = "0+"; });

    const animate = (counter, target) => {
      if (reducedMotion()) {
        counter.textContent = `${target}+`;
        return;
      }
      const startedAt = performance.now();
      const draw = (time) => {
        const progress = Math.min((time - startedAt) / 1200, 1);
        const eased = 1 - (1 - progress) ** 3;
        counter.textContent = `${Math.round(target * eased)}+`;
        if (progress < 1) requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      counters.forEach((counter, index) => animate(counter, values[index]));
      observer.disconnect();
    }, { threshold: 0.35 });
    observer.observe(section);
  }

  function initSettings() {
    const sidebar = $("#settings-sidebar");
    const toggle = $("#settings-toggle");
    const close = $("#close-settings");
    const colorGrid = $("#theme-colors-grid");
    if (!sidebar || !toggle || !colorGrid) return;

    const overlay = document.createElement("div");
    overlay.className = "fixed inset-0 hidden";
    Object.assign(overlay.style, { backgroundColor: "rgba(0, 0, 0, 0.5)", zIndex: "55" });
    overlay.setAttribute("aria-hidden", "true");
    sidebar.before(overlay);

    const colorButtons = COLOR_THEMES.map((theme) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "theme-color-option h-12 rounded-xl transition-transform hover:scale-110";
      button.style.background = `linear-gradient(135deg, ${theme.primary}, ${theme.secondary}, ${theme.accent})`;
      button.dataset.primary = theme.primary;
      button.setAttribute("aria-label", `ثيم ${theme.name}`);
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => appearance.setColors(theme));
      return button;
    });
    colorGrid.replaceChildren(...colorButtons);

    let previousFocus;
    const setOpen = (open) => {
      sidebar.classList.toggle("translate-x-full", !open);
      overlay.classList.toggle("hidden", !open);
      sidebar.setAttribute("aria-hidden", String(!open));
      toggle.setAttribute("aria-expanded", String(open));

      if (open) {
        previousFocus = document.activeElement;
        close?.focus();
      } else if (previousFocus instanceof HTMLElement) {
        previousFocus.focus();
      }
    };

    toggle.addEventListener("click", () => setOpen(sidebar.getAttribute("aria-hidden") === "true"));
    close?.addEventListener("click", () => setOpen(false));
    overlay.addEventListener("click", () => setOpen(false));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && sidebar.getAttribute("aria-hidden") === "false") setOpen(false);
    });
    $$(".font-option").forEach((option) => {
      option.addEventListener("click", () => appearance.setFont(option.dataset.font));
    });
    $("#reset-settings")?.addEventListener("click", () => appearance.reset());

    appearance.load();
  }

  function initPlaceholderLinks() {
    document.addEventListener("click", (event) => {
      if (event.target.closest('a[href="#"]')) event.preventDefault();
    });
  }

  function init() {
    [
      initSettings,
      initThemeToggle,
      initNavigation,
      initPortfolio,
      initCarousel,
      initCustomSelects,
      initContactForm,
      initScrollToTop,
      initCounters,
      initPlaceholderLinks,
    ].forEach((initialize) => initialize());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
