/*
 * Shared logic for every B1 lesson page. Edit here to change all lessons at once.
 *
 * A lesson page only provides its own content plus a config block, e.g.
 *   <script>window.B1_LESSON = { topic: "Cestování", number: 3, title: "Cesta do zahraničí",
 *            icon: "fa-plane-departure", notesKey: "cz_b1_l3_notes", tabs: { exC: "Role play" } };</script>
 *   <script src="../core/b1-core.js"></script>
 * and calls B1Lesson.mount() directly after <body>. Data-driven lesson pages may also
 * call mountStructured(data, rootId), while the existing Family template uses mountFamily(data).
 * Structured lessons provide vocab as [word, badge, translation, form, example, category, note?]
 * and categories as {id, label}. Model, quiz, exA, exB, practice and homework may be omitted.
 * Set grammarTopic in B1_LESSON; lesson content and answer keys remain in the page data.
 * The header finds adjacent lessons in the current topic from B1_List_of_lessons.html.
 * Checked passage tests share the "Procvičování" tab label; homework uses "Domácí úkol".
 */
// Speaker gender (muž / žena): one switch in the header drives every gendered text and question.
// In content write {{masculine|feminine}}, e.g. "Včera jsem {{byl|byla}} doma."
window.B1Gender = (() => {
  const KEY = "b1:gender";
  const listeners = [];
  let current = "M";
  try { if (localStorage.getItem(KEY) === "F") current = "F"; } catch (e) { /* storage unavailable */ }
  const slashForms = (text, g) => text.replace(/(\p{L}+)\/(ka|a)(?!\p{L})/gu, (_, stem, end) => (g === "F" ? stem + end : stem))
    .replace(/\bsám\/sama\b/gi, (m) => (g === "F" ? "sama" : "sám"));
  const resolve = (text, g = current) => slashForms(String(text).replace(/\{\{([^|{}]*)\|([^|{}]*)\}\}/g, (_, m, f) => (g === "F" ? f : m)), g);
  const paint = () => document.querySelectorAll("#b1Gender [data-gender]").forEach(button => {
    const active = button.dataset.gender === current;
    button.setAttribute("aria-pressed", String(active));
    button.classList.toggle("is-active", active);
  });
  const set = g => {
    if (g !== "M" && g !== "F") return;
    const changed = g !== current;
    current = g;
    try { localStorage.setItem(KEY, g); } catch (e) { /* storage unavailable */ }
    paint();
    if (changed) listeners.slice().forEach(fn => { try { fn(g); } catch (e) { console.error(e); } });
  };
  return { get: () => current, isMale: () => current === "M", set, t: resolve, paint, onChange: fn => listeners.push(fn) };
})();

window.B1Quiz = (() => {
  const clear = options => options.forEach(option => {
    const element = option.matches("input") ? option.closest("label") : option;
    element.classList.remove("b1-quiz-correct", "b1-quiz-incorrect");
    element.querySelectorAll(".b1-quiz-result").forEach(result => result.remove());
  });
  const mark = (element, correct) => {
    element.classList.add(correct ? "b1-quiz-correct" : "b1-quiz-incorrect");
    const result = document.createElement("span");
    result.className = "b1-quiz-result";
    result.textContent = correct ? " ✓ Správná odpověď" : " ✗ Tvoje odpověď je chybná";
    element.appendChild(result);
  };
  const radios = (inputs, isCorrect) => {
    const options = [...inputs];
    clear(options);
    const selected = options.find(input => input.checked);
    if (!selected) return;
    options.forEach(input => {
      if (isCorrect(input)) mark(input.closest("label"), true);
      else if (input === selected) mark(input.closest("label"), false);
    });
  };
  const buttons = (options, selected, correct) => {
    options = [...options];
    clear(options);
    if (selected !== correct) mark(selected, false);
    mark(correct, true);
  };
  return { clear, radios, buttons };
})();

(() => {
  const cfg = window.B1_LESSON || {};
  const scriptUrl = document.currentScript.src;
  const coreBase = scriptUrl.replace(/[^/]*$/, "");
  const indexUrl = new URL("../B1_List_of_lessons.html", coreBase).href;
  const topicMatch = window.location.pathname.match(/\/B1\/(\d+)_[^/]+\/[^/]+$/);
  const topicUrl = topicMatch ? `${indexUrl}?topic=${encodeURIComponent(topicMatch[1])}` : "";
  const loginRequired = cfg.login !== false;

  // ---- Head resources: added dynamically so a slow CDN never blocks parsing ----
  window.b1ManualAd = true;
  // Topic lessons (B1/<n>_topic/<lesson>.html) are paid; free lessons set login: false on their page.
  const paidLesson = loginRequired && /\/B1\/\d+_[^/]+\/[^/]+\.html$/.test(window.location.pathname);
  if (paidLesson) {
    window.isPremiumPage = true; // read by scripts-header.js, which each page loads right after this file
  } else if (loginRequired) {
    window.isLoginOnlyPage = true;
  }
  const addLink = (rel, href) => {
    const link = document.createElement("link");
    link.rel = rel;
    link.href = href;
    document.head.appendChild(link);
  };
  addLink("stylesheet", "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css");
  addLink("stylesheet", "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap");
  addLink("stylesheet", `${coreBase}b1-site.css`);
  addLink("stylesheet", `${coreBase}b1-core.css`);
  // Hide the page until Tailwind has styled it (with a fallback so a failed CDN never leaves it blank)
  const reveal = () => document.documentElement.style.removeProperty("visibility");
  document.documentElement.style.visibility = "hidden";
  const tailwind = document.createElement("script");
  tailwind.src = "https://cdn.tailwindcss.com";
  tailwind.onload = () => {
    window.tailwind.config = {
      theme: { extend: {
        fontFamily: { sans: ["Inter", "sans-serif"] },
        colors: { brand: { 50: "#f0f9ff", 100: "#e0f2fe", 500: "#0284c7", 600: "#0284c7", 700: "#0369a1" } }
      } }
    };
    setTimeout(reveal, 60);
  };
  tailwind.onerror = reveal;
  document.head.appendChild(tailwind);
  setTimeout(reveal, 3000);

  const esc = value => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const exerciseActions = ({ check = "checkExA", reveal = "revealExA", reset = "resetExA", feedback = "exAFeedback" } = {}) => `
    <div class="exercise-actions sticky z-10 flex flex-wrap items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/95 p-3 backdrop-blur">
      <button type="button" id="${esc(check)}" class="rounded-lg bg-sky-700 px-4 py-2 font-bold">Zkontrolovat</button><button type="button" id="${esc(reveal)}" class="rounded-lg bg-amber-700 px-4 py-2 font-bold">Ukázat řešení</button><button type="button" id="${esc(reset)}" class="rounded-lg bg-slate-700 px-4 py-2 font-bold">Začít znovu</button><span id="${esc(feedback)}" aria-live="polite"></span>
    </div>`;
  const genderLabels = [
    ["mužský rod", "masculine"],
    ["ženský rod", "feminine"],
    ["střední rod", "neuter"]
  ];
  const vocabBadge = (label, genderHint = "", fallbackSize = "text-sm") => {
    const mixed = /^(?:podstatné jméno|noun)\s*\(\s*(m|ž|s|stř|f|n)\s*\/\s*(m|ž|s|stř|f|n)(?:\s*,\s*(mn\.|pl\.?))?\s*\)$/i.exec(label);
    if (mixed) {
      const description = mixed[3] ? ", množné číslo" : "";
      return `<span class="flex flex-wrap gap-1">${mixed.slice(1, 3).map(code =>
        vocabBadge(`podstatné jméno (${code})`).replace("</span>", `${esc(description)}</span>`)).join("")}</span>`;
    }
    const genderInfo = source => {
      const full = genderLabels.find(([name]) => source === name || source.startsWith(`${name},`));
      if (full) return { text: source, color: full[1] };
      const match = /^(?:podstatné jméno|noun)\s*\(\s*(m|ž|s|stř|f|n)\.?(?:(?:\s*,\s*|\s+)(živ\.|mn\.?\s*č?\.?|množné(?: číslo)?|pl\.?))?\s*\)$/i.exec(source);
      if (!match) return null;
      const code = match[1].toLocaleLowerCase("cs-CZ");
      const gender = code === "m" ? genderLabels[0] : code === "ž" || code === "f" ? genderLabels[1] : genderLabels[2];
      const detail = match[2] ? (/^živ/i.test(match[2]) ? ", životný" : ", množné číslo") : "";
      return { text: gender[0] + detail, color: gender[1] };
    };
    const gender = genderInfo(genderHint) || genderInfo(label);
    return gender
      ? `<span class="b1-gender-badge b1-gender-badge--${gender.color}">${esc(gender.text)}</span>`
      : `<span class="rounded-full bg-slate-800 px-2 py-1 ${fallbackSize} text-slate-300">${esc(label)}</span>`;
  };
  const vocabCard = ({ word, badge, translation, form, formLabel, example, note = "", reviewAttributes = "" }) => {
    const genderText = value => `<span data-gender-source="${esc(value)}">${esc(B1Gender.t(value))}</span>`;
    return `<article ${reviewAttributes} class="glass-card rounded-xl p-4">
      <div class="flex items-start justify-between gap-2">
        <div class="flex items-start gap-2"><button type="button" class="structured-speak rounded-lg bg-sky-900/60 px-2.5 py-2 text-sky-300" data-word="${esc(word)}" aria-label="Přehrát ${esc(word)}"><i class="fa-solid fa-volume-high"></i></button><h3 class="text-lg font-bold text-sky-300">${esc(word)}</h3></div>
        ${vocabBadge(badge)}
      </div>
      <p class="mt-2 text-sky-200">${esc(translation)}</p>
      <p class="mt-2 rounded-lg border border-amber-500/20 bg-amber-950/20 p-3 text-amber-100"><b>${esc(formLabel)}:</b> ${genderText(form)}</p>
      <p class="mt-2 rounded-lg bg-slate-950 p-3 leading-6 text-slate-100"><b>Příklad:</b> ${genderText(example)}</p>
      ${note ? `<p class="mt-2 text-xs leading-5 text-amber-200">${esc(note)}</p>` : ""}
    </article>`;
  };
  const renderTravelVocab = (items, categoryField = "category") => {
    const grid = document.getElementById("vocabGrid");
    const query = document.getElementById("vocabSearch").value.trim().toLocaleLowerCase("cs");
    const category = document.getElementById("vocabCategory").value;
    if (!grid.dataset.speechBound) {
      grid.addEventListener("click", event => {
        const button = event.target.closest(".structured-speak");
        if (button && grid.contains(button)) speakText(button.dataset.word, "vocabSpeechStatus");
      });
      grid.dataset.speechBound = "true";
    }
    const matches = items.filter(item => (category === "all" || item[categoryField] === category) &&
      [item.cz, item.en, item.rule, item.gen, item.pattern, item.ex].filter(Boolean).join(" ").toLocaleLowerCase("cs").includes(query));
    grid.innerHTML = matches.map(item => {
      const rule = item.gen || item.rule;
      const badge = /^verb/i.test(item.pos) ? "sloveso"
        : /^adjective/i.test(item.pos) ? "přídavné jméno"
        : /^adverb/i.test(item.pos) ? "příslovce"
        : /^preposition/i.test(item.pos) ? "předložka" : item.pos;
      return vocabCard({
        word: item.cz, badge, translation: item.en,
        formLabel: item.rule && !/genitive|\bgen\b|2\.\s*pád/i.test(item.rule) ? "Vazba / tvar" : "2. pád",
        form: rule.replace(/\bGenitive\b|\bGen\b/gi, "2. pád"),
        example: item.ex,
        note: item.pattern ? `Vazba: ${item.pattern}` : "",
        reviewAttributes: `data-review-key="vocab-${encodeURIComponent(item.cz)}"`
      });
    }).join("") || '<p class="col-span-full py-8 text-center text-slate-400">Žádná slovíčka neodpovídají hledání.</p>';
  };
  const modelTextClass = "space-y-4 whitespace-pre-line rounded-xl border border-slate-700 bg-slate-950/70 p-4 text-base leading-8 text-slate-100";
  const modelTextLayout = ({ title, instructions, textId, countId, speakId, textHtml = "" }) => `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div><h2 class="text-xl font-bold">${esc(title)}</h2><p class="mt-1 text-slate-300">${esc(instructions)}</p></div>
      <button type="button" id="${esc(speakId)}" class="rounded-lg bg-slate-800 px-3 py-2 hover:bg-slate-700"><i class="fa-solid fa-volume-high mr-2"></i>Poslechnout</button>
    </div>
    <div id="${esc(textId)}" class="${modelTextClass}">${textHtml}</div>
    <div><span id="${esc(countId)}"></span></div>`;
  const formatModelText = (textId, countId) => {
    const text = document.getElementById(textId);
    let controls = document.getElementById(countId).parentElement;
    while (controls.parentElement !== text.parentElement) controls = controls.parentElement;
    text.className = modelTextClass;
    text.insertAdjacentElement("afterend", controls);
  };
  const exerciseIntro = ({ count, instructions, progressId }) => `
    <article class="glass-card space-y-4 rounded-2xl border border-slate-800 p-5">
      <div><h2 class="flex items-center gap-2 text-xl font-bold"><i class="fa-solid fa-pen-ruler text-emerald-400"></i>Cvičení A: Doplň mezery (${esc(count)} vět)</h2><p class="mt-1 text-xs text-slate-400">${esc(instructions)}</p></div>
      <div class="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-3 sm:flex-row sm:items-center"><span id="${esc(progressId)}" class="whitespace-nowrap text-xs font-bold text-emerald-400"></span></div>
    </article>`;
  const NOTES_KEY = cfg.notesKey || `cz_b1_l${cfg.number}_notes`;
  const isNotesField = el => el.tagName === "TEXTAREA" && /teacherNotes/i.test(`${el.id} ${el.className}`);
  const store = {
    get() { try { return localStorage.getItem(NOTES_KEY) || ""; } catch (e) { return ""; } },
    set(value) { try { localStorage.setItem(NOTES_KEY, value); return true; } catch (e) { return false; } }
  };

  // ---- Tab registry: fixed order and names keep every lesson consistent ----
  const TABS = {
    vocab: { label: "Slovní zásoba", icon: "fa-book-open", order: 0 },
    exA: { label: "Cvičení A: Doplň mezery", icon: "fa-pen-to-square", order: 1 },
    exB: { label: "Cvičení B: Tvoř věty", icon: "fa-wand-magic-sparkles", order: 2 },
    homework: { label: "Domácí úkol", icon: "fa-house-chimney-user", order: 99 }
  };
  const PASSAGE_TEST_TAB = { label: "Procvičování", icon: "fa-comments", order: 50 };

  const setupLessonNavigation = async (previousLink, nextLink, status) => {
    if (!topicMatch) return;
    try {
      const response = await fetch(indexUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const catalogue = new DOMParser().parseFromString(await response.text(), "text/html");
      const topic = catalogue.querySelector(`[data-topic-panel="${topicMatch[1]}"]`);
      if (!topic) throw new Error("Okruh nebyl nalezen v přehledu lekcí.");
      const current = new URL(window.location.href);
      const directory = current.pathname.slice(0, current.pathname.lastIndexOf("/") + 1);
      const lessons = [...new Set([...topic.querySelectorAll("a[href]")].map(anchor =>
        new URL(anchor.getAttribute("href"), indexUrl).href))].map(href => new URL(href))
        .filter(url => url.origin === current.origin &&
          url.pathname.slice(0, url.pathname.lastIndexOf("/") + 1) === directory);
      const index = lessons.findIndex(url => url.pathname === current.pathname);
      if (index < 0) throw new Error("Aktuální lekce nebyla nalezena v přehledu.");
      [[previousLink, lessons[index - 1]], [nextLink, lessons[index + 1]]].forEach(([link, lesson]) => {
        if (lesson) {
          link.href = lesson.href;
          link.hidden = false;
        }
      });
    } catch (error) {
      status.textContent = "Navigaci mezi lekcemi se nepodařilo načíst. Použij přehled lekcí v okruhu.";
      status.hidden = false;
      console.error("Navigaci mezi lekcemi se nepodařilo načíst.", error);
    }
  };

  const mount = () => {
    document.body.classList.add("b1-lesson");
    if (loginRequired) document.body.classList.add("b1-login-only");
    const lessonTitle = cfg.number ? `Lekce ${cfg.number}: ${esc(cfg.title || "")}` : esc(cfg.title || "");
    document.body.insertAdjacentHTML("afterbegin", `
<div id="b1Header" role="banner">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div class="b1-top">
      <div class="flex items-center gap-3">
        ${B1Site.logo}
        <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-xl text-white"><i class="fa-solid ${esc(cfg.icon || "fa-users")}"></i></div>
        <div>
          <p class="text-lg font-bold leading-tight text-white">Czech B1 Mastery${cfg.topic ? ` · ${esc(cfg.topic)}` : ""}</p>
          <p class="text-sm font-medium text-sky-400">${lessonTitle}</p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <div id="b1Gender" role="group" aria-label="Mluvčí">
          <span>Mluvčí:</span>
          <button type="button" data-gender="M" aria-pressed="true">Muž</button>
          <button type="button" data-gender="F" aria-pressed="false">Žena</button>
        </div>
        <nav aria-label="Navigace mezi lekcemi" class="flex flex-col gap-2">
          <div class="flex flex-wrap gap-2">
            <a id="b1PreviousLesson" rel="prev" hidden class="rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm font-bold text-slate-100 hover:bg-slate-700">← Předchozí lekce</a>
            <a id="b1NextLesson" rel="next" hidden class="rounded-lg border border-sky-700 bg-sky-900 px-3 py-2 text-sm font-bold text-sky-100 hover:bg-sky-800">Další lekce →</a>
          </div>
          <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-300">
            ${topicUrl ? `<a href="${topicUrl}" class="underline underline-offset-4 hover:text-white">Přehled lekcí v okruhu</a>` : ""}
            <a href="${indexUrl}" class="underline underline-offset-4 hover:text-white">Všechny okruhy</a>
          </div>
          <span id="b1LessonNavigationStatus" hidden role="status" class="text-sm text-amber-200"></span>
        </nav>
        <div id="auth-status-container" class="flex items-center"></div>
      </div>
    </div>
    <nav id="b1Tabs" aria-label="Navigace lekce"></nav>
  </div>
</div>
<aside class="teacher-live-notes-dock" aria-label="Teacher Live Notes">
  <label for="teacherNotes"><span><i class="fa-solid fa-pen-to-square mr-1 text-sky-400"></i>Teacher Live Notes</span><span id="notesStatus" class="text-xs font-normal text-emerald-300" aria-live="polite">Automaticky uloženo</span></label>
  <textarea id="teacherNotes" placeholder="Poznámky učitele..."></textarea>
</aside>`);
    document.getElementById("teacherNotes").value = store.get();
    document.getElementById("b1Gender").addEventListener("click", event => {
      const button = event.target.closest("[data-gender]");
      if (button) window.B1Gender.set(button.dataset.gender);
    });
    window.B1Gender.paint();
    setupLessonNavigation(document.getElementById("b1PreviousLesson"), document.getElementById("b1NextLesson"), document.getElementById("b1LessonNavigationStatus"));
  };

  // ---- Teacher Live Notes: one visible field, mirrored into any legacy fields on the page ----
  const setupNotes = () => {
    const dock = document.querySelector(".teacher-live-notes-dock");
    const main = document.getElementById("teacherNotes");
    const status = document.getElementById("notesStatus");
    const legacy = [...document.querySelectorAll("textarea")].filter(el => isNotesField(el) && el !== main);
    const panelOf = field => {
      for (let node = field; node && node !== document.body; node = node.parentElement) {
        if (node.matches(".teacher-notes-widget, .teacher-notes-panel, aside[aria-label*='Teacher Live Notes']")) return node;
        if (node.classList.contains("glass-card") && /Teacher Live Notes|Poznámky učitele/i.test(node.textContent)) return node;
      }
      return null;
    };
    legacy.forEach(field => (panelOf(field) || field).classList.add("teacher-live-notes-secondary"));
    document.querySelectorAll(".teacher-notes-widget").forEach(el => { if (el !== dock) el.classList.add("teacher-live-notes-secondary"); });
    const mirror = () => legacy.forEach(field => { if (field.value !== main.value) field.value = main.value; });
    main.value = main.value || store.get();
    mirror();
    document.addEventListener("input", event => {
      if (!isNotesField(event.target)) return;
      if (event.target !== main) main.value = event.target.value;
      mirror();
      status.textContent = store.set(main.value) ? "Automaticky uloženo" : "Uložení se nezdařilo";
    }, true);
  };

  // ---- Tabs: built from the page's own tab-* sections ----
  const setupTabs = () => {
    const nav = document.getElementById("b1Tabs");
    const found = [...document.querySelectorAll("main > [id^='tab-']")];
    const sections = found.length ? found : [...document.querySelectorAll("[id^='tab-']")];
    const items = sections.map((section, index) => {
      const key = section.id.replace(/^tab-/, "");
      const meta = section.dataset.passageTest === "true" ? PASSAGE_TEST_TAB
        : TABS[key] || { label: (cfg.tabs && cfg.tabs[key]) || "Procvičování", icon: (cfg.toolIcons && cfg.toolIcons[key]) || "fa-comments", order: 50 };
      return { section, key, meta, index };
    }).sort((a, b) => a.meta.order - b.meta.order || a.index - b.index);

    const legacySwitch = typeof window.switchTab === "function" ? window.switchTab : null;
    const show = id => {
      const target = id.startsWith("tab-") ? id : `tab-${id}`;
      // Some pages hook extra work (e.g. refreshing a map) into their own switchTab
      if (legacySwitch) {
        try { legacySwitch(target); } catch (e) { /* optional page hook */ }
      }
      items.forEach(({ section }) => {
        const active = section.id === target;
        section.hidden = !active;
        section.classList.toggle("hidden", !active);
        section.classList.toggle("active", active);
        section.style.display = active ? "block" : "none";
      });
      nav.querySelectorAll(".tab-btn").forEach(button => button.setAttribute("aria-selected", String(button.dataset.tab === target)));
      window.scrollTo({ top: 0 });
    };
    nav.innerHTML = items.map(({ section, meta }, i) =>
      `<button type="button" class="tab-btn" data-tab="${section.id}" aria-selected="false"><i class="fa-solid ${meta.icon} mr-2"></i>${i + 1}. ${esc(meta.label)}</button>`).join("");
    nav.addEventListener("click", event => {
      const button = event.target.closest(".tab-btn");
      if (button) show(button.dataset.tab);
    });
    window.switchTab = show;
    if (items.length) show(items[0].section.id);
  };

  const setupFooter = () => {
    document.body.insertAdjacentHTML("beforeend", B1Site.footer());
  };

  const setupAd = () => {
    const showAd = () => {
      if (document.getElementById("b1Ad") || window.canShowAds === false || isAdFreeUser() ||
          localStorage.getItem("cookieConsent") !== "granted" ||
          (loginRequired && !document.body.classList.contains("logged-in"))) return;
      if (typeof window.loadAdSense !== "function") {
        console.error("B1 advertisement could not start: AdSense loader is unavailable.");
        return;
      }
      document.getElementById("b1Footer").insertAdjacentHTML("beforebegin", `
<aside id="b1Ad" aria-label="Reklama">
  <span>Reklama</span>
  <ins class="adsbygoogle" data-ad-client="ca-pub-9067674021614925" data-ad-slot="6031820485"></ins>
</aside>`);
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.requestNonPersonalizedAds = 1;
      window.loadAdSense();
      window.adsbygoogle.push({});
    };
    new MutationObserver(showAd).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("click", event => {
      if (event.target.id === "accept-cookies") showAd();
    });
    showAd();
  };

  const speakText = (text, statusId) => {
    CzechSpeech.speak(text).then(played => {
      if (!played && statusId) {
        const status = document.getElementById(statusId);
        if (status) status.textContent = "Český hlas není dostupný nebo bylo přehrávání zrušeno.";
      }
    });
  };
  if (typeof window.speakText !== "function") window.speakText = speakText;

  const HOMEWORK_EMAIL = "lukas@hackczech.com";
  const MAILTO_BODY_LIMIT = 6000;
  const copyText = async text => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (error) { return false; }
  };
  const renderHomeworkPrompts = homework => homework.promptBubbles && homework.promptBubbles.length
    ? `<div><h3 class="font-bold text-sky-200">Použij následující (povinné)</h3>${homework.promptBubblesMarkUsed ? `<p class="mt-1 text-sm text-slate-400">Kliknutím označ použité.</p>` : ""}<div class="mt-2 flex flex-wrap gap-2">${homework.promptBubbles.map(item => `<button type="button" class="structured-homework-prompt rounded-full border border-sky-800 bg-sky-950/40 px-3 py-1.5 text-sm text-sky-100 hover:bg-sky-900/60${homework.promptBubblesMarkUsed ? " aria-pressed:border-slate-600 aria-pressed:bg-slate-800 aria-pressed:text-slate-400 aria-pressed:line-through aria-pressed:hover:bg-slate-800" : ""}" data-prompt="${esc(item)}"${homework.promptBubblesMarkUsed ? ' aria-pressed="false"' : ""}>${esc(item)}</button>`).join("")}</div></div>`
    : "";
  const setupHomeworkPrompts = (root, homework, field) => {
    root.querySelectorAll(".structured-homework-prompt").forEach(button => button.addEventListener("click", () => {
      if (homework.promptBubblesMarkUsed) {
        button.setAttribute("aria-pressed", String(button.getAttribute("aria-pressed") !== "true"));
        return;
      }
      const start = field.selectionStart;
      const end = field.selectionEnd;
      const before = field.value.slice(0, start);
      const after = field.value.slice(end);
      const lead = before && !/\s$/.test(before) ? " " : "";
      const tail = after && !/^\s/.test(after) ? " " : " ";
      field.setRangeText(`${lead}${button.dataset.prompt}${tail}`, start, end, "end");
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.focus();
    }));
  };
  const homeworkTaskText = homework => {
    const outline = homework.answerPerItem ? [] : (homework.outline || []).filter(item => !/^\s*\d+[.)]?\s*$/.test(item));
    const prompts = homework.promptBubbles && homework.promptBubbles.length
      ? [`Náměty: ${homework.promptBubbles.join(" · ")}`] : [];
    return ["ZADÁNÍ ÚKOLU", homework.title, homework.prompt, ...outline.map((item, index) => `${index + 1}. ${item}`), ...prompts, "======== MOJE ODPOVĚDI ========"]
      .filter(Boolean).join("\n");
  };
  const homeworkSectionTask = section => {
    const lines = [];
    section.querySelectorAll("h2, h3, p, ol, ul").forEach(el => {
      if (el.matches("ol, ul")) {
        [...el.children].filter(li => li.tagName === "LI").forEach((li, index) => lines.push(`${index + 1}. ${li.textContent.trim()}`));
        return;
      }
      if (el.closest("textarea, button, label, script") || /status|count/i.test(el.id)) return;
      const text = el.textContent.trim();
      if (text) lines.push(text);
    });
    return ["ZADÁNÍ ÚKOLU", ...lines, "======== MOJE ODPOVĚDI ========"].join("\n");
  };
  const sendHomework = async (text, status, taskText = "") => {
    if (!text.trim()) { status.textContent = "Nejdřív napiš text."; return; }
    const subject = `Domácí úkol – ${cfg.topic ? `${cfg.topic} – ` : ""}Lekce ${cfg.number || ""}: ${cfg.title || ""}`;
    const message = taskText ? `${taskText}\n\n${text}` : text;
    const fullBody = encodeURIComponent(message);
    const fits = fullBody.length <= MAILTO_BODY_LIMIT;
    const copied = fits ? false : await copyText(message);
    const body = fits ? fullBody : encodeURIComponent("(Text je zkopírovaný do schránky – vlož ho sem pomocí Ctrl+V)");
    status.textContent = fits ? "Otevírám e-mail s tvým textem…"
      : copied ? "Text je zkopírovaný – v e-mailu ho vlož (Ctrl+V)." : "Text je dlouhý – zkopíruj ho ručně a vlož do e-mailu.";
    window.location.href = `mailto:${HOMEWORK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${body}`;
  };

  const showPassageTestWarning = message => {
    const warning = document.getElementById("structuredPassageTestWarning");
    if (warning) {
      warning.textContent = message;
      warning.hidden = false;
    }
    return warning;
  };
  const requirePassageTest = (status, tab) => {
    const message = "Nejdřív vyplň a zkontroluj test na kartě s testem.";
    status.textContent = message;
    const warning = showPassageTestWarning(message);
    if (typeof window.switchTab === "function") window.switchTab(tab);
    if (warning) warning.focus();
  };

  const setupHomeworkCorrection = (button, getText, status, taskText = "", canSend = null) => {
    const info = document.createElement("span");
    info.className = "text-sm text-slate-400";
    info.setAttribute("aria-live", "polite");
    const purchase = document.createElement("a");
    purchase.className = "rounded-lg border border-sky-700 px-3 py-2 text-sm text-sky-300 underline";
    purchase.textContent = "Požádat o kredity na opravu";
    purchase.href = `mailto:${HOMEWORK_EMAIL}?subject=${encodeURIComponent("Žádost o kredity na opravu domácích úkolů")}&body=${encodeURIComponent("Dobrý den,\n\nchtěl(a) bych si zakoupit kredity na opravu domácích úkolů.\n\nDěkuji.")}`;
    purchase.hidden = true;
    button.insertAdjacentElement("afterend", info);
    info.insertAdjacentElement("afterend", purchase);
    button.disabled = true;
    button.classList.add("disabled:cursor-not-allowed", "disabled:opacity-50");
    const explanation = document.createElement("span");
    explanation.className = "text-xs text-slate-400";
    explanation.textContent = "Otevření e-mailu spotřebuje jeden kredit, i když zprávu neodešleš. Neomezené opravy kredit nespotřebují.";
    purchase.insertAdjacentElement("afterend", explanation);
    let ref = null;
    let listener = null;
    let currentUser = null;
    let balance = null;
    let busy = false;
    let verificationError = "";
    const render = () => {
      const available = balance === "unlimited" || (Number.isSafeInteger(balance) && balance > 0);
      button.disabled = busy || !available;
      purchase.hidden = balance !== 0;
      info.textContent = balance === "unlimited" ? "Opravy: neomezeně."
        : Number.isSafeInteger(balance) ? `Zbývající kredity na opravu: ${balance}.`
        : verificationError || (currentUser ? "Ověřujeme kredity na opravu…" : "Pro ověření kreditů se přihlas.");
      if (balance === 0) info.textContent += " Pro zakoupení kreditů kontaktuj učitele.";
    };
    if (!window.firebase || !firebase.auth || !firebase.database) {
      info.textContent = "Kredity nelze ověřit. Obnov stránku nebo kontaktuj učitele.";
      console.error("Firebase Authentication nebo databáze není dostupná.");
      return;
    }
    firebase.auth().onAuthStateChanged(user => {
      if (ref && listener) ref.off("value", listener);
      ref = null;
      listener = null;
      currentUser = user;
      balance = null;
      verificationError = "";
      render();
      if (!user) return;
      ref = firebase.database().ref(`users/${user.uid}/homeworkCorrectionCredits`);
      listener = ref.on("value", snapshot => {
        const value = snapshot.val();
        verificationError = "";
        if (value === null) balance = 0;
        else if (value === "unlimited" || (Number.isSafeInteger(value) && value >= 0)) balance = value;
        else {
          balance = null;
          verificationError = "Neplatný stav kreditů. Kontaktuj učitele.";
          render();
          console.error("Neplatný stav kreditů na opravu domácích úkolů.");
          return;
        }
        render();
      }, error => {
        balance = null;
        verificationError = "Kredity se nepodařilo načíst. Zkus to později nebo kontaktuj učitele.";
        render();
        console.error("Kredity se nepodařilo načíst.", error);
      });
    });
    button.addEventListener("click", async () => {
      if (canSend && !canSend()) return;
      const text = getText();
      if (!text.trim()) { status.textContent = "Nejdřív napiš text."; return; }
      if (busy || !ref || !currentUser || button.disabled) return;
      const user = currentUser;
      const creditRef = ref;
      busy = true;
      render();
      let consumed = false;
      try {
        const result = await creditRef.transaction(value => {
          if (value === "unlimited") return value;
          if (Number.isSafeInteger(value) && value > 0) return value - 1;
          return;
        });
        if (!result.committed) {
          status.textContent = "Kredit se nepodařilo použít. Zkontroluj svůj zůstatek.";
          return;
        }
        consumed = result.snapshot.val() !== "unlimited";
        if (!firebase.auth().currentUser || firebase.auth().currentUser.uid !== user.uid) {
          status.textContent = consumed ? "Účet se změnil po odečtení kreditu. Kontaktuj učitele."
            : "Účet se změnil. Zkus to znovu.";
          return;
        }
        await sendHomework(text, status, taskText);
      } catch (error) {
        status.textContent = consumed ? "Kredit byl odečten, ale e-mail se nepodařilo otevřít. Kontaktuj učitele."
          : "Kredit se nepodařilo ověřit nebo použít. Zkus to znovu.";
        console.error("Odeslání domácího úkolu se nezdařilo.", error);
      } finally {
        busy = false;
        render();
      }
    });
    render();
  };

  let familyPassageTest = null;
  let familyHomework = null;
  const setupHomeworkSend = () => {
    if (cfg.topic !== "Cestování" && cfg.topic !== "Osobní život a rodina") return;
    const section = document.getElementById("tab-homework");
    if (!section) {
      if (document.querySelector("[data-b1-structured]")) return;
      console.error("Domácí úkol se nepodařilo načíst.");
      return;
    }
    // Structured and essay pages wire their own send controls.
    if (section.querySelector("#mailStructuredHomework, #structuredEssayReview, .essay-review")) return;
    const taskScope = section.querySelector("[data-homework-task]") || section;
    const taskText = familyHomework ? homeworkTaskText(familyHomework) : homeworkSectionTask(taskScope);
    let field = section.querySelector("#homeworkDraft, #studentSubmission, #studentLetterArea");
    const essayEditor = !field && cfg.topic === "Cestování" ? document.getElementById("essayDraft") : null;
    if (essayEditor) field = essayEditor;
    const packField = section.querySelector("#homeworkTextarea");
    if (!field && packField) field = packField;
    if (!field) {
      const card = document.createElement("div");
      card.className = "glass-card space-y-3 rounded-2xl p-5";
      card.innerHTML = `<label for="b1HomeworkText" class="block font-bold">Napiš svůj domácí úkol</label><textarea id="b1HomeworkText" rows="10" class="w-full rounded-xl border border-slate-700 bg-slate-950 p-4 leading-7"></textarea><p class="b1-homework-save-status text-sm text-slate-400" aria-live="polite">Text se ukládá jen v tomto prohlížeči.</p>`;
      section.appendChild(card);
      field = card.querySelector("textarea");
      const storageKey = `b1:travel:${cfg.number}:homework`;
      const saveStatus = card.querySelector(".b1-homework-save-status");
      let loadFailed = false;
      try { field.value = localStorage.getItem(storageKey) || ""; }
      catch (error) {
        loadFailed = true;
        saveStatus.textContent = "Uložený úkol se nepodařilo načíst. Zkopíruj si text před zavřením stránky.";
        console.error("Uložený domácí úkol se nepodařilo načíst.", error);
      }
      field.addEventListener("input", () => {
        if (loadFailed) return;
        try {
          localStorage.setItem(storageKey, field.value);
          saveStatus.textContent = "Text se automaticky ukládá jen v tomto prohlížeči.";
        } catch (error) {
          saveStatus.textContent = "Text se nepodařilo uložit. Zkopíruj si ho před zavřením stránky.";
          console.error("Domácí úkol se nepodařilo uložit.", error);
        }
      });
    }
    // The generated Cestování pack already contains the task, so it is sent without a second header.
    const taskFor = source => (source === packField && cfg.topic === "Cestování" ? "" : taskText);
    const configureSend = (button, status, source) => {
      const canSend = () => {
        if (familyPassageTest && !familyPassageTest.hasValidPassageTest()) {
          requirePassageTest(status, "tab-tool");
          return false;
        }
        return section.dispatchEvent(new CustomEvent("b1:homework-before-send", { cancelable: true, detail: { status } }));
      };
      setupHomeworkCorrection(button, () => {
        const text = source.value;
        return text.trim() && familyPassageTest ? `${familyPassageTest.getPassageTestReport()}\n\nDOMÁCÍ ÚKOL\n${text}` : text;
      }, status, taskFor(source), canSend);
    };
    const addControls = (source, container) => {
      const controls = document.createElement("div");
      controls.className = "mt-3 flex flex-wrap items-center gap-2";
      controls.innerHTML = `<button type="button" class="rounded-lg bg-sky-700 px-4 py-2 font-bold">Odeslat k opravě e-mailem</button><span class="text-sm text-slate-400" aria-live="polite"></span>`;
      container(controls);
      configureSend(controls.querySelector("button"), controls.querySelector("span"), source);
    };
    if (familyHomework) {
      configureSend(section.querySelector("#familyMailHomework"), section.querySelector("#homeworkStatus"), field);
    } else if (essayEditor) {
      let container = section.querySelector("[data-essay-send-controls]");
      if (!container) {
        container = document.createElement("div");
        container.className = "glass-card space-y-3 rounded-2xl p-5";
        container.innerHTML = `<p>Text napiš v editoru eseje. Tlačítko otevře e-mail učiteli s tímto textem.</p>`;
        section.appendChild(container);
      }
      addControls(essayEditor, controls => container.appendChild(controls));
    } else {
      addControls(field, controls => {
        const target = section.querySelector("[data-homework-send-controls]");
        if (target) {
          if (target.dataset.sendLabel) controls.querySelector("button").textContent = target.dataset.sendLabel;
          target.appendChild(controls);
        } else {
          field.insertAdjacentElement("afterend", controls);
        }
      });
    }
    if (packField && packField !== field && !essayEditor) {
      addControls(packField, controls => packField.insertAdjacentElement("afterend", controls));
    }
  };

  // Essay builder: writing in parts with phrases, a live word meter, fullscreen, and a review tab with send controls.
  // It mounts into #structuredEssayBuilder (writing) and #structuredEssayReview (review) placeholders on any lesson page.
  const mountEssay = (homework, root = document, { continueToHomework = false } = {}) => {
    const get = id => document.getElementById(id);
    const genderText = value => `<span data-gender-source="${esc(value)}">${esc(B1Gender.t(value))}</span>`;
    const essaySections = homework.sections;
    const hintItems = hint => (Array.isArray(hint) ? hint : hint ? [hint] : []);
    const taskHomework = homework.outline ? homework
      : { ...homework, outline: essaySections.map(section => B1Gender.t(section.hint ? `${section.title}: ${hintItems(section.hint).join("; ")}` : section.title)) };
    const essayKey = cfg.homeworkKey || `${NOTES_KEY}_homework`;
    const sectionsKey = `${essayKey}:sections`;
    const essayStatus = get("structuredHomeworkStatus");
    const target = homework.wordCount;
    const targetRange = /^(\d+)(?:\s*[–-]\s*(\d+))?$/.exec(target || "");
    const countWords = text => text.trim() ? text.trim().split(/\s+/).length : 0;
    const partBlock = (index, section, builder) => `
        <div class="essay-part">
          ${builder ? `<label for="essayPart${index}" class="essay-part-title">` : `<p class="essay-part-title">`}${index + 1}. ${genderText(section.title)}${builder ? "</label>" : "</p>"}
          ${builder && hintItems(section.hint).length ? `<ul class="essay-part-hint">${hintItems(section.hint).map(item => `<li>${genderText(item)}</li>`).join("")}</ul>` : ""}
          <textarea ${builder ? `id="essayPart${index}"` : `aria-label="${esc(B1Gender.t(section.title))}"`} class="essay-part-input" data-essay-part="${index}" rows="${Number(section.rows) || 5}" placeholder="${esc(section.placeholder || "Napiš tuto část…")}"></textarea>
        </div>`;
    const phraseGroups = essaySections.map((section, sectionIndex) => `
        <details class="essay-phrase-group" data-essay-group="${sectionIndex}"${sectionIndex === 0 ? " open" : ""}>
          <summary class="essay-phrase-summary">Užitečné fráze: ${sectionIndex + 1}. ${genderText(section.title)}</summary>
          <p class="text-sm text-slate-400">Klepni na frázi pro vložení do této části.</p>
          <div class="essay-phrase-list">${(section.phrases || []).map((phrase, phraseIndex) => `<button type="button" class="essay-phrase" data-essay-part="${sectionIndex}" data-essay-phrase="${phraseIndex}">${genderText(phrase)}</button>`).join("")}</div>
        </details>`).join("");
    get("structuredEssayBuilder").outerHTML = `
        <div class="essay-builder" id="essayBuilder">
          <div class="essay-builder-bar">
            <span class="text-sm text-slate-400">${target ? `Rozsah: ${esc(target)} slov` : ""}</span>
            <button type="button" id="essayFullscreenBtn" class="essay-fullscreen-btn" aria-expanded="false"><i class="fa-solid fa-expand mr-2" aria-hidden="true"></i><span>Celá obrazovka</span></button>
          </div>
          <div class="essay-builder-layout">
            <div class="essay-builder-editor">
              ${essaySections.map((section, index) => partBlock(index, section, true)).join("")}
            </div>
            <aside class="essay-builder-phrases" aria-label="Užitečné fráze">
              <h3 class="font-bold text-sky-200">Užitečné fráze</h3>
              ${phraseGroups}
            </aside>
          </div>
          ${continueToHomework ? `<button type="button" id="essayHomework" class="mt-5 rounded-lg bg-sky-700 px-4 py-2 font-bold text-white hover:bg-sky-600">Pokračovat na domácí úkol →</button>` : ""}
        </div>`;
    get("structuredEssayReview").outerHTML = `
        <div class="essay-review">
          <div class="flex flex-wrap items-center justify-between gap-2"><span class="font-semibold">Tvůj esej – můžeš ho ještě opravit před odesláním</span></div>
          ${essaySections.map((section, index) => partBlock(index, section, false)).join("")}
        </div>`;

    const builderRoot = get("essayBuilder");
    if (homework.legacyDraftKey) {
      try {
        const draft = localStorage.getItem(homework.legacyDraftKey);
        if (draft && draft.trim()) {
          const details = document.createElement("details");
          details.className = "rounded-xl border border-slate-700 p-4";
          const summary = document.createElement("summary");
          summary.className = "cursor-pointer font-bold text-sky-200";
          summary.textContent = "Původní uložený domácí úkol";
          const text = document.createElement("textarea");
          text.className = "mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 p-3";
          text.rows = 5;
          text.readOnly = true;
          text.value = draft;
          text.setAttribute("aria-label", "Původní uložený domácí úkol");
          details.append(summary, text);
          builderRoot.before(details);
        }
      } catch (error) {
        essayStatus.textContent = "Původní úkol se nepodařilo načíst. Zkus obnovit stránku.";
        console.error("Původní domácí úkol se nepodařilo načíst.", error);
      }
    }
    const allParts = [...root.querySelectorAll("textarea.essay-part-input")];
    const partsAt = index => allParts.filter(part => Number(part.dataset.essayPart) === index);
    const sectionText = index => partsAt(index)[0].value;
    const meter = document.createElement("div");
    meter.id = "essayMeter";
    meter.className = "essay-meter";
    meter.setAttribute("aria-live", "polite");
    meter.innerHTML = `<div class="essay-meter-text"><span data-essay-count></span></div><div class="essay-meter-track"><div class="essay-meter-fill"></div></div>`;
    document.body.appendChild(meter);
    // The meter is fixed to the viewport, so show it only while the practice or homework tab is open.
    const essayPanels = [builderRoot, root.querySelector(".essay-review")]
      .map(el => el && el.closest('[id^="tab-"]')).filter(Boolean);
    const syncMeter = () => {
      meter.hidden = !essayPanels.some(panel => !panel.hidden && !panel.classList.contains("hidden") && panel.style.display !== "none");
    };
    const observer = new MutationObserver(syncMeter);
    essayPanels.forEach(panel => observer.observe(panel, { attributes: true, attributeFilter: ["class", "style", "hidden"] }));
    syncMeter();
    const meterCount = meter.querySelector("[data-essay-count]");
    const meterFill = meter.querySelector(".essay-meter-fill");
    const groups = [...builderRoot.querySelectorAll(".essay-phrase-group")];
    const phraseSidebar = builderRoot.querySelector(".essay-builder-phrases");
    const builderParts = [...builderRoot.querySelectorAll(".essay-builder-editor .essay-part")];
    const wideLayout = window.matchMedia("(min-width: 900px)");
    const placePhraseGroups = () => {
      groups.forEach((group, index) => (wideLayout.matches ? phraseSidebar : builderParts[index]).appendChild(group));
      phraseSidebar.hidden = !wideLayout.matches;
    };
    placePhraseGroups();
    wideLayout.addEventListener("change", placePhraseGroups);
    let essayLoadFailed = false;
    try {
      const saved = localStorage.getItem(sectionsKey);
      if (saved !== null) {
        const values = JSON.parse(saved);
        if (!Array.isArray(values) || !values.every(value => typeof value === "string")) throw new Error("Neplatný formát uložených částí.");
        allParts.forEach(part => { part.value = values[Number(part.dataset.essayPart)] || ""; });
      }
    } catch (error) {
      essayLoadFailed = true;
      essayStatus.textContent = "Uložený text se nepodařilo načíst. Nový text si zkopíruj před zavřením stránky.";
      console.error("Uložený text se nepodařilo načíst.", error);
    }
    const essayWordCount = () => essaySections.reduce((sum, _, index) => sum + countWords(sectionText(index)), 0);
    const essayText = () => {
      const words = essayWordCount();
      if (!words) return "";
      const content = essaySections.map((section, index) => `${index + 1}. ${B1Gender.t(section.title)}\n${sectionText(index).trim() || "(bez odpovědi)"}`).join("\n\n");
      return `Počet slov: ${words}${target ? ` / ${target} slov` : " slov"}\n\n${content}`;
    };
    const updateEssayCount = () => {
      const words = essayWordCount();
      const min = targetRange ? Number(targetRange[1]) : 0;
      const max = targetRange ? Number(targetRange[2] || targetRange[1]) : 0;
      const state = !targetRange ? "" : words < min ? "is-short" : words <= max ? "is-in-range" : "is-long";
      meterCount.textContent = targetRange ? `${words} / ${target} slov` : `${words} slov`;
      meterFill.style.width = max ? `${Math.min(words / max, 1) * 100}%` : "0%";
      meter.classList.remove("is-short", "is-in-range", "is-long");
      if (state) meter.classList.add(state);
    };
    const saveEssay = () => {
      updateEssayCount();
      if (essayLoadFailed) {
        essayStatus.textContent = "Text se neukládá, protože se nepodařilo načíst uložený úkol. Zkopíruj si ho před zavřením stránky.";
        return;
      }
      try {
        localStorage.setItem(sectionsKey, JSON.stringify(essaySections.map((_, index) => sectionText(index))));
        essayStatus.textContent = "Text se automaticky ukládá jen v tomto prohlížeči.";
      } catch (error) {
        essayStatus.textContent = "Text se nepodařilo uložit. Zkopíruj si ho před zavřením stránky.";
      }
    };
    allParts.forEach(part => part.addEventListener("input", () => {
      const index = Number(part.dataset.essayPart);
      partsAt(index).forEach(other => { if (other !== part) other.value = part.value; });
      saveEssay();
    }));

    // Accordion: focusing a part opens its phrases and closes the others
    const openGroup = index => groups.forEach((group, groupIndex) => { group.open = groupIndex === index; });
    builderRoot.querySelectorAll("textarea.essay-part-input").forEach(part => {
      part.addEventListener("focus", () => openGroup(Number(part.dataset.essayPart)));
    });
    builderRoot.addEventListener("click", event => {
      const button = event.target.closest(".essay-phrase");
      if (!button) return;
      const index = Number(button.dataset.essayPart);
      const part = builderRoot.querySelector(`textarea.essay-part-input[data-essay-part="${index}"]`);
      const phrase = B1Gender.t(essaySections[index].phrases[Number(button.dataset.essayPhrase)]);
      const start = part.selectionStart ?? part.value.length;
      const end = part.selectionEnd ?? part.value.length;
      const before = part.value.slice(0, start);
      const after = part.value.slice(end);
      const lead = before && !/\s$/.test(before) ? " " : "";
      const tail = /^\s/.test(after) ? "" : " ";
      const inserted = `${lead}${phrase}${tail}`;
      part.value = before + inserted + after;
      part.focus();
      part.setSelectionRange(before.length + inserted.length, before.length + inserted.length);
      part.dispatchEvent(new Event("input"));
    });

    // Fullscreen: the builder is moved to <body> while open, so no ancestor (transform, overflow, z-index) can clip it
    const fullscreenBtn = get("essayFullscreenBtn");
    let essaySlot = null;
    const isFullscreen = () => builderRoot.classList.contains("essay-builder--fullscreen");
    const setFullscreen = open => {
      if (open && !essaySlot) {
        essaySlot = document.createComment("essay-builder-slot");
        builderRoot.replaceWith(essaySlot);
        document.body.appendChild(builderRoot);
      } else if (!open && essaySlot) {
        essaySlot.replaceWith(builderRoot);
        essaySlot = null;
      }
      builderRoot.classList.toggle("essay-builder--fullscreen", open);
      document.body.classList.toggle("essay-fullscreen-open", open);
      fullscreenBtn.setAttribute("aria-expanded", String(open));
      fullscreenBtn.querySelector("span").textContent = open ? "Zavřít celou obrazovku" : "Celá obrazovka";
      fullscreenBtn.querySelector("i").className = `fa-solid ${open ? "fa-compress" : "fa-expand"} mr-2`;
    };
    fullscreenBtn.addEventListener("click", () => setFullscreen(!isFullscreen()));
    const essayHomework = get("essayHomework");
    if (essayHomework) essayHomework.addEventListener("click", () => {
      if (isFullscreen()) setFullscreen(false);
      window.switchTab("tab-homework");
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && isFullscreen()) setFullscreen(false);
    });
    get("copyStructuredHomework").addEventListener("click", async () => {
      const text = essayText();
      essayStatus.textContent = !text.trim() ? "Nejdřív napiš text."
        : await copyText(text) ? "Text je zkopírovaný do schránky." : "Kopírování se nezdařilo – označ text a zkopíruj ho ručně.";
    });
    setupHomeworkCorrection(get("mailStructuredHomework"), essayText, essayStatus, homeworkTaskText(taskHomework));
    B1Gender.onChange(() => document.querySelectorAll("[data-gender-source]").forEach(element => {
      element.textContent = B1Gender.t(element.dataset.genderSource);
    }));
    updateEssayCount();
  };

  const renderPracticePassages = (passages, isTest) => {
    const genderText = value => `<span data-gender-source="${esc(value)}">${esc(B1Gender.t(value))}</span>`;
    const shuffle = values => {
      const result = [...values];
      for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    };
    return passages.map((passage, passageIndex) => {
      const parts = passage.text.split("___");
      return `<section class="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
        <h3 class="font-bold text-sky-200">${genderText(passage.title)}</h3>
        ${isTest && passage.wordBank ? `<div class="mt-3"><h4 class="text-sm font-bold text-sky-200">Možnosti</h4><ul class="mt-2 flex flex-wrap gap-2">${shuffle(passage.wordBank).map(word => `<li><button type="button" class="structured-word-bank-option rounded-full border border-slate-600 bg-slate-950 px-3 py-1 text-sm text-slate-200 aria-pressed:bg-slate-800 aria-pressed:text-slate-400 aria-pressed:line-through" aria-pressed="false">${genderText(word)}</button></li>`).join("")}</ul></div>` : ""}
        <p class="mt-2 whitespace-pre-line leading-9 text-slate-300">${parts.map((part, index) => `${genderText(part)}${index < parts.length - 1
          ? `<input type="text" class="structured-practice-gap mx-1 inline-block w-32 max-w-full rounded-lg border border-slate-600 bg-slate-950 px-2 py-1 text-sky-100" aria-label="${esc(`${passage.title}: mezera ${index + 1}`)}" data-passage-index="${passageIndex}" data-gap-index="${index}">` : ""}`).join("")}</p>
      </section>`;
    }).join("");
  };

  const mountPracticePassages = (practice, app) => {
    const normalize = value => String(value).trim().toLocaleLowerCase("cs-CZ")
      .replace(/[.!?,;:]+$/g, "").replace(/\s+/g, " ");
    const get = id => document.getElementById(id);
    if (practice.test) {
      app.addEventListener("click", event => {
        const button = event.target.closest(".structured-word-bank-option");
        if (button) button.setAttribute("aria-pressed", String(button.getAttribute("aria-pressed") !== "true"));
      });
    }
    const passageFields = [...app.querySelectorAll(".structured-practice-gap")];
    if (practice.test && passageFields.length) {
      const panel = passageFields[0].closest("[id^='tab-']");
      if (panel) panel.dataset.passageTest = "true";
    }
    let hasValidPassageTest = () => !practice.test;
    let getPassageTestReport = () => "";
    let invalidatePassageTest = () => {};
    if (passageFields.length) {
      const passageKey = `${NOTES_KEY}:practice-passages`;
      const status = get("structuredPassagesStatus");
      const answers = new Map();
      const fieldKey = field => `${field.dataset.passageIndex}:${field.dataset.gapIndex}`;
      const testResultKey = `${NOTES_KEY}:practice-test-result`;
      const testFeedback = practice.test ? get("structuredPassageTestFeedback") : null;
      const testMistakes = practice.test ? get("structuredPassageTestMistakes") : null;
      const continueToHomework = practice.test && get("tab-homework") ? document.createElement("a") : null;
      if (continueToHomework) {
        continueToHomework.href = "#tab-homework";
        continueToHomework.textContent = "Pokračovat na domácí úkol →";
        continueToHomework.className = "b1-homework-next rounded-lg bg-sky-700 px-4 py-2 font-bold text-white hover:bg-sky-600";
        continueToHomework.hidden = true;
        continueToHomework.addEventListener("click", event => {
          event.preventDefault();
          window.switchTab("tab-homework");
        });
        testMistakes.insertAdjacentElement("afterend", continueToHomework);
      }
      let testResult = null;
      let loadFailed = false;
      try {
        const saved = localStorage.getItem(passageKey);
        if (saved !== null) {
          const parsed = JSON.parse(saved);
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || !Object.values(parsed).every(answer => typeof answer === "string")) {
            throw new Error("Neplatný formát odpovědí.");
          }
          Object.entries(parsed).forEach(([key, answer]) => answers.set(key, answer));
          passageFields.forEach(field => { field.value = answers.get(fieldKey(field)) || ""; });
        }
      } catch (error) {
        loadFailed = true;
        status.textContent = "Uložené odpovědi se nepodařilo načíst. Před zavřením stránky si je zkopíruj.";
        console.error("Uložené odpovědi se nepodařilo načíst.", error);
      }
      const responsesNow = () => practice.passages.map((passage, passageIndex) =>
        passage.answers.map((_, gapIndex) => {
          const field = passageFields.find(input =>
            Number(input.dataset.passageIndex) === passageIndex && Number(input.dataset.gapIndex) === gapIndex);
          return field ? field.value : "";
        }));
      const hasAnyAnswer = responses => responses.some(passage => passage.some(answer => answer.trim()));
      const evaluateTest = responses => {
        let score = 0;
        const mistakes = [];
        practice.passages.forEach((passage, passageIndex) => {
          const gapSentences = [];
          let sentenceIndex = 0;
          let gapIndex = 0;
          const withMarkers = B1Gender.t(passage.text).replace(/___/g, () => `[[G${gapIndex++}]]`);
          const sentences = withMarkers.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [withMarkers];
          sentences.forEach(sentence => {
            const matches = sentence.match(/\[\[G\d+\]\]/g) || [];
            matches.forEach(marker => { gapSentences[Number(marker.match(/\d+/)[0])] = sentenceIndex; });
            sentenceIndex++;
          });
          const actual = responses[passageIndex] || [];
          const correctGaps = passage.answers.map((accepted, i) =>
            accepted.some(value => normalize(B1Gender.t(value)) === normalize(actual[i] || "")));
          const distinctGroups = passage.distinctGaps || [];
          distinctGroups.forEach(group => {
            const used = new Set();
            group.forEach(i => {
              if (!correctGaps[i]) return;
              const answer = normalize(actual[i]);
              if (used.has(answer)) correctGaps[i] = false;
              else used.add(answer);
            });
          });
          const expected = passage.answers.map((_, i) => correctGaps[i] ? actual[i] : "");
          passage.answers.forEach((values, i) => {
            if (correctGaps[i]) return;
            const group = distinctGroups.find(indices => indices.includes(i)) || [];
            const used = new Set(group.map(index => normalize(expected[index])).filter(Boolean));
            const options = values.map(value => B1Gender.t(value));
            expected[i] = options.find(value => !used.has(normalize(value))) || options[0];
          });
          passage.answers.forEach((accepted, currentGap) => {
            if (correctGaps[currentGap]) {
              score++;
              return;
            }
            const index = gapSentences[currentGap];
            const key = `${passageIndex}:${index}`;
            let mistake = mistakes.find(item => item.key === key);
            if (!mistake) {
              const template = sentences[index] || "";
              const answerText = (values, n) => (values[n] || "").trim() || "(bez odpovědi)";
              const fill = values => template.replace(/\[\[G(\d+)\]\]/g, (_, n) => answerText(values, Number(n))).trim();
              const highlight = (values, color) => template.trim().split(/(\[\[G\d+\]\])/g).map(part => {
                const match = /^\[\[G(\d+)\]\]$/.exec(part);
                if (!match) return esc(part);
                const n = Number(match[1]);
                const text = esc(answerText(values, n));
                if (correctGaps[n]) return text;
                return `<mark class="${color} rounded px-1 font-bold">${text}</mark>`;
              }).join("");
              mistake = {
                key,
                title: B1Gender.t(passage.title),
                studentSentence: fill(actual),
                correctSentence: fill(expected),
                studentHighlighted: highlight(actual, "bg-red-950 text-red-200"),
                correctHighlighted: highlight(expected, "bg-emerald-950 text-emerald-200")
              };
              mistakes.push(mistake);
            }
          });
        });
        return { score, total: passageFields.length, mistakes, responses };
      };
      const testReport = result => [
        `VÝSLEDEK TESTU: ${result.score} / ${result.total} bodů.`,
        result.mistakes.length
          ? `CHYBNÉ VĚTY:\n${result.mistakes.map((mistake, index) =>
            `${index + 1}. ${mistake.title}\n   Tvoje věta: ${mistake.studentSentence}\n   Správně: ${mistake.correctSentence}`).join("\n")}`
          : "CHYBY: žádné."
      ].join("\n\n");
      if (practice.test) {
        hasValidPassageTest = () => Boolean(testResult) && hasAnyAnswer(testResult.responses) &&
          JSON.stringify(testResult.responses) === JSON.stringify(responsesNow());
        getPassageTestReport = () => testResult ? testReport(testResult) : "";
      }
      const renderTestResult = () => {
        if (!testResult) return;
        if (continueToHomework) continueToHomework.hidden = !hasValidPassageTest();
        testFeedback.textContent = `Výsledek: ${testResult.score} / ${testResult.total} bodů.`;
        testFeedback.className = `text-sm ${testResult.score === testResult.total ? "text-emerald-300" : "text-amber-300"}`;
        const mistakesMarkup = testResult.mistakes.length
          ? `<p>Chybné věty:</p>${testResult.mistakes.map((mistake, index) =>
            `<div class="mt-3"><p>${index + 1}. ${esc(mistake.title)}</p><p><b class="text-red-300">Tvoje věta:</b> ${mistake.studentHighlighted}</p><p><b class="text-emerald-300">Správně:</b> ${mistake.correctHighlighted}</p></div>`).join("")}`
          : "<p>Bez chyb. Všechny odpovědi jsou správně.</p>";
        testMistakes.innerHTML = mistakesMarkup;
        testMistakes.className = "whitespace-pre-line rounded-xl border border-slate-700 bg-slate-950/70 p-4 text-sm leading-6 text-slate-200";
        const summary = get("homeworkPassageTestSummary");
        if (summary) {
          summary.innerHTML = `<p>Výsledek testu: ${testResult.score} / ${testResult.total} bodů.</p>${mistakesMarkup}`;
          summary.className = "mt-2 whitespace-pre-line text-sm leading-6 text-slate-200";
        }
      };
      const invalidateTestResult = message => {
        if (!testResult) return false;
        testResult = null;
        if (continueToHomework) continueToHomework.hidden = true;
        testFeedback.textContent = "";
        testMistakes.textContent = "";
        const summary = get("homeworkPassageTestSummary");
        if (summary) {
          summary.textContent = message;
          summary.className = "mt-2 whitespace-pre-line text-sm text-amber-200";
        }
        status.textContent = message;
        try { localStorage.removeItem(testResultKey); }
        catch (error) {
          status.textContent = "Aktualizovaný test se nepodařilo uložit. Po dokončení ho znovu zkontroluj.";
          console.error("Starý výsledek testu se nepodařilo odstranit.", error);
          return true;
        }
        return false;
      };
      invalidatePassageTest = () => invalidateTestResult("Mluvčí se změnil. Zkontroluj test znovu na kartě s testem.");
      if (practice.test) {
        const keysValid = practice.passages.every(passage =>
          Array.isArray(passage.answers) &&
          passage.answers.length === (passage.text.match(/___/g) || []).length &&
          passage.answers.every(values => Array.isArray(values) && values.length > 0 && values.every(value => typeof value === "string")) &&
          Array.isArray(passage.wordBank) && passage.wordBank.length === passage.answers.length &&
          (passage.distinctGaps === undefined || (Array.isArray(passage.distinctGaps) &&
            passage.distinctGaps.every(group => Array.isArray(group) && group.length > 1 &&
              group.every(index => Number.isInteger(index) && index >= 0 && index < passage.answers.length)) &&
            new Set(passage.distinctGaps.flat()).size === passage.distinctGaps.flat().length)));
        if (!keysValid) {
          status.textContent = "Test se nepodařilo načíst: zkontrolujte seznamy slov a správných odpovědí.";
          console.error("Test cvičení neodpovídá počtu mezer nebo možností.");
        } else {
          try {
            const savedResult = localStorage.getItem(testResultKey);
            if (savedResult) {
              const parsed = JSON.parse(savedResult);
              const currentResponses = responsesNow();
              if (parsed && parsed.version !== practice.testVersion) {
                const message = "Test se změnil. Zkontroluj své odpovědi a test znovu vyhodnoť.";
                testFeedback.textContent = message;
                const summary = get("homeworkPassageTestSummary");
                if (summary) summary.textContent = message;
              } else if (parsed && Array.isArray(parsed.responses) &&
                  JSON.stringify(parsed.responses) === JSON.stringify(currentResponses)) {
                testResult = evaluateTest(parsed.responses);
                renderTestResult();
              }
            }
          } catch (error) {
            status.textContent = "Uložený výsledek testu se nepodařilo načíst. Zkontroluj test znovu.";
            console.error("Uložený výsledek testu se nepodařilo načíst.", error);
          }
          get("checkStructuredPassageTest").addEventListener("click", () => {
            const responses = responsesNow();
            if (!hasAnyAnswer(responses)) {
              const message = "Nejdřív doplň alespoň jednu odpověď a potom test zkontroluj.";
              invalidateTestResult(message);
              testFeedback.textContent = message;
              showPassageTestWarning(message);
              return;
            }
            const warning = get("structuredPassageTestWarning");
            if (warning) warning.hidden = true;
            testResult = evaluateTest(responses);
            renderTestResult();
            try {
              localStorage.setItem(testResultKey, JSON.stringify({ version: practice.testVersion, responses: testResult.responses }));
              status.textContent = "Výsledek testu je uložen v tomto prohlížeči.";
            } catch (error) {
              status.textContent = "Výsledek se nepodařilo uložit. Můžeš ho odeslat nyní, ale při obnovení stránky se ztratí.";
              console.error("Výsledek testu se nepodařilo uložit.", error);
            }
          });
        }
      }
      passageFields.forEach(field => field.addEventListener("input", () => {
        const testResultRemovalFailed = practice.test &&
          invalidateTestResult("Odpovědi se změnily. Zkontroluj test znovu na kartě s testem.");
        if (loadFailed) return;
        try {
          answers.set(fieldKey(field), field.value);
          localStorage.setItem(passageKey, JSON.stringify(Object.fromEntries(answers)));
          if (!testResultRemovalFailed) status.textContent = "Odpovědi se automaticky ukládají jen v tomto prohlížeči.";
        } catch (error) {
          status.textContent = "Odpovědi se nepodařilo uložit. Před zavřením stránky si je zkopíruj.";
          console.error("Odpovědi se nepodařilo uložit.", error);
        }
      }));
    }
    return { hasValidPassageTest, getPassageTestReport, invalidatePassageTest };
  };

  const mountMenuBuilder = (menu, app) => {
    const root = app.querySelector("#structuredMenuBuilder");
    const status = app.querySelector("#structuredMenuStatus");
    const preview = app.querySelector("#structuredMenuPreview");
    const fields = [...root.querySelectorAll("[data-menu-field]")];
    const key = `${cfg.homeworkKey || `${NOTES_KEY}_homework`}:menu`;
    let loadFailed = false;
    const values = () => Object.fromEntries(fields.map(field => [field.dataset.menuField, field.value.trim()]));
    const report = () => {
      const current = values();
      if (!fields.some(field => field.value.trim())) return "";
      if (menu.requireAnswer && !menu.sections.some(section => section.multiline && current[`${section.id}:dish`])) return "";
      return [
        `${menu.reportTitle || "DENNÍ MENU"}${current.name ? ` – ${current.name}` : ""}`,
        ...menu.sections.map(section => {
          const dish = current[`${section.id}:dish`] || "—";
          const price = current[`${section.id}:price`];
          return menu.questionnaire ? `${section.label}\n${dish}` : `${section.label}: ${dish}${price ? ` – ${price}` : ""}`;
        })
      ].join(menu.questionnaire ? "\n\n" : "\n");
    };
    const updatePreview = () => {
      if (!preview) return;
      const current = values();
      if (!fields.some(field => field.value.trim())) {
        preview.textContent = menu.emptyPreview || "Nejdřív si sestav menu na kartě 4.";
        return;
      }
      preview.innerHTML = `<p class="b1-menu-preview-name">${esc(current.name || menu.previewTitle || "Denní menu")}</p>
        <div class="b1-menu-preview-courses">${menu.sections.map(section => {
          const dish = current[`${section.id}:dish`] || "—";
          const price = current[`${section.id}:price`];
          return `<div class="b1-menu-preview-course"><span class="b1-menu-preview-label">${esc(section.label)}</span><div class="b1-menu-preview-item"><span>${esc(dish)}</span>${price ? `<span class="b1-menu-preview-price">${esc(price)}</span>` : ""}</div></div>`;
        }).join("")}</div>`;
    };
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) ||
            Object.values(parsed).some(value => typeof value !== "string")) {
          throw new Error("Neplatný formát uloženého menu.");
        }
        fields.forEach(field => { field.value = parsed[field.dataset.menuField] || ""; });
      } else if (menu.legacyAnswersKey) {
        const savedAnswers = localStorage.getItem(menu.legacyAnswersKey);
        if (savedAnswers !== null) {
          const answers = JSON.parse(savedAnswers);
          const legacySections = menu.sections.filter(section => Number.isInteger(section.legacyIndex));
          if (!Array.isArray(answers) || answers.length !== legacySections.length || !answers.every(answer => typeof answer === "string")) {
            throw new Error("Neplatný formát uložených odpovědí.");
          }
          legacySections.forEach(section => {
            const field = fields.find(item => item.dataset.menuField === `${section.id}:dish`);
            field.value = answers[section.legacyIndex];
          });
        }
      }
    } catch (error) {
      loadFailed = true;
      status.textContent = menu.loadError || "Uložené menu se nepodařilo načíst. Před zavřením stránky si ho zkopíruj.";
      status.className = "text-sm text-red-300";
      console.error("Uložené menu se nepodařilo načíst.", error);
    }
    root.addEventListener("input", () => {
      updatePreview();
      if (loadFailed) return;
      try {
        localStorage.setItem(key, JSON.stringify(values()));
        status.textContent = menu.savedMessage || "Menu se automaticky ukládá jen v tomto prohlížeči.";
        status.className = "text-sm text-slate-400";
      } catch (error) {
        status.textContent = menu.saveError || "Menu se nepodařilo uložit. Před zavřením stránky si ho zkopíruj.";
        status.className = "text-sm text-red-300";
        console.error("Menu se nepodařilo uložit.", error);
      }
    });
    const next = app.querySelector("#structuredMenuHomework");
    if (next) next.addEventListener("click", () => window.switchTab("tab-homework"));
    updatePreview();
    return report;
  };

  const mountStructured = (data, rootId = "lessonContent") => {
    const app = document.getElementById(rootId);
    if (!data || !app) {
      console.error("Obsah strukturované lekce se nepodařilo načíst.");
      return;
    }

    app.dataset.b1Structured = "true";
    const hasModel = typeof data.model === "string" && data.model.length > 0;
    const hasQuiz = Array.isArray(data.quiz) && data.quiz.length > 0;
    const hasExA = Array.isArray(data.exA) && data.exA.length > 0;
    const hasExB = Array.isArray(data.exB) && data.exB.length > 0;
    const hasPractice = Boolean(data.practice) || Boolean(data.homework && data.homework.sections && data.homework.sections.length);
    const hasHomework = Boolean(data.homework);
    data = { ...data, quiz: data.quiz || [], exA: data.exA || [], exB: data.exB || [], practice: data.practice || {}, homework: data.homework || {} };
    const readingTarget = cfg.topic === "Stravování" ? "tvary ve 4. pádě"
      : data.markLabel || "cílové tvary";
    const topicInstructions = (globalThis.B1_TOPIC_MODEL_INSTRUCTIONS || {})[cfg.topic] || {};
    const modelInstructions = data.modelInstructions || topicInstructions[cfg.number] ||
      `Čti nahlas. Označ ${readingTarget}. Potom odpověz na otázky ke čtení.`;
    const normalize = value => String(value).trim().toLocaleLowerCase("cs-CZ")
      .replace(/[.!?,;:]+$/g, "").replace(/\s+/g, " ");
    const shuffle = values => {
      const result = [...values];
      for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    };
    const genderText = value => `<span data-gender-source="${esc(value)}">${esc(B1Gender.t(value))}</span>`;
    const reviewAttr = key => cfg.review ? `data-review-key="${esc(key)}"` : "";
    const reviewContent = value => cfg.review ? `data-review-content="${esc(JSON.stringify(value))}"` : "";
    // Outlines made only of bare numbers ("1.", "2."…) look like empty answer fields, so they are not shown
    const homeworkOutline = (data.homework.outline || []).filter(item => !/^\s*\d+[.)]?\s*$/.test(item));
    const perItem = Boolean(data.homework.answerPerItem) && homeworkOutline.length > 0;
    // Essay sections (each with a hint and phrases) replace the single textarea and the flat outline/phrase lists
    const essaySections = Array.isArray(data.homework.sections) && data.homework.sections.length ? data.homework.sections : null;
    const taskHomework = essaySections && !data.homework.outline
      ? { ...data.homework, outline: essaySections.map(section => B1Gender.t(section.hint ? `${section.title}: ${section.hint}` : section.title)) }
      : data.homework;
    const questionFields = `<div class="space-y-4">${homeworkOutline.map((question, index) => `<div class="space-y-2"><label for="${index ? `structuredHomeworkSentence${index + 1}` : "structuredHomeworkText"}" class="block font-semibold text-slate-100">${index + 1}. ${esc(question)}</label><textarea id="${index ? `structuredHomeworkSentence${index + 1}` : "structuredHomeworkText"}" class="structured-homework-sentence w-full rounded-xl border border-slate-700 bg-slate-950 p-3 leading-6" rows="2" placeholder="Napiš odpověď…"></textarea></div>`).join("")}</div>`;
    const cardList = sections => sections.map(section => `      <section class="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
        <h3 class="font-bold text-sky-200">${genderText(section.title)}</h3>
        <ul class="mt-2 list-inside list-disc space-y-1 text-slate-300">${section.items.map(item => `<li>${genderText(item)}</li>`).join("")}</ul>
      </section>`).join("");
    const practicePassages = passages => renderPracticePassages(passages, data.practice.test);

    app.innerHTML = `
      <section id="tab-vocab" class="tab-panel space-y-6">
        <article ${reviewAttr("grammar")} class="glass-card rounded-2xl p-5">
          ${B1Grammar.markup(cfg.grammarTopic || "accusative")}
        </article>
        <article class="glass-card space-y-4 rounded-2xl p-5">
          <div class="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div><h2 class="text-xl font-bold"><i class="fa-solid fa-book-open mr-2 text-sky-400"></i>Slovní zásoba: ${data.vocab.length} výrazů</h2><p class="mt-1 text-slate-400">Hledej výraz nebo si zobraz vybranou kategorii.</p></div>
            <div class="flex flex-col gap-2 sm:flex-row">
              <input id="structuredSearch" type="search" placeholder="Hledat výraz…" aria-label="Hledat slovní zásobu" class="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2">
              <select id="structuredCategory" aria-label="Filtrovat kategorii" class="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2">
                <option value="all">Všechny kategorie</option>
                ${data.categories.map(category => `<option value="${esc(category.id)}">${esc(category.label)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div id="structuredVocabGrid" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"></div>
        </article>
        ${hasModel ? `<article ${reviewAttr("model")} ${reviewContent({ title: data.modelTitle, instructions: modelInstructions, model: data.model, marked: data.marked, label: data.markLabel, hint: data.markHint })} class="glass-card space-y-4 rounded-2xl p-5">
          ${modelTextLayout({ title: data.modelTitle, instructions: modelInstructions, textId: "structuredModelText", countId: "structuredMarkCount", speakId: "structuredSpeakModel" })}
        </article>` : ""}
        ${hasQuiz ? `<article class="glass-card space-y-4 rounded-2xl p-5">
          <div><h2 class="text-xl font-bold">Kvíz k porozumění</h2><p class="mt-1 text-slate-400">${esc(data.quizInstructions || "Odpověz na každou otázku. Možnosti A–D se při načtení stránky zamíchají.")}</p></div>
          <div id="structuredQuiz" class="space-y-4"></div>
          <div class="flex flex-wrap items-center gap-2"><button type="button" id="resetStructuredQuiz" class="rounded-lg bg-slate-800 px-4 py-2">Vymazat odpovědi</button><span id="structuredQuizFeedback" aria-live="polite"></span></div>
        </article>` : ""}
      </section>
      ${hasExA ? `<section id="tab-exA" class="tab-panel hidden space-y-5">
        ${exerciseIntro({ count: data.exA.length, instructions: data.exAInstructions || "Doplň správný tvar podle věty. Základní tvar nebo požadované množství je uvedeno v závorce.", progressId: "structuredExAProgress" })}
        <div id="structuredExAList" class="space-y-3"></div>
        ${exerciseActions({ check: "checkStructuredExA", reveal: "revealStructuredExA", reset: "resetStructuredExA", feedback: "structuredExAFeedback" })}
      </section>` : ""}
      ${hasExB ? `<section id="tab-exB" class="tab-panel hidden space-y-5">
        <article class="glass-card rounded-2xl p-5"><h2 class="text-xl font-bold">Cvičení B: Tvoř věty (${data.exB.length} úkolů)</h2><p class="mt-1 text-slate-300">${esc(data.exBInstructions || (data.sharedSentenceBuilding ? "U každého úkolu postupně proveď všech pět změn a napiš celou výslednou větu. Potom ji porovnej s modelovou odpovědí." : "U každého úkolu uprav výchozí větu podle zadání. Zkontroluj kritérium a modelovou odpověď odkryj až po vlastním pokusu."))}</p><p id="structuredExBProgress" class="mt-3 text-sky-300"></p></article>
        <div id="structuredExBList" class="space-y-3"></div>
      </section>` : ""}
      ${hasPractice ? `<section id="tab-practice" class="tab-panel hidden space-y-5">
        <article ${reviewAttr("practice")} ${data.practice.test ? reviewContent(data.practice) : ""} class="glass-card space-y-4 rounded-2xl p-5">
          ${essaySections ? `<h2 class="text-xl font-bold">${genderText(data.homework.title)}</h2><p class="leading-7 text-slate-300">${genderText(data.homework.prompt)}</p><div id="structuredEssayBuilder"></div>` : `<h2 class="text-xl font-bold"><i class="fa-solid fa-comments mr-2 text-sky-400"></i>${genderText(data.practice.title)}</h2>
          <p class="leading-7 text-slate-300">${genderText(data.practice.instructions)}</p>
          ${data.practice.test ? `<p id="structuredPassageTestWarning" class="rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-amber-100" role="alert" tabindex="-1" hidden></p>` : ""}
          ${data.practice.image ? `<figure class="space-y-2"><img data-review-image src="${esc(data.practice.image.src)}" alt="${esc(data.practice.image.alt)}" class="h-auto max-w-full rounded-xl"><figcaption class="text-sm text-slate-400">${genderText(data.practice.image.caption)}</figcaption></figure>` : ""}
          ${data.practice.examples ? `<section class="b1-menu-examples">
            <h3 class="font-bold text-sky-200">${esc(data.practice.examples.title)}</h3>
            <p class="mt-1 text-sm text-slate-400">${esc(data.practice.examples.instructions)}</p>
            <div class="b1-menu-example-grid">${data.practice.examples.menus.map(example => `<article class="b1-menu-example b1-menu-example--${esc(example.style)}">
              <p class="b1-menu-example-type">${esc(example.type)}</p>
              <h4>${esc(example.name)}</h4><p class="b1-menu-example-subtitle">${esc(example.subtitle)}</p>
              <dl>${example.items.map(([course, dish, price]) => `<div><dt>${esc(course)}</dt><dd><span>${esc(dish)}</span><span>${esc(price)}</span></dd></div>`).join("")}</dl>
            </article>`).join("")}</div>
          </section>` : ""}
          ${data.practice.sampleTexts ? `<section class="b1-review-examples">
            <h3 class="font-bold text-sky-200">1. Inspiruj se ukázkovými recenzemi</h3>
            <p class="mt-1 text-sm text-slate-400">Dva různé produkty, dvě zkušenosti. Všimni si, jak je recenze uspořádaná.</p>
            <div class="b1-review-example-grid">${data.practice.sampleTexts.map(sample => `<article class="b1-review-example">
              <header class="b1-review-example-header">
                <span class="b1-review-example-icon" aria-hidden="true"><i class="fa-solid ${esc(sample.icon)}"></i></span>
                <div><p class="b1-review-example-category">${genderText(sample.category)}</p><h4>${genderText(sample.title)}</h4></div>
              </header>
              <p class="b1-review-example-rating"><span aria-hidden="true">${"★".repeat(sample.rating)}${"☆".repeat(5 - sample.rating)}</span> <span>${esc(sample.rating)} z 5 hvězdiček</span></p>
              <div class="b1-review-example-body">${sample.paragraphs.map(paragraph => `<p>${genderText(paragraph)}</p>`).join("")}</div>
            </article>`).join("")}</div>
          </section>` : ""}
          ${data.practice.sort ? `
          <div class="rounded-xl border border-slate-700 bg-slate-900/60 p-4${data.practice.sort.menuStyle ? " b1-menu-sort" : ""}">
            <div class="flex flex-wrap items-center justify-between gap-2"><h3 class="font-bold text-sky-200">${esc(data.practice.sort.title || "Roztřiď bubliny do kategorií")}</h3><span id="structuredSortProgress" class="text-sm text-slate-400" aria-live="polite"></span></div>
            <p class="mt-1 text-sm text-slate-400">Klepni na bublinu a potom na kategorii (nebo bublinu přetáhni). Klepnutím na oblast „Bubliny“ ji vrátíš zpět.</p>
            <div id="structuredSort" class="mt-3 space-y-4"></div>
            <div class="mt-4 flex flex-wrap items-center gap-2"><button type="button" id="checkStructuredSort" class="rounded-lg bg-sky-700 px-4 py-2 font-bold">Zkontrolovat</button><button type="button" id="revealStructuredSort" class="rounded-lg bg-amber-700 px-4 py-2 font-bold">Ukázat řešení</button><button type="button" id="resetStructuredSort" class="rounded-lg bg-slate-800 px-4 py-2">Začít znovu</button><span id="structuredSortFeedback" aria-live="polite"></span></div>
          </div>` : ""}
          ${data.practice.sections && !data.practice.test ? cardList(data.practice.sections) : ""}
          ${data.practice.passages ? `${practicePassages(data.practice.passages)}<p id="structuredPassagesStatus" class="text-sm text-slate-400" aria-live="polite">Odpovědi se ukládají jen v tomto prohlížeči.</p>` : ""}
          ${data.practice.test ? `<div class="flex flex-wrap items-center gap-2"><button type="button" id="checkStructuredPassageTest" class="rounded-lg bg-sky-700 px-4 py-2 font-bold">Zkontrolovat test</button><span id="structuredPassageTestFeedback" class="text-sm text-slate-300" aria-live="polite"></span></div><div id="structuredPassageTestMistakes" class="space-y-3" aria-live="polite"></div>` : ""}
          ${data.practice.recipe ? `<div id="structuredRecipeBuilder"></div>` : ""}
          ${data.practice.menu ? `<section id="structuredMenuBuilder" class="b1-menu-builder">
            <h3 class="b1-menu-heading">${esc(data.practice.menu.title)}</h3>
            <p class="b1-menu-intro">${esc(data.practice.menu.instructions)}</p>
            <label class="b1-menu-name">${esc(data.practice.menu.nameLabel || "Název restaurace")}<input type="text" data-menu-field="name" placeholder="${esc(data.practice.menu.namePlaceholder || "Např. U dobrého oběda")}"></label>
            <div class="b1-menu-sections">${data.practice.menu.sections.map((section, index, sections) => `${section.group && (!index || section.group !== sections[index - 1].group) ? `<h4 class="b1-menu-group">${esc(section.group)}</h4>` : ""}<div class="b1-menu-section">
              <h4>${esc(section.label)}</h4><div class="b1-menu-fields">
                <label><span class="sr-only">${esc(section.label)}</span>${section.multiline ? `<textarea rows="2" data-menu-field="${esc(`${section.id}:dish`)}" placeholder="${esc(section.placeholder || "Napiš odpověď…")}"></textarea>` : `<input type="${section.type === "date" ? "date" : "text"}" data-menu-field="${esc(`${section.id}:dish`)}" placeholder="${esc(section.placeholder || "Napiš název")}">`}</label>
                ${data.practice.menu.showPrices === false ? "" : `<label>Cena<span class="sr-only"> – ${esc(section.label)}</span><input type="text" inputmode="decimal" data-menu-field="${esc(`${section.id}:price`)}" placeholder="např. 120 Kč"></label>`}
              </div></div>`).join("")}</div>
            <p id="structuredMenuStatus" class="text-sm text-slate-400" aria-live="polite">${esc(data.practice.menu.initialMessage || "Menu se ukládá jen v tomto prohlížeči.")}</p>
            ${hasHomework ? `<button type="button" id="structuredMenuHomework" class="b1-menu-next rounded-lg bg-sky-700 px-4 py-2 font-bold text-white hover:bg-sky-600">Pokračovat na domácí úkol →</button>` : ""}
          </section>` : ""}
          ${data.practice.phrases && !essaySections && !data.practice.test ? `<div class="rounded-xl border border-sky-900/60 bg-sky-950/20 p-4"><h3 class="font-bold text-sky-200">Užitečné fráze</h3><ul class="mt-2 list-inside list-disc space-y-1 text-slate-300">${data.practice.phrases.map(item => `<li>${genderText(item)}</li>`).join("")}</ul></div>` : ""}
          ${!data.practice.test && !data.practice.menu && !data.practice.recipe ? `<label for="structuredPracticeText" class="block font-semibold text-slate-100">${esc(data.practice.editorLabel || "Poznámky k aktivitě")}</label>
          <textarea id="structuredPracticeText" rows="8" class="w-full rounded-xl border border-slate-700 bg-slate-950 p-4 leading-7" placeholder="${esc(data.practice.placeholder || "Zapiš si nápady nebo svou přípravu…")}"></textarea>
          <div class="flex flex-wrap items-center gap-2"><button type="button" id="speakStructuredPractice" class="rounded-lg bg-sky-700 px-4 py-2 font-bold">Poslechnout text</button><button type="button" id="clearStructuredPractice" class="rounded-lg bg-slate-800 px-4 py-2">Vymazat</button><span id="structuredPracticeWords" class="text-slate-400" aria-live="polite">0 slov</span>                    <span id="structuredPracticeStatus" class="text-slate-400" aria-live="polite"></span></div>` : ""}`}
                    ${hasHomework && !essaySections && !data.practice.test && !data.practice.menu && !data.practice.recipe ? `<button type="button" id="structuredPracticeHomework" class="mt-5 rounded-lg bg-sky-700 px-4 py-2 font-bold text-white hover:bg-sky-600">Pokračovat na domácí úkol →</button>` : ""}
        </article>
      </section>` : ""}
      ${hasHomework ? `<section id="tab-homework" class="tab-panel hidden space-y-5">
        <article ${reviewAttr("homework")} class="glass-card space-y-4 rounded-2xl p-5">
          <h2 class="text-xl font-bold"><i class="fa-solid fa-house-chimney-user mr-2 text-sky-400"></i>Domácí úkol: ${genderText(data.homework.title)}</h2>
          <p class="leading-7 text-slate-300">${genderText(data.homework.prompt)}</p>
          ${renderHomeworkPrompts(data.homework)}
          ${data.practice.menu ? `<div class="b1-menu-preview"><h3>${esc(data.practice.menu.previewTitle || "Moje denní menu")}</h3><div id="structuredMenuPreview" aria-live="polite"></div></div>` : ""}
          ${homeworkOutline.length && !perItem && !essaySections ? `<div><h3 class="font-bold text-sky-200">${esc(data.homework.outlineTitle || "Osnova")}</h3><ol class="mt-2 list-inside list-decimal space-y-1 text-slate-300">${homeworkOutline.map(item => `<li>${genderText(item)}</li>`).join("")}</ol></div>` : ""}
          ${!essaySections && !data.homework.promptBubbles && (data.homework.phrases || []).length ? `<div><h3 class="font-bold text-sky-200">Užitečné fráze</h3><ul class="mt-2 list-inside list-disc space-y-1 text-slate-300">${data.homework.phrases.map(item => `<li>${genderText(item)}</li>`).join("")}</ul></div>` : ""}
          ${data.homework.links ? `<div class="flex flex-col gap-2">${data.homework.links.map(link => `<a class="text-sky-300 underline" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${esc(link.label)}</a>`).join("")}</div>` : ""}
          ${data.homework.submission ? `<p class="rounded-lg border border-amber-500/20 bg-amber-950/20 p-3 text-amber-100">${genderText(data.homework.submission)}</p>` : ""}
          ${essaySections ? `<div id="structuredEssayReview"></div>` : data.homework.menuOnly ? `<div hidden><span id="structuredHomeworkWords"></span><textarea id="structuredHomeworkText" aria-label="Domácí úkol"></textarea></div>` : `<div class="flex flex-wrap items-center justify-between gap-2">${data.homework.sentenceCount ? `<span class="font-semibold">${esc(data.homework.editorLabel || "Zde napiš svůj text")}</span>` : `<label for="structuredHomeworkText" class="font-semibold">${esc(data.homework.editorLabel || "Zde napiš svůj text")}</label>`}<span id="structuredHomeworkWords" class="font-mono text-amber-300" aria-live="polite"></span></div>
          ${perItem ? questionFields : data.homework.sentenceCount ? `<div class="space-y-2">${Array.from({ length: data.homework.sentenceCount }, (_, index) => `
            <div class="flex items-start gap-3"><label for="${index ? `structuredHomeworkSentence${index + 1}` : "structuredHomeworkText"}" class="w-7 shrink-0 pt-3 text-right font-semibold text-sky-300"><span class="sr-only">Věta </span>${index + 1}.</label><textarea id="${index ? `structuredHomeworkSentence${index + 1}` : "structuredHomeworkText"}" class="structured-homework-sentence min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 p-3 leading-6" rows="2" placeholder="${esc(data.homework.placeholder || "Napiš jednu větu…")}"></textarea></div>`).join("")}</div>`
          : `<textarea id="structuredHomeworkText" rows="12" class="w-full rounded-xl border border-slate-700 bg-slate-950 p-4 leading-7" placeholder="${esc(data.homework.placeholder || "Napiš svůj text…")}"></textarea>`}`}
          <p id="structuredHomeworkStatus" class="text-sm text-slate-400" aria-live="polite">Text se ukládá jen v tomto prohlížeči.</p>
          <div class="flex flex-wrap items-center gap-2"><button type="button" id="mailStructuredHomework" class="rounded-lg bg-sky-700 px-4 py-2 font-bold"><i class="fa-solid fa-paper-plane mr-2"></i>Odeslat k opravě e-mailem</button><button type="button" id="copyStructuredHomework" class="rounded-lg bg-slate-800 px-4 py-2"><i class="fa-regular fa-copy mr-2"></i>Kopírovat text</button></div>
          <p class="text-xs text-slate-500">Tlačítko otevře tvůj e-mailový program s připravenou zprávou.</p>
          ${data.practice.test ? `<details class="rounded-xl border border-sky-900/60 bg-sky-950/20 p-4"><summary class="cursor-pointer font-bold text-sky-200">Výsledek testu</summary><div id="homeworkPassageTestSummary" class="mt-2 whitespace-pre-line text-sm text-slate-300" aria-live="polite">Nejdřív dokonči a zkontroluj test na kartě s testem.</div></details>` : ""}
        </article>
      </section>` : ""}`;

    B1Grammar.loadSummaries(app);
    const get = id => document.getElementById(id);
    const { hasValidPassageTest, getPassageTestReport, invalidatePassageTest } = mountPracticePassages(data.practice, app);
    const getMenuReport = data.practice.menu ? mountMenuBuilder(data.practice.menu, app) : () => "";
    const renderVocabulary = () => {
      const query = get("structuredSearch").value.trim().toLocaleLowerCase("cs-CZ");
      const category = get("structuredCategory").value;
      const items = data.vocab.filter(item => (category === "all" || item[5] === category) &&
        [...item.slice(0, 5), item[6] || ""].some(value => value.toLocaleLowerCase("cs-CZ").includes(query)));
      get("structuredVocabGrid").innerHTML = items.length ? items.map(item => vocabCard({
        word: item[0], badge: item[1], translation: item[2], form: item[3],
        formLabel: data.vocabFormLabel || (/^(podstatné jméno|přídavné jméno|mužský rod|ženský rod|střední rod)/.test(item[1]) ? "4. pád" : "Slovníkový tvar"),
        example: item[4], note: item[6], reviewAttributes: reviewAttr(`vocab-${item[0]}`)
      })).join("") : `<p class="col-span-full py-8 text-center text-slate-400">Žádná slovíčka neodpovídají hledání.</p>`;
    };
    let quizChecked = false;
    const renderQuiz = (preserve = false) => {
      const selectedOptions = preserve ? new Map([...app.querySelectorAll('#structuredQuiz input[type="radio"]:checked')].map(input => [input.name, input.dataset.optionIndex])) : new Map();
      get("structuredQuiz").innerHTML = data.quiz.map((question, index) => {
        const options = shuffle(question.options.map((text, optionIndex) => ({ text, optionIndex, correct: optionIndex === question.answer })));
        return `<fieldset ${reviewAttr(`quiz-${index + 1}`)} ${reviewContent(question)} class="rounded-xl border border-slate-700 bg-slate-950/50 p-4"><legend class="px-1 font-bold">${index + 1}. ${esc(B1Gender.t(question.question))}</legend><div class="mt-3 grid gap-2 sm:grid-cols-2">${options.map((option, i) => `<label class="flex cursor-pointer gap-2 rounded-lg border border-slate-700 p-3 hover:bg-slate-800"><input type="radio" name="structuredQuiz-${index}" value="${option.correct}" data-option-index="${option.optionIndex}"${selectedOptions.get(`structuredQuiz-${index}`) === String(option.optionIndex) ? " checked" : ""}><span><b>${String.fromCharCode(65 + i)}.</b> ${esc(B1Gender.t(option.text))}</span></label>`).join("")}</div></fieldset>`;
      }).join("");
      if (preserve && quizChecked) checkStructuredQuiz();
    };
    const updateProgress = () => {
      const inputsA = [...app.querySelectorAll(".structured-exA-input")];
      const inputsB = [...app.querySelectorAll(data.sharedSentenceBuilding ? ".sentence-input" : ".structured-exB-input")];
      if (hasExA) get("structuredExAProgress").textContent = `Vyplněno ${inputsA.filter(input => input.value.trim()).length} z ${inputsA.length}`;
      if (hasExB) get("structuredExBProgress").textContent = `Zpracováno ${inputsB.filter(input => input.value.trim()).length} z ${inputsB.length}`;
    };
    const renderExercises = (preserve = false) => {
      const previousGapAnswers = preserve ? new Map([...app.querySelectorAll(".structured-exA-input")].map(input => [`${input.closest("article").dataset.exerciseIndex}:${input.dataset.gapIndex || 0}`, input.value])) : new Map();
      const previousAnswers = preserve ? new Map([...app.querySelectorAll(".structured-exB-input")].map(input => [input.closest("article").dataset.exerciseIndex, input.value])) : new Map();
      if (hasExA) get("structuredExAList").innerHTML = data.exA.map((exercise, index) => {
        if (Array.isArray(exercise[1])) {
          const parts = exercise[0].split("___");
          if (parts.length !== exercise[1].length + 1) throw new Error(`Nesprávný počet odpovědí ve cvičení A, věta ${index + 1}.`);
          const sentence = parts.map((part, gap) => {
            if (gap === exercise[1].length) return esc(part);
            const answer = exercise[1][gap];
            const width = Math.min(360, Math.max(100, [...answer].length * 11 + 24));
            const alternatives = (exercise[2] || [])[gap] || [];
            return `${esc(part)}<input type="text" class="structured-exA-input mx-1 inline-block max-w-full rounded-lg border border-slate-600 bg-slate-950 px-2 py-1 text-center text-sky-100" style="width:${width}px" data-answer="${esc(answer)}" data-alternatives="${esc(JSON.stringify(alternatives))}" data-gap-index="${gap}" aria-label="Odpověď ${index + 1}, mezera ${gap + 1}">`;
          }).join("");
          return `<article ${reviewAttr(`exA-${index + 1}`)} data-exercise-index="${index}" class="glass-card rounded-xl p-4"><p class="whitespace-pre-line text-base leading-9"><b class="mr-2 text-sky-300">${index + 1}.</b>${sentence}</p><p class="structured-exA-result mt-2 text-sm" aria-live="polite"></p></article>`;
        }
        const [before, after] = exercise[0].split("___");
        const answer = exercise[1];
        const width = Math.min(360, Math.max(100, [...answer].length * 11 + 24));
        const alternatives = exercise[2] ? ` data-alternatives="${esc(JSON.stringify(exercise[2]))}"` : "";
        return `<article ${reviewAttr(`exA-${index + 1}`)} data-exercise-index="${index}" class="glass-card rounded-xl p-4"><p class="whitespace-pre-line text-base leading-9"><b class="mr-2 text-sky-300">${index + 1}.</b>${esc(before)}<input type="text" class="structured-exA-input mx-1 inline-block max-w-full rounded-lg border border-slate-600 bg-slate-950 px-2 py-1 text-center text-sky-100" style="width:${width}px" data-answer="${esc(answer)}"${alternatives} aria-label="Odpověď ${index + 1}">${esc(after)}</p><p class="structured-exA-result mt-2 text-sm" aria-live="polite"></p></article>`;
      }).join("");
      if (hasExB && data.sharedSentenceBuilding) {
        if (!get("structuredExBList").querySelector("[data-sentence-index]")) {
          mountSentenceBuilding(data.exB, "structuredExBList");
        }
      } else if (hasExB) {
        get("structuredExBList").innerHTML = data.exB.map((task, index) => `
        <article ${reviewAttr(`exB-${index + 1}`)} data-exercise-index="${index}" class="glass-card space-y-3 rounded-xl p-4">
          <h3 class="font-bold text-sky-300">Úkol ${index + 1}</h3>
          <p class="rounded-lg bg-slate-950 p-3"><b>Původní věta:</b> ${esc(B1Gender.t(task.start))}</p>
          ${task.changes ? `<div class="rounded-lg border border-sky-900/60 bg-sky-950/20 p-3"><b>Postupně proveď všech pět změn:</b><ol class="mt-2 list-decimal space-y-1 pl-5">${task.changes.map(change => `<li>${esc(B1Gender.t(change))}</li>`).join("")}</ol></div>` : `<p class="rounded-lg border border-sky-900/60 bg-sky-950/20 p-3"><b>Co udělat:</b> ${esc(task.change)}</p>`}
          <textarea class="structured-exB-input w-full rounded-lg border border-slate-700 bg-slate-950 p-3 leading-6" rows="2" placeholder="Napiš celou novou větu…" aria-label="Nová věta ${index + 1}"></textarea>
          <div class="flex flex-wrap items-center gap-2"><button type="button" class="structured-check-exB rounded-lg bg-sky-700 px-3 py-2 font-bold">Zkontrolovat</button>          <button type="button" class="structured-reveal-model rounded-lg bg-slate-800 px-3 py-2">Ukázat model</button><span class="structured-exB-feedback text-sm" aria-live="polite"></span></div>
          <p class="structured-model-answer hidden rounded-lg border border-emerald-800/60 bg-emerald-950/30 p-3 leading-6"><b>Modelová odpověď:</b> ${esc(B1Gender.t(task.model))}</p>
        </article>`).join("");
      }
      if (preserve) {
        app.querySelectorAll(".structured-exA-input").forEach(input => { input.value = previousGapAnswers.get(`${input.closest("article").dataset.exerciseIndex}:${input.dataset.gapIndex || 0}`) || ""; });
        app.querySelectorAll(".structured-exB-input").forEach(input => { input.value = previousAnswers.get(input.closest("article").dataset.exerciseIndex) || ""; });
      }
      updateProgress();
    };

    if (hasModel) {
      const model = get("structuredModelText");
      model.textContent = data.model.replace(/\*\*/g, "");
      if (data.marked === undefined) {
        B1Marking.setupReading("structuredModelText", "structuredMarkCount");
      } else {
        B1Marking.setup("structuredModelText", "structuredMarkCount", data.marked, data.markLabel || "slov ve 4. pádě", data.markHint);
      }
      get("structuredSpeakModel").addEventListener("click", () => speakText(B1Gender.t(data.model).replace(/\*\*/g, ""), "structuredQuizFeedback"));
    }
    renderVocabulary();
    if (hasQuiz) renderQuiz();
    renderExercises();
    get("structuredSearch").addEventListener("input", renderVocabulary);
    get("structuredCategory").addEventListener("change", renderVocabulary);
    get("structuredVocabGrid").addEventListener("click", event => {
      const button = event.target.closest(".structured-speak");
      if (button) speakText(button.dataset.word, "structuredPracticeStatus");
    });
    B1Gender.onChange(() => {
      app.querySelectorAll("[data-gender-source]").forEach(element => { element.textContent = B1Gender.t(element.dataset.genderSource); });
      renderVocabulary();
      if (hasQuiz) renderQuiz(true);
      renderExercises(true);
      invalidatePassageTest();
    });
    const checkStructuredQuiz = () => {
      quizChecked = true;
      let correct = 0;
      data.quiz.forEach((_, index) => {
        const options = app.querySelectorAll(`input[name="structuredQuiz-${index}"]`);
        const selected = [...options].find(input => input.checked);
        B1Quiz.radios(options, input => input.value === "true");
        if (selected && selected.value === "true") correct++;
      });
      get("structuredQuizFeedback").textContent = `Správně: ${correct} z ${data.quiz.length}.`;
      get("structuredQuizFeedback").className = correct === data.quiz.length ? "text-emerald-300" : "text-amber-300";
    };
    if (hasQuiz) {
    get("structuredQuiz").addEventListener("change", checkStructuredQuiz);
    get("resetStructuredQuiz").addEventListener("click", () => {
      const inputs = app.querySelectorAll('#structuredQuiz input[type="radio"]');
      B1Quiz.clear(inputs);
      inputs.forEach(input => { input.checked = false; });
      quizChecked = false;
      get("structuredQuizFeedback").textContent = "";
    });
    }
    if (hasExA) {
    get("structuredExAList").addEventListener("input", updateProgress);
    get("checkStructuredExA").addEventListener("click", () => {
      let correct = 0;
      const inputs = app.querySelectorAll(".structured-exA-input");
      app.querySelectorAll("#structuredExAList article").forEach(article => {
        let allCorrect = true;
        article.querySelectorAll(".structured-exA-input").forEach(input => {
          const alternatives = input.dataset.alternatives ? JSON.parse(input.dataset.alternatives) : [];
          const ok = [input.dataset.answer, ...alternatives].some(answer => normalize(input.value) === normalize(answer));
          input.classList.toggle("answer-correct", ok);
          input.classList.toggle("answer-incorrect", !ok);
          if (ok) correct++;
          else allCorrect = false;
        });
        const result = article.querySelector(".structured-exA-result");
        result.textContent = allCorrect ? "Správně." : "Zkontroluj tvar a větu.";
        result.className = `structured-exA-result mt-2 text-sm ${allCorrect ? "text-emerald-300" : "text-rose-300"}`;
      });
      get("structuredExAFeedback").textContent = `Správně: ${correct} z ${inputs.length}.`;
    });
    get("revealStructuredExA").addEventListener("click", () => {
      app.querySelectorAll(".structured-exA-input").forEach(input => { input.value = input.dataset.answer; input.classList.remove("answer-incorrect"); input.classList.add("answer-correct"); });
      app.querySelectorAll(".structured-exA-result").forEach(result => { result.textContent = "Řešení."; result.className = "structured-exA-result mt-2 text-sm text-sky-300"; });
      updateProgress();
      get("structuredExAFeedback").textContent = "Zobrazena všechna řešení.";
    });
    get("resetStructuredExA").addEventListener("click", () => {
      app.querySelectorAll(".structured-exA-input").forEach(input => { input.value = ""; input.classList.remove("answer-correct", "answer-incorrect"); });
      app.querySelectorAll(".structured-exA-result").forEach(result => { result.textContent = ""; });
      get("structuredExAFeedback").textContent = "";
      updateProgress();
    });
    }
    const exBList = get("structuredExBList");
    if (hasExB) {
    exBList.addEventListener("input", updateProgress);
    exBList.addEventListener("click", event => {
      const article = event.target.closest("article");
      const check = event.target.closest(".structured-check-exB");
      if (check) {
        const index = Number(article.dataset.exerciseIndex);
        const task = data.exB[index];
        const input = article.querySelector(".structured-exB-input");
        const feedback = article.querySelector(".structured-exB-feedback");
        if (!input.value.trim()) {
          feedback.textContent = "Nejdřív napiš větu.";
          feedback.className = "structured-exB-feedback text-sm text-slate-400";
          return;
        }
        const accepted = [task.model, ...(task.accept || [])].map(answer => normalize(B1Gender.t(answer)));
        const ok = accepted.includes(normalize(input.value));
        input.classList.toggle("answer-correct", ok);
        input.classList.toggle("answer-incorrect", !ok && !task.changes);
        feedback.textContent = ok ? "Správně." : "Liší se od modelu – zkontroluj tvary nebo si zobraz model (jiná správná věta je také možná).";
        feedback.className = `structured-exB-feedback text-sm ${ok ? "text-emerald-300" : "text-amber-300"}`;
        return;
      }
      const reveal = event.target.closest(".structured-reveal-model");
      if (!reveal) return;
      const modelAnswer = article.querySelector(".structured-model-answer");
      modelAnswer.classList.toggle("hidden");
      reveal.textContent = modelAnswer.classList.contains("hidden") ? "Ukázat model" : "Skrýt model";
    });
    exBList.addEventListener("input", event => {
      if (!event.target.matches(".structured-exB-input")) return;
      event.target.classList.remove("answer-correct", "answer-incorrect");
      event.target.closest("article").querySelector(".structured-exB-feedback").textContent = "";
    });
    }
    const sortConfig = data.practice.sort;
    if (sortConfig) {
      const sortRoot = get("structuredSort");
      const sortItems = shuffle(sortConfig.items.map((item, id) => ({ id, text: item[0], cats: [].concat(item[1]), zone: "pool", state: "" })));
      let selectedId = null;
      const bubbleHtml = item => {
        const tone = item.state === "ok" ? "border-emerald-500 bg-emerald-900/50 text-emerald-100"
          : item.state === "bad" ? "border-rose-500 bg-rose-900/50 text-rose-100"
          : "border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700";
        const ring = item.id === selectedId ? " ring-2 ring-sky-400" : "";
        return `<button type="button" draggable="true" data-id="${item.id}" class="sort-bubble cursor-grab rounded-full border px-3 py-1.5 text-sm font-semibold ${tone}${ring}">${esc(item.text)}</button>`;
      };
      const zoneHtml = (zone, label, extra) => `<div data-zone="${esc(zone)}" class="sort-zone min-h-[4.5rem] rounded-xl border border-dashed border-slate-600 bg-slate-950/50 p-3 ${extra || ""}"><button type="button" class="sort-zone-target mb-2 text-left text-sm font-bold text-sky-200" aria-label="${esc(`Přesunout vybranou položku: ${label}`)}">${esc(label)}</button><div class="flex flex-wrap gap-2">${sortItems.filter(item => item.zone === zone).map(bubbleHtml).join("")}</div></div>`;
      const renderSort = () => {
        const placed = sortItems.filter(item => item.zone !== "pool").length;
        get("structuredSortProgress").textContent = `Roztříděno ${placed} z ${sortItems.length}`;
        sortRoot.innerHTML = zoneHtml("pool", "Bubliny", "bg-slate-900") +
          `<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">${sortConfig.categories.map(category => zoneHtml(category.id, category.label)).join("")}</div>`;
      };
      const moveItem = (id, zone) => {
        const item = sortItems.find(entry => entry.id === id);
        if (!item) return;
        item.zone = zone;
        item.state = "";
        selectedId = null;
        get("structuredSortFeedback").textContent = "";
        renderSort();
      };
      sortRoot.addEventListener("click", event => {
        const bubble = event.target.closest(".sort-bubble");
        if (bubble) {
          const id = Number(bubble.dataset.id);
          selectedId = selectedId === id ? null : id;
          renderSort();
          return;
        }
        const zone = event.target.closest(".sort-zone");
        if (zone && selectedId !== null) moveItem(selectedId, zone.dataset.zone);
      });
      sortRoot.addEventListener("dragstart", event => {
        const bubble = event.target.closest(".sort-bubble");
        if (bubble) event.dataTransfer.setData("text/plain", bubble.dataset.id);
      });
      sortRoot.addEventListener("dragover", event => { if (event.target.closest(".sort-zone")) event.preventDefault(); });
      sortRoot.addEventListener("drop", event => {
        const zone = event.target.closest(".sort-zone");
        if (!zone) return;
        event.preventDefault();
        moveItem(Number(event.dataTransfer.getData("text/plain")), zone.dataset.zone);
      });
      get("checkStructuredSort").addEventListener("click", () => {
        let correct = 0;
        sortItems.forEach(item => {
          item.state = item.zone === "pool" ? "" : item.cats.includes(item.zone) ? "ok" : "bad";
          if (item.state === "ok") correct++;
        });
        selectedId = null;
        renderSort();
        const left = sortItems.filter(item => item.zone === "pool").length;
        const feedback = get("structuredSortFeedback");
        feedback.textContent = `Správně: ${correct} z ${sortItems.length}.${left ? ` Ještě zbývá roztřídit: ${left}.` : ""}`;
        feedback.className = correct === sortItems.length ? "text-emerald-300" : "text-amber-300";
      });
      get("revealStructuredSort").addEventListener("click", () => {
        sortItems.forEach(item => { item.zone = item.cats[0]; item.state = "ok"; });
        selectedId = null;
        renderSort();
        get("structuredSortFeedback").textContent = "Zobrazeno správné řešení.";
        get("structuredSortFeedback").className = "text-sky-300";
      });
      get("resetStructuredSort").addEventListener("click", () => {
        sortItems.forEach(item => { item.zone = "pool"; item.state = ""; });
        selectedId = null;
        get("structuredSortFeedback").textContent = "";
        renderSort();
      });
      renderSort();
    }
    if (hasPractice && !essaySections && !data.practice.test && !data.practice.menu && !data.practice.recipe) {
      const practice = get("structuredPracticeText");
      const updatePracticeCount = () => {
        const count = practice.value.trim() ? practice.value.trim().split(/\s+/).length : 0;
        get("structuredPracticeWords").textContent = `${count} slov`;
      };
      practice.addEventListener("input", updatePracticeCount);
      get("speakStructuredPractice").addEventListener("click", () => speakText(practice.value, "structuredPracticeStatus"));
      get("clearStructuredPractice").addEventListener("click", () => { practice.value = ""; updatePracticeCount(); });
    }
    const practiceHomeworkButton = get("structuredPracticeHomework");
    if (practiceHomeworkButton) practiceHomeworkButton.addEventListener("click", () => {
      if (data.practice.transferToHomework) {
        const text = get("structuredPracticeText").value.trim();
        const homework = get("structuredHomeworkText");
        const existing = homework.value.trim();
        if (text && existing !== text && !existing.endsWith(`\n\n${text}`)) {
          if (existing && !window.confirm("V domácím úkolu už máš text. Chceš k němu připojit poznámky z karty 4?")) return;
          homework.value = existing ? `${existing}\n\n${text}` : text;
          homework.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
      window.switchTab("tab-homework");
    });
    if (essaySections) {
      mountEssay(data.homework, app, { continueToHomework: true });
      return;
    }
    if (!hasHomework) return;

    const homework = get("structuredHomeworkText");
    const homeworkKey = cfg.homeworkKey || `${NOTES_KEY}_homework`;
    const homeworkStatus = get("structuredHomeworkStatus");
    const homeworkSentences = [...app.querySelectorAll(".structured-homework-sentence")];
    const sentenceKey = `${homeworkKey}:sentences`;
    let homeworkLoadFailed = false;
    const homeworkQuestions = data.homework.answerPerItem ? homeworkOutline : null;
    const homeworkText = () => {
      if (homeworkSentences.length && homeworkQuestions) {
        if (!homeworkSentences.some(field => field.value.trim())) return "";
        return homeworkSentences.map((field, index) => `${index + 1}. ${homeworkQuestions[index]}\nOdpověď: ${field.value.trim() || "(bez odpovědi)"}`).join("\n\n");
      }
      return homeworkSentences.length
        ? homeworkSentences.map((field, index) => field.value.trim() ? `${index + 1}. ${field.value.trim()}` : "").filter(Boolean).join("\n")
        : homework.value;
    };
    try {
      if (homeworkSentences.length) {
        const saved = localStorage.getItem(sentenceKey);
        if (saved !== null) {
          const sentences = JSON.parse(saved);
          if (!Array.isArray(sentences) || sentences.length !== homeworkSentences.length || !sentences.every(value => typeof value === "string")) {
            throw new Error("Neplatný formát uložených vět.");
          }
          homeworkSentences.forEach((field, index) => { field.value = sentences[index]; });
        } else {
          const previousText = localStorage.getItem(homeworkKey);
          if (previousText) {
            homework.value = previousText;
            homeworkStatus.textContent = "Původní text je v prvním poli. Můžeš ho rozdělit do jednotlivých vět.";
          }
        }
      } else {
        homework.value = localStorage.getItem(homeworkKey) || "";
      }
    } catch (error) {
      homeworkLoadFailed = true;
      homeworkStatus.textContent = "Uložený domácí úkol se nepodařilo načíst. Nový text si zkopíruj před zavřením stránky.";
      console.error("Uložený domácí úkol se nepodařilo načíst.", error);
    }
    const countSentences = text => text.replace(/^\s*\d+[.)]\s*/gm, "")
      .split(/[.!?…]+(?:\s|$)/).filter(part => /\p{L}/u.test(part)).length;
    const updateHomeworkCount = () => {
      if (homeworkSentences.length) {
        const filled = homeworkSentences.filter(field => field.value.trim()).length;
        get("structuredHomeworkWords").textContent = `Vyplněno ${filled} / ${homeworkSentences.length}`;
        return;
      }
      const target = data.homework.wordCount;
      const sentenceTarget = target && /^(\d+)\s*vět/.exec(target);
      if (sentenceTarget) {
        get("structuredHomeworkWords").textContent = `${countSentences(homework.value)} / ${sentenceTarget[1]} vět`;
        return;
      }
      const count = homework.value.trim() ? homework.value.trim().split(/\s+/).length : 0;
      const countLabel = target && /^\d+(?:[–-]\d+)?$/.test(target)
        ? `${count} / ${target} slov`
        : target ? `${count} slov · cíl: ${target}` : `${count} slov`;
      get("structuredHomeworkWords").textContent = countLabel;
    };
    const saveHomework = () => {
      homeworkStatus.className = "text-sm text-slate-400";
      updateHomeworkCount();
      if (homeworkLoadFailed) {
        homeworkStatus.textContent = "Text se neukládá, protože se nepodařilo načíst uložený úkol. Zkopíruj si ho před zavřením stránky.";
        return;
      }
      try {
        if (homeworkSentences.length) {
          localStorage.setItem(sentenceKey, JSON.stringify(homeworkSentences.map(field => field.value)));
        } else {
          localStorage.setItem(homeworkKey, homework.value);
        }
        homeworkStatus.textContent = "Text se automaticky ukládá jen v tomto prohlížeči.";
      } catch (error) {
        homeworkStatus.textContent = "Text se nepodařilo uložit. Zkopíruj si ho před zavřením stránky.";
      }
    };
    (homeworkSentences.length ? homeworkSentences : [homework]).forEach(field => field.addEventListener("input", saveHomework));
    const homeworkWithWordCount = () => {
      const text = homeworkText();
      if (!data.homework.includeWordCount || !text.trim()) return text;
      const count = text.trim().split(/\s+/).length;
      return `Počet slov: ${count}${data.homework.wordCount ? ` / ${data.homework.wordCount} slov` : " slov"}\n\n${text}`;
    };
    const copyHomework = () => copyText(data.homework.menuOnly ? getMenuReport() : homeworkWithWordCount());
    setupHomeworkPrompts(app, data.homework, homework);
    get("copyStructuredHomework").addEventListener("click", async () => {
      homeworkStatus.className = "text-sm text-slate-400";
      homeworkStatus.textContent = !(data.homework.menuOnly ? getMenuReport() : homeworkText()).trim() ? (data.homework.menuOnly ? "Nejdřív vyplň dotazník." : "Nejdřív napiš text.")
        : await copyHomework() ? "Text je zkopírovaný do schránky." : "Kopírování se nezdařilo – označ text a zkopíruj ho ručně.";
    });
    const canSubmitHomework = () => {
      homeworkStatus.className = "text-sm text-slate-400";
      if (!hasValidPassageTest()) {
        requirePassageTest(homeworkStatus, "tab-practice");
        return false;
      }
      if (data.homework.menuOnly) {
        if (!getMenuReport().trim()) {
          homeworkStatus.textContent = "Nejdřív odpověz na otázky v dotazníku na kartě 4.";
          homeworkStatus.className = "text-sm text-red-300";
          return false;
        }
        return true;
      }
      if (!homeworkText().trim()) {
        homeworkStatus.textContent = "Nejdřív napiš domácí úkol.";
        homeworkStatus.className = "text-sm text-red-300";
        return false;
      }
      return true;
    };
    const homeworkSubmission = () => {
      const result = getPassageTestReport();
      const menu = getMenuReport();
      if (data.homework.menuOnly) return [result, menu].filter(Boolean).join("\n\n");
      const text = homeworkWithWordCount();
      return [result, menu, result || menu ? `DOMÁCÍ ÚKOL\n${text}` : text].filter(Boolean).join("\n\n");
    };
    setupHomeworkCorrection(get("mailStructuredHomework"), homeworkSubmission, homeworkStatus,
      homeworkTaskText(data.homework), data.practice.test || data.homework.menuOnly ? canSubmitHomework : null);
    updateHomeworkCount();
  };

  const mountSentenceBuilding = (tasks, rootId) => {
    const root = document.getElementById(rootId);
    if (!root || !Array.isArray(tasks) || tasks.some(task => !Array.isArray(task.changes) || task.changes.length !== 5)) {
      console.error("Cvičení B se nepodařilo načíst: očekává se pět změn u každé věty.");
      return;
    }
    const genderText = value => `<span data-sentence-gender="${esc(value)}">${esc(B1Gender.t(value))}</span>`;
    root.innerHTML = tasks.map((task, index) => `
      <article data-review-key="exB-${index + 1}" data-review-content="${esc(JSON.stringify(task))}" data-sentence-index="${index}" class="glass-card space-y-3 rounded-xl p-4 sm:p-5">
        <h3 class="font-bold text-sky-300">Úkol ${index + 1}</h3>
        <p class="rounded-lg bg-slate-950 p-3"><b>Původní věta:</b> ${genderText(task.start)}</p>
        <div class="rounded-lg border border-sky-900/60 bg-sky-950/20 p-3"><b>Postupně proveď všech pět změn:</b><ol class="mt-2 list-decimal space-y-1 pl-5">${task.changes.map(change => `<li>${genderText(change)}</li>`).join("")}</ol></div>
        <textarea class="sentence-input w-full rounded-lg border border-slate-700 bg-slate-950 p-3 leading-6" rows="2" placeholder="Napiš celou novou větu…" aria-label="Nová věta ${index + 1}"></textarea>
        <div class="flex flex-wrap items-center gap-2"><button type="button" class="sentence-check rounded-lg bg-sky-700 px-3 py-2 font-bold">Zkontrolovat</button><button type="button" class="sentence-reveal rounded-lg bg-slate-800 px-3 py-2">Ukázat model</button><span class="sentence-feedback text-sm" aria-live="polite"></span></div>
        <p class="sentence-model hidden rounded-lg border border-emerald-800/60 bg-emerald-950/30 p-3 leading-6"><b>Modelová odpověď:</b> ${genderText(task.model)}</p>
      </article>`).join("");
    const normalize = value => value.trim().toLocaleLowerCase("cs-CZ").replace(/[.!?,;:]+$/g, "").replace(/\s+/g, " ");
    root.addEventListener("input", event => {
      if (!event.target.matches(".sentence-input")) return;
      const feedback = event.target.closest("[data-sentence-index]").querySelector(".sentence-feedback");
      feedback.textContent = "";
      feedback.classList.remove("b1-feedback-success");
    });
    root.addEventListener("click", event => {
      const card = event.target.closest("[data-sentence-index]");
      if (!card || !root.contains(card)) return;
      if (event.target.closest(".sentence-reveal")) card.querySelector(".sentence-model").classList.toggle("hidden");
      if (event.target.closest(".sentence-check")) {
        const answer = card.querySelector(".sentence-input").value;
        const task = tasks[Number(card.dataset.sentenceIndex)];
        const matches = Boolean(answer.trim()) && [task.model, ...(task.alternatives || [])]
          .some(model => normalize(answer) === normalize(B1Gender.t(model)));
        const feedback = card.querySelector(".sentence-feedback");
        feedback.classList.toggle("b1-feedback-success", matches);
        feedback.textContent = !answer.trim() ? "Nejdřív napiš svou odpověď."
          : matches ? "Tvoje věta odpovídá modelu."
          : "Porovnej svou větu s pěti kroky a modelem. Správných řešení může být více.";
      }
    });
    B1Gender.onChange(() => {
      root.querySelectorAll("[data-sentence-gender]").forEach(element => {
        element.textContent = B1Gender.t(element.dataset.sentenceGender);
      });
      root.querySelectorAll(".sentence-feedback").forEach(feedback => {
        feedback.textContent = "";
        feedback.classList.remove("b1-feedback-success");
      });
    });
  };

  const mountFamily = DATA => {
    if (!DATA) {
      console.error("Obsah lekce se nepodařilo načíst.");
      return;
    }

    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
    const genderText = value => `<span data-family-gender="${esc(value)}">${esc(B1Gender.t(value))}</span>`;
    const normalize = value => String(value).trim().toLocaleLowerCase("cs-CZ")
      .replace(/[.!?,;:]+$/g, "").replace(/\s+/g, " ");
    const wordCount = value => value.trim() ? value.trim().split(/\s+/).length : 0;
    const shuffle = values => {
      const result = [...values];
      for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    };
    let activeFilter = "all";

    const renderVocab = () => {
      const query = $("#vocabSearch").value.trim().toLocaleLowerCase("cs-CZ");
      const items = DATA.vocab.filter(item => (activeFilter === "all" || item.category === activeFilter) &&
        (query === "" || [item.cz, item.en, item.example, item.note || ""].some(value =>
          value.toLocaleLowerCase("cs-CZ").includes(query))));
      $("#vocabGrid").innerHTML = items.length ? items.map(item => `
        <article ${cfg.review ? `data-review-key="${esc(`vocab-${item.cz}`)}"` : ""} class="glass-card rounded-xl p-4">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2"><button class="speak-word rounded-lg bg-sky-900/60 px-2.5 py-2 text-sky-300" data-speak="${esc(item.cz)}" aria-label="Přehrát ${esc(item.cz)}"><i class="fa-solid fa-volume-high"></i></button><h3 class="font-bold">${esc(item.cz)}</h3></div>
            ${vocabBadge(item.pos, ["noun", "phrase"].includes(item.category) && normalize(item.cz) === normalize(item.answer) ? item.hint : "", "text-[10px]")}
          </div>
          <p class="mt-2 text-sm text-sky-300">${esc(item.en)}</p>
          <p class="mt-3 rounded-lg bg-slate-900 p-3 text-sm italic leading-6 text-slate-300">${esc(item.example)}</p>
          ${item.note ? `<p class="mt-2 text-xs leading-5 text-amber-200">${esc(item.note)}</p>` : ""}
        </article>`).join("") : `<p class="col-span-full py-8 text-center text-slate-400">Žádná slovíčka neodpovídají hledání.</p>`;
    };
    const renderModel = () => {
      const model = B1Gender.t(DATA.model);
      $("#modelText").classList.add("whitespace-pre-line");
      $("#modelText").textContent = model.replace(/\*\*/g, "");
      const phrases = (model.match(/\*\*(.*?)\*\*/g) || []).map(piece => {
        const words = piece.slice(2, -2).split(/\s+/);
        // A lone se/si is itself the target; only se/si next to a verb is context
        return words.length === 1 ? words[0] : words.map(word => /^(se|si)$/i.test(word) ? `~${word}` : word).join(" ");
      });
      B1Marking.setup("modelText", "markCount", phrases, "slov v minulém čase");
    };
    let quizChecked = false;
    const renderQuiz = (preserve = false) => {
      const selectedOptions = preserve ? new Map($$('#quizList input[type="radio"]:checked').map(input => [input.name, input.value])) : new Map();
      $("#quizList").innerHTML = DATA.quiz.map((item, index) => `
        <fieldset ${cfg.review ? `data-review-key="quiz-${index + 1}"` : ""} class="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <legend class="px-1 font-bold">${index + 1}. ${esc(B1Gender.t(item.question))}</legend>
          <div class="mt-3 grid gap-2 sm:grid-cols-2">${shuffle(item.options).map((option, optionIndex) => `
            <label class="flex cursor-pointer gap-2 rounded-lg border border-slate-800 p-3 text-sm hover:bg-slate-800">
              <input type="radio" name="quiz-${index}" value="${esc(option)}"${selectedOptions.get(`quiz-${index}`) === option ? " checked" : ""}><span><b>${String.fromCharCode(65 + optionIndex)}.</b> ${esc(B1Gender.t(option))}</span>
            </label>`).join("")}</div>
        </fieldset>`).join("");
      if (preserve && quizChecked) checkFamilyQuiz();
    };
    const renderExercises = () => {
      mountExA(DATA.exercises);
      if (DATA.upgrades.every(item => Array.isArray(item.changes) && item.changes.length === 5)) {
        mountSentenceBuilding(DATA.upgrades, "exBList");
      } else $("#exBList").innerHTML = DATA.upgrades.map((item, index) => `
        <article ${cfg.review ? `data-review-key="exB-${index + 1}"` : ""} class="glass-card space-y-3 rounded-xl p-4" data-upgrade="${index}">
          <p class="rounded-lg bg-slate-900 p-3 text-sm"><b class="text-sky-300">Původní věta:</b> ${genderText(item.start)}</p>
          ${item.changes ? `<div class="rounded-lg border border-sky-900/60 bg-sky-950/20 p-3 text-sm"><b>Postupně proveď všech pět změn:</b><ol class="mt-2 list-decimal space-y-1 pl-5">${item.changes.map(change => `<li>${genderText(change)}</li>`).join("")}</ol></div>` : `<p class="rounded-lg bg-slate-900 p-3 text-sm"><b class="text-sky-300">Změň / doplň:</b> ${esc(item.change)}</p>`}
          ${item.success ? `<p class="text-sm text-slate-300"><b>Úspěšná odpověď:</b> ${esc(item.success)}</p>` : ""}
          ${item.hint ? `<p class="text-xs text-amber-200"><b>Nápověda:</b> ${esc(item.hint)}</p>` : ""}
          <textarea class="upgrade-input w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm leading-6" rows="2" placeholder="Napiš svou rozšířenou větu…"></textarea>
          <div class="flex flex-wrap items-center gap-2"><button type="button" class="reveal-model rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold">Ukázat model</button><span class="upgrade-result text-xs" aria-live="polite"></span></div>
          <p class="upgrade-model hidden rounded-lg border border-emerald-800/60 bg-emerald-950/30 p-3 text-sm leading-6"><b>Modelová odpověď:</b> ${genderText(item.model)}</p>
        </article>`).join("");
      updateExBProgress();
    };
    const updateExBProgress = () => {
      const fields = $$(".upgrade-input, .sentence-input");
      $("#exBProgress").textContent = `Hotovo ${fields.filter(field => field.value.trim()).length} z ${fields.length}`;
    };

    renderVocab();
    renderModel();
    renderQuiz();
    renderExercises();
    if (DATA.practice && DATA.practice.test) {
      const practiceRoot = $("#familyPractice");
      practiceRoot.innerHTML = renderPracticePassages(DATA.practice.passages, true);
      familyPassageTest = mountPracticePassages(DATA.practice, practiceRoot);
      B1Gender.onChange(() => {
        practiceRoot.querySelectorAll("[data-gender-source]").forEach(element => {
          element.textContent = B1Gender.t(element.dataset.genderSource);
        });
        familyPassageTest.invalidatePassageTest();
      });
    }
    if (DATA.upgrades.every(item => Array.isArray(item.changes) && item.changes.length === 5)) {
      $("#tab-exB > .glass-card p").textContent = "U každého úkolu postupně proveď všech pět změn a napiš celou výslednou větu. Potom ji porovnej s modelovou odpovědí.";
    }
    $("#vocabSearch").addEventListener("input", renderVocab);
    $$(".filter-btn").forEach(button => button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      $$(".filter-btn").forEach(item => item.className =
        `filter-btn rounded-lg px-2 py-2 text-xs ${item === button ? "bg-sky-700" : "bg-slate-800"}`);
      renderVocab();
    }));
    document.addEventListener("click", event => {
      const button = event.target.closest("[data-speak]");
      if (button) speakText(button.dataset.speak);
    });
    $("#speakModel").addEventListener("click", () => speakText(B1Gender.t(DATA.model).replace(/\*\*/g, "")));
    B1Gender.onChange(() => {
      renderModel();
      renderQuiz(true);
      $$("#exBList [data-family-gender]").forEach(element => { element.textContent = B1Gender.t(element.dataset.familyGender); });
    });
    const checkFamilyQuiz = () => {
      quizChecked = true;
      let correct = 0;
      let answered = 0;
      DATA.quiz.forEach((question, index) => {
        const options = $$(`input[name="quiz-${index}"]`);
        const selected = options.find(input => input.checked);
        B1Quiz.radios(options, input => input.value === question.correct);
        if (selected) { answered++; if (selected.value === question.correct) correct++; }
      });
      $("#quizFeedback").textContent = answered < DATA.quiz.length
        ? `Odpověděl/a jsi na ${answered} z ${DATA.quiz.length} otázek. Správně zatím ${correct}.`
        : `Výsledek: ${correct} z ${DATA.quiz.length} správně.`;
      $("#quizFeedback").className = `text-sm ${correct === DATA.quiz.length && answered === DATA.quiz.length ? "text-emerald-300" : "text-amber-200"}`;
    };
    $("#checkQuiz").addEventListener("click", checkFamilyQuiz);
    $("#quizList").addEventListener("change", checkFamilyQuiz);
    $("#resetQuiz").addEventListener("click", () => {
      const inputs = $$('#quizList input[type="radio"]');
      B1Quiz.clear(inputs);
      inputs.forEach(input => { input.checked = false; });
      quizChecked = false;
      $("#quizFeedback").textContent = "";
    });
    $("#checkExB").addEventListener("click", () => {
      const fields = $$(".upgrade-input, .sentence-input");
      fields.forEach(field => {
        const feedback = field.closest("article").querySelector(".upgrade-result, .sentence-feedback");
        feedback.classList.remove("b1-feedback-success");
        feedback.textContent = field.value.trim()
          ? "Návrh zapsán — porovnej ho s kritériem a modelovou odpovědí."
          : "Nejdřív napiš svou odpověď.";
      });
      $("#exBFeedback").textContent = `Vyplněno ${fields.filter(field => field.value.trim()).length} z ${fields.length}. Jde o vlastní tvorbu, ne automatické známkování.`;
    });
    $("#resetExB").addEventListener("click", () => {
      $$(".upgrade-input, .sentence-input").forEach(field => { field.value = ""; });
      $$(".upgrade-result, .sentence-feedback").forEach(result => { result.textContent = ""; result.classList.remove("b1-feedback-success"); });
      $$(".upgrade-model, .sentence-model").forEach(model => model.classList.add("hidden"));
      updateExBProgress();
      $("#exBFeedback").textContent = "";
    });
    $("#exBList").addEventListener("input", updateExBProgress);
    $("#exBList").addEventListener("click", event => {
      const button = event.target.closest(".reveal-model");
      if (button) button.closest("article").querySelector(".upgrade-model").classList.toggle("hidden");
    });
    if (!DATA.practice || !DATA.practice.test) {
      $("#speakPractice").addEventListener("click", () => speakText($("#practiceText").value, "practiceStatus"));
      $("#clearPractice").addEventListener("click", () => {
        $("#practiceText").value = "";
        $("#practiceCount").textContent = "0 slov";
        $("#practiceStatus").textContent = "";
      });
      $("#practiceText").addEventListener("input", () =>
        $("#practiceCount").textContent = `${wordCount($("#practiceText").value)} slov`);
    }
    const homework = $("#homeworkDraft");
    if (DATA.homework) {
      familyHomework = DATA.homework;
      $("#familyHomeworkTitle").textContent = B1Gender.t(DATA.homework.title);
      $("#familyHomeworkPrompt").textContent = B1Gender.t(DATA.homework.prompt);
      $("#familyHomeworkSubmission").textContent = B1Gender.t(DATA.homework.submission);
      $("#familyHomeworkPrompts").innerHTML = renderHomeworkPrompts(DATA.homework);
      setupHomeworkPrompts($("#familyHomeworkPrompts"), DATA.homework, homework);
      $("#familyCopyHomework").addEventListener("click", async () => {
        $("#homeworkStatus").textContent = !homework.value.trim() ? "Nejdřív napiš text."
          : await copyText(homework.value) ? "Text je zkopírovaný do schránky." : "Kopírování se nezdařilo – označ text a zkopíruj ho ručně.";
      });
    }
    const homeworkKey = `${NOTES_KEY}_homework`;
    try { homework.value = localStorage.getItem(homeworkKey) || ""; }
    catch (error) { $("#homeworkStatus").textContent = "Uložené údaje nejsou dostupné."; }
    const updateHomeworkCount = () => $("#homeworkCount").textContent = `${wordCount(homework.value)} slov`;
    updateHomeworkCount();
    homework.addEventListener("input", () => {
      updateHomeworkCount();
      try {
        localStorage.setItem(homeworkKey, homework.value);
        $("#homeworkStatus").textContent = "Uloženo v tomto prohlížeči.";
      } catch (error) {
        $("#homeworkStatus").textContent = "Uložení se nezdařilo; zkontroluj nastavení úložiště prohlížeče.";
      }
    });
    const clearHomework = $("#clearHomework");
    if (clearHomework) clearHomework.addEventListener("click", () => {
      homework.value = "";
      updateHomeworkCount();
      try {
        localStorage.setItem(homeworkKey, "");
        $("#homeworkStatus").textContent = "Uloženo v tomto prohlížeči.";
      }
      catch (error) { $("#homeworkStatus").textContent = "Uložení se nezdařilo; zkontroluj nastavení úložiště prohlížeče."; }
    });
    if (cfg.review) B1LessonReview.mountFamily(DATA, window.B1_LESSON_REVIEW);
  };

  const disableLessonAutocorrection = () => {
    const selector = 'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="tel"], input[type="password"], [contenteditable]:not([contenteditable="false"])';
    const disable = field => {
      field.setAttribute("autocorrect", "off");
      field.setAttribute("autocapitalize", "off");
      field.setAttribute("spellcheck", "false");
    };
    const apply = node => {
      if (node.nodeType !== 1) return;
      if (node.matches(selector)) disable(node);
      node.querySelectorAll(selector).forEach(disable);
    };
    document.querySelectorAll(selector).forEach(disable);
    const observer = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(apply)));
    observer.observe(document.documentElement, { childList: true, subtree: true });
  };

  document.addEventListener("DOMContentLoaded", () => {
    disableLessonAutocorrection();
    if (!document.getElementById("b1Header")) mount();
    setupNotes();
    setupTabs();
    setupHomeworkSend();
    setupFooter();
    setupAd();
    if (topicMatch && !new URLSearchParams(window.location.search).has("reviewScan")) {
      const feedbackScript = document.createElement("script");
      feedbackScript.src = `${coreBase}b1-feedback.js`;
      feedbackScript.onload = () => window.B1Feedback.mountLesson();
      feedbackScript.onerror = () => {
        const status = document.createElement("p");
        status.className = "b1-feedback";
        status.setAttribute("role", "status");
        status.textContent = "Hodnocení se nepodařilo načíst. Obnov stránku a zkus to znovu.";
        document.getElementById("b1Footer").before(status);
        console.error("B1 feedback script could not be loaded.");
      };
      document.head.appendChild(feedbackScript);
    }
    document.addEventListener("change", event => {
      const input = event.target;
      if (!input.matches('input[type="radio"]') || !input.closest("#familyQuiz, #readingQuizContainer")) return;
      const container = input.closest("#familyQuiz, #readingQuizContainer");
      const options = [...container.querySelectorAll('input[type="radio"]')].filter(option => option.name === input.name);
      B1Quiz.radios(options, option => option.dataset.correct === "true");
    });
  });

  // Shared exA: items are [prompt, answer, alternatives?] or, for several gaps in one sentence, [prompt, [answers], [[alternatives per gap]]?].
  // The prompt marks each gap with ___ and keeps the base form in parentheses.
  const mountExA = (items, ids = {}) => {
    const { list: listId = "exAList", check = "checkExA", reveal = "revealExA", reset = "resetExA", progress = "exAProgress", feedback = "exAFeedback" } = ids;
    const list = document.getElementById(listId);
    const normalizeAnswer = value => String(value).trim().toLocaleLowerCase("cs-CZ").replace(/[.!?,;:]+$/g, "").replace(/\s+/g, " ");
    const inputs = () => [...list.querySelectorAll(".exA-input")];
    const updateProgress = () => {
      const all = inputs();
      document.getElementById(progress).textContent = `Vyplněno ${all.filter(input => input.value.trim()).length} z ${all.length}`;
    };
    const setResult = (input, ok) => {
      input.classList.toggle("answer-correct", ok);
      input.classList.toggle("answer-incorrect", !ok);
    };
    list.innerHTML = items.map(([prompt, answers, alternatives], index) => {
      const gaps = Array.isArray(answers) ? answers : [answers];
      const gapAlternatives = Array.isArray(answers) ? (alternatives || []) : [alternatives || []];
      const parts = prompt.split("___");
      if (parts.length !== gaps.length + 1) throw new Error(`Nesprávný počet odpovědí ve cvičení A, věta ${index + 1}.`);
      const sentence = parts.map((part, gap) => {
        if (gap === gaps.length) return esc(part);
        const answer = gaps[gap];
        const width = Math.min(360, Math.max(100, [...answer].length * 11 + 24));
        const accepted = gapAlternatives[gap] || [];
        return `${esc(part)}<input type="text" class="exA-input mx-1 inline-block max-w-full rounded-lg border border-slate-600 bg-slate-950 px-2 py-1 text-center text-sky-100" style="width:${width}px" data-answer="${esc(answer)}" data-alternatives="${esc(JSON.stringify(accepted))}" aria-label="Odpověď ${index + 1}, mezera ${gap + 1}">`;
      }).join("");
      return `<article ${cfg.review ? `data-review-key="exA-${index + 1}"` : ""} data-exercise-index="${index}" class="glass-card rounded-xl p-4"><p class="text-base leading-9"><b class="mr-2 text-sky-300">${index + 1}.</b>${sentence}</p><p class="exA-result mt-2 text-sm" aria-live="polite"></p></article>`;
    }).join("");
    list.addEventListener("input", updateProgress);
    document.getElementById(check).addEventListener("click", () => {
      let correct = 0;
      list.querySelectorAll("article").forEach(article => {
        const gapInputs = [...article.querySelectorAll(".exA-input")];
        const allOk = gapInputs.every(input => {
          const accepted = [input.dataset.answer, ...JSON.parse(input.dataset.alternatives || "[]")];
          const ok = accepted.some(answer => normalizeAnswer(input.value) === normalizeAnswer(answer));
          setResult(input, ok);
          return ok;
        });
        const result = article.querySelector(".exA-result");
        result.textContent = allOk ? "Správně." : "Zkontroluj tvar a zkus to znovu.";
        result.className = `exA-result mt-2 text-sm ${allOk ? "text-emerald-300" : "text-rose-300"}`;
        if (allOk) correct++;
      });
      document.getElementById(feedback).textContent = `Správně: ${correct} z ${items.length}.`;
    });
    document.getElementById(reveal).addEventListener("click", () => {
      inputs().forEach(input => { input.value = input.dataset.answer; setResult(input, true); });
      list.querySelectorAll(".exA-result").forEach(result => { result.textContent = "Řešení."; result.className = "exA-result mt-2 text-sm text-sky-300"; });
      updateProgress();
      document.getElementById(feedback).textContent = "Zobrazena všechna řešení.";
    });
    document.getElementById(reset).addEventListener("click", () => {
      inputs().forEach(input => { input.value = ""; input.classList.remove("answer-correct", "answer-incorrect"); });
      list.querySelectorAll(".exA-result").forEach(result => { result.textContent = ""; });
      updateProgress();
      document.getElementById(feedback).textContent = "";
    });
    updateProgress();
  };

  window.B1Lesson = { mount, mountStructured, mountEssay, mountFamily, mountSentenceBuilding, mountExA, exerciseActions, exerciseIntro, modelTextLayout, formatModelText, vocabBadge, vocabCard, renderTravelVocab, config: cfg, notesKey: NOTES_KEY, speakText };
})();

// Student-driven grammar marking: select words, see "selected / total", then check.
// Phrases are matched word by word; a leading "~" marks a context word that is not a target.
window.B1Marking = (() => {
  const WORD = /([A-Za-zÀ-ž0-9]+(?:[’'-][A-Za-zÀ-ž0-9]+)*)/;
  const norm = text => text.toLocaleLowerCase("cs-CZ");
  const HINT = "Nejdřív označte slova, potom stiskněte „Zkontrolovat“.";

  const unwrapHighlights = container => {
    container.querySelectorAll("strong, mark, b").forEach(node => {
      if (!/text-(sky|amber|emerald|yellow)-\d/.test(node.className)) return;
      node.replaceWith(...node.childNodes);
    });
    container.normalize();
  };

  const tokenize = container => {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeValue.trim() && !node.parentElement.closest("[data-no-mark]")) nodes.push(node);
    }
    const words = [];
    nodes.forEach(node => {
      const fragment = document.createDocumentFragment();
      node.nodeValue.split(WORD).forEach((part, index) => {
        if (!part) return;
        if (index % 2 === 1) {
          const span = document.createElement("span");
          span.className = "genitive-mark-word";
          span.textContent = part;
          span.setAttribute("role", "button");
          span.setAttribute("aria-pressed", "false");
          span.tabIndex = 0;
          words.push(span);
          fragment.appendChild(span);
        } else {
          fragment.appendChild(document.createTextNode(part));
        }
      });
      node.replaceWith(fragment);
    });
    return words;
  };

  const markTargets = (words, phrases) => {
    const tokens = words.map(word => norm(word.textContent));
    phrases.forEach(phrase => {
      const parts = phrase.split(/\s+/).map(part => ({ context: part.startsWith("~"), text: norm(part.replace(/^~/, "")) }));
      for (let i = 0; i <= tokens.length - parts.length; i++) {
        if (parts.every((part, offset) => tokens[i + offset] === part.text)) {
          parts.forEach((part, offset) => { if (!part.context) words[i + offset].dataset.correct = "true"; });
        }
      }
    });
  };

  const addHideControl = (container, row) => {
    const hide = document.createElement("button");
    hide.type = "button";
    hide.className = "rounded-lg border border-slate-600 px-3 py-1.5 text-slate-300 hover:bg-slate-800";
    hide.innerHTML = '<i class="fa-solid fa-eye-slash"></i> Skrýt text (čte učitel)';
    const placeholder = document.createElement("div");
    placeholder.className = "hidden rounded-xl border border-dashed border-slate-600 bg-slate-900/60 p-6 text-center text-slate-300";
    placeholder.textContent = "Text je skrytý. Učitel čte nahlas, student poslouchá.";
    container.parentElement.insertBefore(placeholder, container);
    hide.addEventListener("click", () => {
      const hidden = container.classList.toggle("hidden");
      placeholder.classList.toggle("hidden", !hidden);
      hide.innerHTML = hidden ? '<i class="fa-solid fa-eye"></i> Zobrazit text' : '<i class="fa-solid fa-eye-slash"></i> Skrýt text (čte učitel)';
    });
    row.append(hide);
  };

  const setupReading = (containerId, controlsId) => {
    const container = document.getElementById(containerId);
    const controls = document.getElementById(controlsId);
    if (!container || !controls) return;
    const source = container.textContent;
    const render = () => { container.textContent = window.B1Gender.t(source); };
    render();
    window.B1Gender.onChange(render);
    addHideControl(container, controls.parentElement);
  };

  const buildControls = (countEl, container, hint) => {
    const row = countEl.parentElement;
    if (row.dataset.markControls) return;
    row.dataset.markControls = "true";
    row.className = "flex flex-wrap items-center gap-2";
    row.innerHTML = "";
    const check = document.createElement("button");
    check.type = "button";
    check.dataset.markAction = "check";
    check.className = "rounded-lg bg-sky-700 px-3 py-1.5 font-bold text-white hover:bg-sky-600";
    check.textContent = "Zkontrolovat";
    const clear = document.createElement("button");
    clear.type = "button";
    clear.dataset.markAction = "clear";
    clear.className = "rounded-lg bg-slate-800 px-3 py-1.5 text-slate-200 hover:bg-slate-700";
    clear.textContent = "Zrušit označení";
    row.append(countEl, check, clear);
    addHideControl(container, row);

    const extras = document.createElement("div");
    extras.className = "space-y-2 text-sm";
    extras.innerHTML = `<p class="mark-feedback text-slate-300" aria-live="polite"></p>
      <div class="mark-legend" aria-label="Legenda">
        <span style="--legend-color:#fbbf24">žlutá = vaše označení</span>
        <span style="--legend-color:#10b981">zelená = správně</span>
        <span style="--legend-color:#ef4444">červená = chybně</span>
        <span style="--legend-color:#f97316">oranžová = chybělo</span>
      </div>`;
    container.parentElement.insertBefore(extras, container);
  };

  const setup = (containerId, countId, phrasesRaw, label = "slov ve 2. pádě", hint = HINT) => {
    const container = document.getElementById(containerId);
    const countEl = document.getElementById(countId);
    if (!container || !countEl) return;
    // Keep the untouched source so the text can be rebuilt when the speaker gender changes
    if (!container.querySelector(".genitive-mark-word")) container._b1src = container.innerHTML;
    if (container._b1src === undefined) container._b1src = container.innerHTML;
    if (!container._b1gender) {
      container._b1gender = true;
      window.B1Gender.onChange(() => {
        if (window.B1Gender.t(container._b1src, "M") !== window.B1Gender.t(container._b1src, "F") ||
            phrasesRaw.some(phrase => window.B1Gender.t(phrase, "M") !== window.B1Gender.t(phrase, "F"))) {
          setup(containerId, countId, phrasesRaw, label, hint);
        }
      });
    }
    container.innerHTML = window.B1Gender.t(container._b1src);
    const phrases = phrasesRaw.map(phrase => window.B1Gender.t(phrase));
    unwrapHighlights(container);
    if (containerId === "readingText" || containerId === "storyContainer") {
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) {
        if (walker.currentNode.nodeValue.includes("\\n")) nodes.push(walker.currentNode);
      }
      nodes.forEach(node => {
        const parts = node.nodeValue.split("\\n");
        const fragment = document.createDocumentFragment();
        parts.forEach((part, index) => {
          if (index) fragment.appendChild(document.createElement("br"));
          fragment.appendChild(document.createTextNode(part));
        });
        node.replaceWith(fragment);
      });
    }
    const words = tokenize(container);
    markTargets(words, phrases);
    const total = words.filter(word => word.dataset.correct === "true").length;

    buildControls(countEl, container, hint);
    const row = countEl.parentElement;
    const feedback = container.parentElement.querySelector(".mark-feedback");
    const setFeedback = (text, tone) => {
      feedback.className = `mark-feedback ${tone}`;
      feedback.textContent = text;
    };
    const isSelected = word => word.getAttribute("aria-pressed") === "true";
    const clearResults = () => words.forEach(word => word.classList.remove("mark-correct", "mark-incorrect", "mark-missed"));
    const refresh = () => { countEl.textContent = `Označeno: ${words.filter(isSelected).length} / ${total} ${label}`; };

    row.querySelector('[data-mark-action="check"]').onclick = () => {
      let correct = 0, wrong = 0, missed = 0;
      clearResults();
      words.forEach(word => {
        const target = word.dataset.correct === "true";
        if (isSelected(word) && target) { word.classList.add("mark-correct"); correct++; }
        else if (isSelected(word)) { word.classList.add("mark-incorrect"); wrong++; }
        else if (target) { word.classList.add("mark-missed"); missed++; }
      });
      if (correct === total && wrong === 0) setFeedback(`Výborně! Správně jste označili všech ${total} slov.`, "text-emerald-300");
      else setFeedback(`Správně: ${correct} / ${total}. Chybí (oranžově): ${missed}. Navíc (červeně): ${wrong}.`, "text-amber-300");
    };
    row.querySelector('[data-mark-action="clear"]').onclick = () => {
      words.forEach(word => word.setAttribute("aria-pressed", "false"));
      clearResults();
      setFeedback(hint, "text-slate-300");
      refresh();
    };

    words.forEach(word => {
      const toggle = () => {
        word.setAttribute("aria-pressed", String(!isSelected(word)));
        clearResults();
        setFeedback(hint, "text-slate-300");
        refresh();
      };
      word.addEventListener("click", toggle);
      word.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggle(); }
      });
    });
    setFeedback(hint, "text-slate-300");
    refresh();
  };

  return { setup, setupReading };
})();

window.B1LessonReview = (() => {
  const REVIEW_MODULE = "/lessons/B1/Grammar/shared/review.js";
  const tagSections = pairs => pairs.forEach(([element, key]) => { element.dataset.reviewKey = key; });
  const setup = (root, options = {}) => {
    const lists = (options.listIds || []).map(id => document.getElementById(id)).filter(Boolean);
    import(REVIEW_MODULE)
      .then(review => review.initElementReview({ root, approved: window.B1_LESSON_REVIEW, variable: "B1_LESSON_REVIEW", lists, decorate: options.decorate }))
      .catch(error => console.error("Revizi se nepodařilo načíst.", error));
  };

  const mount = (rootId, options = {}) => {
    const root = typeof rootId === "string" ? document.getElementById(rootId) : rootId;
    setup(root, { listIds: ["structuredVocabGrid", "structuredQuiz", "structuredExAList", "structuredExBList"], ...options });
  };
  const mountFamily = () => {
    const root = document.querySelector("main");
    const grammar = document.querySelector("#tab-vocab > .glass-card");
    const model = document.getElementById("modelText").closest(".glass-card");
    const practice = document.getElementById("tab-tool");
    const homework = document.getElementById("tab-homework");
    tagSections([[grammar, "grammar"], [model, "model"], [practice, "practice"], [homework, "homework"]]);
    setup(root, { listIds: ["vocabGrid", "quizList", "exAList", "exBList"] });
  };
  const mountTravel = data => {
    const root = document.querySelector("main");
    const grammar = document.getElementById("b1Grammar");
    const model = document.getElementById(data.modelId).closest(".glass-card");
    const practice = document.getElementById(`tab-${data.practiceTab}`);
    const homework = document.querySelector("#tab-homework > .glass-card");
    tagSections([[grammar, "grammar"], [model, "model"], [practice, "practice"], [homework, "homework"]]);
    setup(root, { listIds: ["vocabGrid", "quiz", "drillList", "upgradeList"] });
  };
  const mountStandaloneFamily = () => {
    const root = document.querySelector("main");
    const grammar = document.querySelector("#tab-vocab > .glass-card");
    const model = document.getElementById("storyContainer").closest(".glass-card");
    const practice = document.getElementById("tab-exC");
    const homework = document.getElementById("tab-homework");
    tagSections([[grammar, "grammar"], [model, "model"], [practice, "practice"], [homework, "homework"]]);
    [...document.querySelectorAll("#familyQuiz > div")].forEach((card, index) => {
      card.dataset.reviewKey = `quiz-${index + 1}`;
    });
    setup(root, { listIds: ["vocabGrid", "familyQuiz", "exAList", "exBGrid"] });
  };
  const mountLegacyTravel = data => {
    const root = document.querySelector("main");
    const grammar = document.querySelector(data.grammarSelector);
    const practice = document.getElementById(`tab-${data.practiceTab}`);
    const homework = document.getElementById("tab-homework");
    tagSections([[grammar, "grammar"], [practice, "practice"], [homework, "homework"]]);
    data.models.forEach((model, index) => {
      const card = document.getElementById(model.id).closest(".glass-card");
      card.dataset.reviewKey = data.models.length === 1 ? "model" : `model-${index + 1}`;
    });
    const decorate = () => {
      document.querySelectorAll("#vocabGrid > .glass-card").forEach(card => {
        const heading = card.querySelector("h3");
        if (heading) card.dataset.reviewKey = `vocab-${encodeURIComponent(heading.textContent.trim())}`;
      });
      data.quizzes.forEach((quiz, group) => {
        [...document.getElementById(quiz.id).children].forEach((card, index) => {
          if (!card.dataset.reviewKey) card.dataset.reviewKey = `quiz-${group + 1}-${index + 1}`;
        });
      });
      data.exercises.forEach((set, group) => {
        [...document.getElementById(set.id).children].forEach((card, index) => {
          if (!card.dataset.reviewKey) card.dataset.reviewKey = `exA-${group + 1}-${index + 1}`;
        });
      });
    };
    setup(root, {
      listIds: ["vocabGrid", ...data.quizzes.map(quiz => quiz.id), ...data.exercises.map(set => set.id), "exBGrid"],
      decorate
    });
  };

  return { mount, mountFamily, mountStandaloneFamily, mountTravel, mountLegacyTravel };
})();
