/*
 * Shared logic for every B1 lesson page. Edit here to change all lessons at once.
 *
 * A lesson page only provides its own content plus a config block, e.g.
 *   <script>window.B1_LESSON = { topic: "Cestování", number: 3, title: "Cesta do zahraničí",
 *            icon: "fa-plane-departure", notesKey: "cz_b1_l3_notes", tabs: { exC: "Role play" } };</script>
 *   <script src="../core/b1-core.js"></script>
 * and calls B1Lesson.mount() directly after <body>. Data-driven lesson pages may also
 * call mountStructured(data, rootId), while the existing Family template uses mountFamily(data).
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
  const loginRequired = cfg.login !== false;

  // ---- Head resources: added dynamically so a slow CDN never blocks parsing ----
  window.b1ManualAd = true;
  if (loginRequired) {
    window.isLoginOnlyPage = true; // read by scripts-header.js, which each page loads right after this file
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
      <div class="flex items-center gap-3">
        <div id="b1Gender" role="group" aria-label="Mluvčí">
          <span>Mluvčí:</span>
          <button type="button" data-gender="M" aria-pressed="true">Muž</button>
          <button type="button" data-gender="F" aria-pressed="false">Žena</button>
        </div>
        <a href="${indexUrl}" class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-200 hover:bg-slate-700">← Přehled lekcí</a>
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
      const meta = TABS[key] || { label: (cfg.tabs && cfg.tabs[key]) || "Procvičování", icon: (cfg.toolIcons && cfg.toolIcons[key]) || "fa-comments", order: 50 };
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
      if (document.getElementById("b1Ad") || window.canShowAds === false ||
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
  const copyText = async text => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (error) { return false; }
  };
  const sendHomework = async (text, status) => {
    if (!text.trim()) { status.textContent = "Nejdřív napiš text."; return; }
    const subject = `Domácí úkol – ${cfg.topic ? `${cfg.topic} – ` : ""}Lekce ${cfg.number || ""}: ${cfg.title || ""}`;
    const fullBody = encodeURIComponent(text);
    const copied = fullBody.length > 1800 ? await copyText(text) : false;
    const body = fullBody.length <= 1800 ? fullBody : encodeURIComponent("(Vlož sem text domácího úkolu – Ctrl+V)");
    status.textContent = fullBody.length <= 1800 ? "Otevírám e-mail s tvým textem…"
      : copied ? "Text je zkopírovaný – v e-mailu ho vlož (Ctrl+V)." : "Text je dlouhý – zkopíruj ho ručně a vlož do e-mailu.";
    window.location.href = `mailto:${HOMEWORK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${body}`;
  };

  const setupHomeworkCorrection = (button, getText, status) => {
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
        await sendHomework(text, status);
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

  const setupHomeworkSend = () => {
    if (cfg.topic !== "Cestování" && cfg.topic !== "Osobní život a rodina") return;
    const section = document.getElementById("tab-homework");
    if (!section) {
      console.error("Domácí úkol se nepodařilo načíst.");
      return;
    }
    let field = section.querySelector("#homeworkDraft, #studentSubmission, #studentLetterArea");
    if (!field && cfg.topic === "Osobní život a rodina") field = section.querySelector("#homeworkTextarea");
    const essayEditor = !field && cfg.topic === "Cestování" ? document.getElementById("essayDraft") : null;
    if (essayEditor) field = essayEditor;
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
    const addControls = container => {
      const controls = document.createElement("div");
      controls.className = "mt-3 flex flex-wrap items-center gap-2";
      controls.innerHTML = `<button type="button" class="rounded-lg bg-sky-700 px-4 py-2 font-bold">Odeslat k opravě e-mailem</button><span class="text-sm text-slate-400" aria-live="polite"></span>`;
      container(controls);
      setupHomeworkCorrection(controls.querySelector("button"), () => field.value, controls.querySelector("span"));
    };
    addControls(controls => field.insertAdjacentElement("afterend", controls));
    if (essayEditor) {
      const card = document.createElement("div");
      card.className = "glass-card space-y-3 rounded-2xl p-5";
      card.innerHTML = `<p>Text napiš v editoru eseje. Tlačítko otevře e-mail učiteli s tímto textem.</p>`;
      section.appendChild(card);
      addControls(controls => card.appendChild(controls));
    }
  };

  const mountStructured = (data, rootId = "lessonContent") => {
    const app = document.getElementById(rootId);
    if (!data || !app) {
      console.error("Obsah strukturované lekce se nepodařilo načíst.");
      return;
    }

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
    // Outlines made only of bare numbers ("1.", "2."…) look like empty answer fields, so they are not shown
    const homeworkOutline = (data.homework.outline || []).filter(item => !/^\s*\d+[.)]?\s*$/.test(item));
    const cardList = sections => sections.map(section => `      <section class="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
        <h3 class="font-bold text-sky-200">${genderText(section.title)}</h3>
        <ul class="mt-2 list-inside list-disc space-y-1 text-slate-300">${section.items.map(item => `<li>${genderText(item)}</li>`).join("")}</ul>
      </section>`).join("");
    const practicePassages = passages => passages.map((passage, passageIndex) => {
      const parts = passage.text.split("___");
      return `<section class="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
        <h3 class="font-bold text-sky-200">${genderText(passage.title)}</h3>
        <p class="mt-2 leading-9 text-slate-300">${parts.map((part, index) => `${genderText(part)}${index < parts.length - 1
          ? `<input type="text" class="structured-practice-gap mx-1 inline-block w-32 max-w-full rounded-lg border border-slate-600 bg-slate-950 px-2 py-1 text-sky-100" aria-label="${esc(`${passage.title}: mezera ${index + 1}`)}" data-passage-index="${passageIndex}" data-gap-index="${index}">` : ""}`).join("")}</p>
      </section>`;
    }).join("");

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
        <article ${reviewAttr("model")} class="glass-card space-y-4 rounded-2xl p-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div><h2 class="text-xl font-bold">${esc(data.modelTitle)}</h2><p class="mt-1 text-slate-300">${esc(data.modelInstructions || "Student čte nahlas. Přečti, označ cílové tvary a odpověz na otázky.")}</p></div>
            <button type="button" id="structuredSpeakModel" class="rounded-lg bg-slate-800 px-3 py-2 hover:bg-slate-700"><i class="fa-solid fa-volume-high mr-2"></i>Poslechnout</button>
          </div>
          <p id="structuredModelText" class="rounded-xl border border-slate-700 bg-slate-950/70 p-4 text-base leading-8 text-slate-100"></p>
          <div><span id="structuredMarkCount"></span></div>
        </article>
        <article class="glass-card space-y-4 rounded-2xl p-5">
          <div><h2 class="text-xl font-bold">Kvíz k porozumění</h2><p class="mt-1 text-slate-400">Odpověz na každou otázku. Možnosti A–D se při načtení stránky zamíchají.</p></div>
          <div id="structuredQuiz" class="space-y-4"></div>
          <div class="flex flex-wrap items-center gap-2"><button type="button" id="checkStructuredQuiz" class="rounded-lg bg-sky-700 px-4 py-2 font-bold">Zkontrolovat kvíz</button><button type="button" id="resetStructuredQuiz" class="rounded-lg bg-slate-800 px-4 py-2">Vymazat odpovědi</button><span id="structuredQuizFeedback" aria-live="polite"></span></div>
        </article>
      </section>
      <section id="tab-exA" class="tab-panel hidden space-y-5">
        <article class="glass-card rounded-2xl p-5"><h2 class="text-xl font-bold">Cvičení A: Doplň mezery (${data.exA.length} vět)</h2><p class="mt-1 text-slate-300">${esc(data.exAInstructions || "Doplň správný tvar podle věty. Základní tvar nebo požadované množství je uvedeno v závorce.")}</p><p id="structuredExAProgress" class="mt-3 text-sky-300"></p></article>
        <div id="structuredExAList" class="space-y-3"></div>
        <div class="exercise-actions sticky z-10 flex flex-wrap items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/95 p-3 backdrop-blur">
          <button type="button" id="checkStructuredExA" class="rounded-lg bg-sky-700 px-4 py-2 font-bold">Zkontrolovat</button><button type="button" id="revealStructuredExA" class="rounded-lg bg-amber-700 px-4 py-2 font-bold">Ukázat řešení</button><button type="button" id="resetStructuredExA" class="rounded-lg bg-slate-700 px-4 py-2 font-bold">Začít znovu</button><span id="structuredExAFeedback" aria-live="polite"></span>
        </div>
      </section>
      <section id="tab-exB" class="tab-panel hidden space-y-5">
        <article class="glass-card rounded-2xl p-5"><h2 class="text-xl font-bold">Cvičení B: Tvoř věty (${data.exB.length} úkolů)</h2><p class="mt-1 text-slate-300">${esc(data.exBInstructions || "U každého úkolu uprav výchozí větu podle zadání. Zkontroluj kritérium a modelovou odpověď odkryj až po vlastním pokusu.")}</p><p id="structuredExBProgress" class="mt-3 text-sky-300"></p></article>
        <div id="structuredExBList" class="space-y-3"></div>
      </section>
      <section id="tab-practice" class="tab-panel hidden space-y-5">
        <article ${reviewAttr("practice")} class="glass-card space-y-4 rounded-2xl p-5">
          <h2 class="text-xl font-bold"><i class="fa-solid fa-comments mr-2 text-sky-400"></i>${genderText(data.practice.title)}</h2>
          <p class="leading-7 text-slate-300">${genderText(data.practice.instructions)}</p>
          ${data.practice.sort ? `
          <div class="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2"><h3 class="font-bold text-sky-200">${esc(data.practice.sort.title || "Roztřiď bubliny do kategorií")}</h3><span id="structuredSortProgress" class="text-sm text-slate-400" aria-live="polite"></span></div>
            <p class="mt-1 text-sm text-slate-400">Klepni na bublinu a potom na kategorii (nebo bublinu přetáhni). Klepnutím na oblast „Bubliny“ ji vrátíš zpět.</p>
            <div id="structuredSort" class="mt-3 space-y-4"></div>
            <div class="mt-4 flex flex-wrap items-center gap-2"><button type="button" id="checkStructuredSort" class="rounded-lg bg-sky-700 px-4 py-2 font-bold">Zkontrolovat</button><button type="button" id="revealStructuredSort" class="rounded-lg bg-amber-700 px-4 py-2 font-bold">Ukázat řešení</button><button type="button" id="resetStructuredSort" class="rounded-lg bg-slate-800 px-4 py-2">Začít znovu</button><span id="structuredSortFeedback" aria-live="polite"></span></div>
          </div>` : ""}
          ${data.practice.sections ? cardList(data.practice.sections) : ""}
          ${data.practice.passages ? `${practicePassages(data.practice.passages)}<p id="structuredPassagesStatus" class="text-sm text-slate-400" aria-live="polite">Odpovědi se ukládají jen v tomto prohlížeči.</p>` : ""}
          ${data.practice.phrases ? `<div class="rounded-xl border border-sky-900/60 bg-sky-950/20 p-4"><h3 class="font-bold text-sky-200">Užitečné fráze</h3><ul class="mt-2 list-inside list-disc space-y-1 text-slate-300">${data.practice.phrases.map(item => `<li>${genderText(item)}</li>`).join("")}</ul></div>` : ""}
          <label for="structuredPracticeText" class="block font-semibold text-slate-100">${esc(data.practice.editorLabel || "Poznámky k aktivitě")}</label>
          <textarea id="structuredPracticeText" rows="8" class="w-full rounded-xl border border-slate-700 bg-slate-950 p-4 leading-7" placeholder="${esc(data.practice.placeholder || "Zapiš si nápady nebo svou přípravu…")}"></textarea>
          <div class="flex flex-wrap items-center gap-2"><button type="button" id="speakStructuredPractice" class="rounded-lg bg-sky-700 px-4 py-2 font-bold">Poslechnout text</button><button type="button" id="clearStructuredPractice" class="rounded-lg bg-slate-800 px-4 py-2">Vymazat</button><span id="structuredPracticeWords" class="text-slate-400" aria-live="polite">0 slov</span><span id="structuredPracticeStatus" class="text-slate-400" aria-live="polite"></span></div>
        </article>
      </section>
      <section id="tab-homework" class="tab-panel hidden space-y-5">
        <article ${reviewAttr("homework")} class="glass-card space-y-4 rounded-2xl p-5">
          <h2 class="text-xl font-bold"><i class="fa-solid fa-house-chimney-user mr-2 text-sky-400"></i>Domácí úkol: ${genderText(data.homework.title)}</h2>
          <p class="leading-7 text-slate-300">${genderText(data.homework.prompt)}</p>
          ${homeworkOutline.length ? `<div><h3 class="font-bold text-sky-200">Osnova</h3><ol class="mt-2 list-inside list-decimal space-y-1 text-slate-300">${homeworkOutline.map(item => `<li>${genderText(item)}</li>`).join("")}</ol></div>` : ""}
          ${(data.homework.phrases || []).length ? `<div><h3 class="font-bold text-sky-200">Užitečné fráze</h3><ul class="mt-2 list-inside list-disc space-y-1 text-slate-300">${data.homework.phrases.map(item => `<li>${genderText(item)}</li>`).join("")}</ul></div>` : ""}
          ${data.homework.links ? `<div class="flex flex-col gap-2">${data.homework.links.map(link => `<a class="text-sky-300 underline" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${esc(link.label)}</a>`).join("")}</div>` : ""}
          ${data.homework.submission ? `<p class="rounded-lg border border-amber-500/20 bg-amber-950/20 p-3 text-amber-100">${genderText(data.homework.submission)}</p>` : ""}
          <div class="flex flex-wrap items-center justify-between gap-2">${data.homework.sentenceCount ? `<span class="font-semibold">${esc(data.homework.editorLabel || "Zde napiš svůj text")}</span>` : `<label for="structuredHomeworkText" class="font-semibold">${esc(data.homework.editorLabel || "Zde napiš svůj text")}</label>`}<span id="structuredHomeworkWords" class="font-mono text-amber-300" aria-live="polite"></span></div>
          ${data.homework.sentenceCount ? `<div class="space-y-2">${Array.from({ length: data.homework.sentenceCount }, (_, index) => `
            <div class="flex items-start gap-3"><label for="${index ? `structuredHomeworkSentence${index + 1}` : "structuredHomeworkText"}" class="w-7 shrink-0 pt-3 text-right font-semibold text-sky-300"><span class="sr-only">Věta </span>${index + 1}.</label><textarea id="${index ? `structuredHomeworkSentence${index + 1}` : "structuredHomeworkText"}" class="structured-homework-sentence min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 p-3 leading-6" rows="2" placeholder="${esc(data.homework.placeholder || "Napiš jednu větu…")}"></textarea></div>`).join("")}</div>`
          : `<textarea id="structuredHomeworkText" rows="12" class="w-full rounded-xl border border-slate-700 bg-slate-950 p-4 leading-7" placeholder="${esc(data.homework.placeholder || "Napiš svůj text…")}"></textarea>`}
          <p id="structuredHomeworkStatus" class="text-sm text-slate-400" aria-live="polite">Text se ukládá jen v tomto prohlížeči.</p>
          <div class="flex flex-wrap items-center gap-2"><button type="button" id="mailStructuredHomework" class="rounded-lg bg-sky-700 px-4 py-2 font-bold"><i class="fa-solid fa-paper-plane mr-2"></i>Odeslat k opravě e-mailem</button><button type="button" id="copyStructuredHomework" class="rounded-lg bg-slate-800 px-4 py-2"><i class="fa-regular fa-copy mr-2"></i>Kopírovat text</button></div>
          <p class="text-xs text-slate-500">Tlačítko otevře tvůj e-mailový program s připravenou zprávou.</p>
        </article>
      </section>`;

    const get = id => document.getElementById(id);
    const passageFields = [...app.querySelectorAll(".structured-practice-gap")];
    if (passageFields.length) {
      const passageKey = `${NOTES_KEY}:practice-passages`;
      const status = get("structuredPassagesStatus");
      const answers = new Map();
      const fieldKey = field => `${field.dataset.passageIndex}:${field.dataset.gapIndex}`;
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
      passageFields.forEach(field => field.addEventListener("input", () => {
        if (loadFailed) return;
        try {
          answers.set(fieldKey(field), field.value);
          localStorage.setItem(passageKey, JSON.stringify(Object.fromEntries(answers)));
          status.textContent = "Odpovědi se automaticky ukládají jen v tomto prohlížeči.";
        } catch (error) {
          status.textContent = "Odpovědi se nepodařilo uložit. Před zavřením stránky si je zkopíruj.";
          console.error("Odpovědi se nepodařilo uložit.", error);
        }
      }));
    }
    const renderVocabulary = () => {
      const query = get("structuredSearch").value.trim().toLocaleLowerCase("cs-CZ");
      const category = get("structuredCategory").value;
      const items = data.vocab.filter(item => (category === "all" || item[5] === category) &&
        item.slice(0, 5).some(value => value.toLocaleLowerCase("cs-CZ").includes(query)));
      get("structuredVocabGrid").innerHTML = items.length ? items.map(item => `
        <article ${reviewAttr(`vocab-${item[0]}`)} class="glass-card rounded-xl p-4">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-start gap-2"><button type="button" class="structured-speak rounded-lg bg-sky-900/60 px-2.5 py-2 text-sky-300" data-word="${esc(item[0])}" aria-label="Přehrát ${esc(item[0])}"><i class="fa-solid fa-volume-high"></i></button><h3 class="text-lg font-bold text-sky-300">${esc(item[0])}</h3></div>
            <span class="rounded-full bg-slate-800 px-2 py-1 text-sm text-slate-300">${esc(item[1])}</span>
          </div>
          <p class="mt-2 text-sky-200">${esc(item[2])}</p>
          <p class="mt-2 rounded-lg border border-amber-500/20 bg-amber-950/20 p-3 text-amber-100"><b>${esc(data.vocabFormLabel || (/^(podstatné jméno|přídavné jméno)/.test(item[1]) ? "4. pád" : "Slovníkový tvar"))}:</b> ${esc(item[3])}</p>
          <p class="mt-2 rounded-lg bg-slate-950 p-3 leading-6 text-slate-100"><b>Příklad:</b> ${genderText(item[4])}</p>
        </article>`).join("") : `<p class="col-span-full py-8 text-center text-slate-400">Žádná slovíčka neodpovídají hledání.</p>`;
    };
    let quizChecked = false;
    const renderQuiz = (preserve = false) => {
      const selectedOptions = preserve ? new Map([...app.querySelectorAll('#structuredQuiz input[type="radio"]:checked')].map(input => [input.name, input.dataset.optionIndex])) : new Map();
      get("structuredQuiz").innerHTML = data.quiz.map((question, index) => {
        const options = shuffle(question.options.map((text, optionIndex) => ({ text, optionIndex, correct: optionIndex === question.answer })));
        return `<fieldset ${reviewAttr(`quiz-${index + 1}`)} class="rounded-xl border border-slate-700 bg-slate-950/50 p-4"><legend class="px-1 font-bold">${index + 1}. ${esc(B1Gender.t(question.question))}</legend><div class="mt-3 grid gap-2 sm:grid-cols-2">${options.map((option, i) => `<label class="flex cursor-pointer gap-2 rounded-lg border border-slate-700 p-3 hover:bg-slate-800"><input type="radio" name="structuredQuiz-${index}" value="${option.correct}" data-option-index="${option.optionIndex}"${selectedOptions.get(`structuredQuiz-${index}`) === String(option.optionIndex) ? " checked" : ""}><span><b>${String.fromCharCode(65 + i)}.</b> ${esc(B1Gender.t(option.text))}</span></label>`).join("")}</div></fieldset>`;
      }).join("");
      if (preserve && quizChecked) checkStructuredQuiz();
    };
    const updateProgress = () => {
      const inputsA = [...app.querySelectorAll(".structured-exA-input")];
      const inputsB = [...app.querySelectorAll(".structured-exB-input")];
      get("structuredExAProgress").textContent = `Vyplněno ${inputsA.filter(input => input.value.trim()).length} z ${inputsA.length}`;
      get("structuredExBProgress").textContent = `Zpracováno ${inputsB.filter(input => input.value.trim()).length} z ${inputsB.length}`;
    };
    const renderExercises = (preserve = false) => {
      const previousGapAnswers = preserve ? new Map([...app.querySelectorAll(".structured-exA-input")].map(input => [input.closest("article").dataset.exerciseIndex, input.value])) : new Map();
      const previousAnswers = preserve ? new Map([...app.querySelectorAll(".structured-exB-input")].map(input => [input.closest("article").dataset.exerciseIndex, input.value])) : new Map();
      get("structuredExAList").innerHTML = data.exA.map((exercise, index) => {
        const [before, after] = exercise[0].split("___");
        const answer = exercise[1];
        const width = Math.min(360, Math.max(100, [...answer].length * 11 + 24));
        return `<article ${reviewAttr(`exA-${index + 1}`)} data-exercise-index="${index}" class="glass-card rounded-xl p-4"><p class="text-base leading-9"><b class="mr-2 text-sky-300">${index + 1}.</b>${esc(before)}<input type="text" class="structured-exA-input mx-1 inline-block max-w-full rounded-lg border border-slate-600 bg-slate-950 px-2 py-1 text-center text-sky-100" style="width:${width}px" data-answer="${esc(answer)}" aria-label="Odpověď ${index + 1}">${esc(after)}</p><p class="structured-exA-result mt-2 text-sm" aria-live="polite"></p></article>`;
      }).join("");
      get("structuredExBList").innerHTML = data.exB.map((task, index) => `
        <article ${reviewAttr(`exB-${index + 1}`)} data-exercise-index="${index}" class="glass-card space-y-3 rounded-xl p-4">
          <h3 class="font-bold text-sky-300">Úkol ${index + 1}</h3>
          <p class="rounded-lg bg-slate-950 p-3"><b>Původní věta:</b> ${esc(B1Gender.t(task.start))}</p>
          ${task.changes ? `<div class="rounded-lg border border-sky-900/60 bg-sky-950/20 p-3"><b>Postupně proveď všech pět změn:</b><ol class="mt-2 list-decimal space-y-1 pl-5">${task.changes.map(change => `<li>${esc(B1Gender.t(change))}</li>`).join("")}</ol></div>` : `<p class="rounded-lg border border-sky-900/60 bg-sky-950/20 p-3"><b>Co udělat:</b> ${esc(task.change)}</p>`}
          <textarea class="structured-exB-input w-full rounded-lg border border-slate-700 bg-slate-950 p-3 leading-6" rows="2" placeholder="Napiš celou novou větu…" aria-label="Nová věta ${index + 1}"></textarea>
          <div class="flex flex-wrap items-center gap-2"><button type="button" class="structured-check-exB rounded-lg bg-sky-700 px-3 py-2 font-bold">Zkontrolovat</button><button type="button" class="structured-reveal-hint rounded-lg bg-slate-800 px-3 py-2">Nápověda</button><button type="button" class="structured-reveal-model rounded-lg bg-slate-800 px-3 py-2">Ukázat model</button><span class="structured-exB-feedback text-sm" aria-live="polite"></span></div>
          <p class="structured-hint hidden text-amber-200"><b>Nápověda:</b> ${esc(task.hint)}${task.success ? ` ${esc(task.success)}` : ""}</p>
          <p class="structured-model-answer hidden rounded-lg border border-emerald-800/60 bg-emerald-950/30 p-3 leading-6"><b>Modelová odpověď:</b> ${esc(B1Gender.t(task.model))}</p>
        </article>`).join("");
      if (preserve) {
        app.querySelectorAll(".structured-exA-input").forEach(input => { input.value = previousGapAnswers.get(input.closest("article").dataset.exerciseIndex) || ""; });
        app.querySelectorAll(".structured-exB-input").forEach(input => { input.value = previousAnswers.get(input.closest("article").dataset.exerciseIndex) || ""; });
      }
      updateProgress();
    };

    const model = get("structuredModelText");
    model.textContent = data.model.replace(/\*\*/g, "");
    B1Marking.setup("structuredModelText", "structuredMarkCount", data.marked, data.markLabel || "slov ve 4. pádě");
    renderVocabulary();
    renderQuiz();
    renderExercises();
    get("structuredSearch").addEventListener("input", renderVocabulary);
    get("structuredCategory").addEventListener("change", renderVocabulary);
    get("structuredVocabGrid").addEventListener("click", event => {
      const button = event.target.closest(".structured-speak");
      if (button) speakText(button.dataset.word, "structuredPracticeStatus");
    });
    get("structuredSpeakModel").addEventListener("click", () => speakText(B1Gender.t(data.model).replace(/\*\*/g, ""), "structuredQuizFeedback"));
    B1Gender.onChange(() => {
      app.querySelectorAll("[data-gender-source]").forEach(element => { element.textContent = B1Gender.t(element.dataset.genderSource); });
      renderVocabulary();
      renderQuiz(true);
      renderExercises(true);
    });
    const checkStructuredQuiz = () => {
      quizChecked = true;
      let answered = 0, correct = 0;
      data.quiz.forEach((_, index) => {
        const options = app.querySelectorAll(`input[name="structuredQuiz-${index}"]`);
        const selected = [...options].find(input => input.checked);
        B1Quiz.radios(options, input => input.value === "true");
        if (selected) { answered++; if (selected.value === "true") correct++; }
      });
      get("structuredQuizFeedback").textContent = `Správně: ${correct} z ${data.quiz.length}. Zodpovězeno: ${answered} z ${data.quiz.length}.`;
      get("structuredQuizFeedback").className = correct === data.quiz.length ? "text-emerald-300" : "text-amber-300";
    };
    get("checkStructuredQuiz").addEventListener("click", checkStructuredQuiz);
    get("structuredQuiz").addEventListener("change", checkStructuredQuiz);
    get("resetStructuredQuiz").addEventListener("click", () => {
      const inputs = app.querySelectorAll('#structuredQuiz input[type="radio"]');
      B1Quiz.clear(inputs);
      inputs.forEach(input => { input.checked = false; });
      quizChecked = false;
      get("structuredQuizFeedback").textContent = "";
    });
    get("structuredExAList").addEventListener("input", updateProgress);
    get("checkStructuredExA").addEventListener("click", () => {
      let correct = 0;
      app.querySelectorAll(".structured-exA-input").forEach(input => {
        const ok = normalize(input.value) === normalize(input.dataset.answer);
        input.classList.toggle("answer-correct", ok);
        input.classList.toggle("answer-incorrect", !ok);
        const result = input.closest("article").querySelector(".structured-exA-result");
        result.textContent = ok ? "Správně." : "Zkontroluj tvar a větu.";
        result.className = `structured-exA-result mt-2 text-sm ${ok ? "text-emerald-300" : "text-rose-300"}`;
        if (ok) correct++;
      });
      get("structuredExAFeedback").textContent = `Správně: ${correct} z ${data.exA.length}.`;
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
    const exBList = get("structuredExBList");
    exBList.addEventListener("input", updateProgress);
    exBList.addEventListener("click", event => {
      const article = event.target.closest("article");
      const hintButton = event.target.closest(".structured-reveal-hint");
      if (hintButton) {
        const hint = article.querySelector(".structured-hint");
        hint.classList.toggle("hidden");
        hintButton.textContent = hint.classList.contains("hidden") ? "Nápověda" : "Skrýt nápovědu";
        return;
      }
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
      const zoneHtml = (zone, label, extra) => `<div data-zone="${esc(zone)}" class="sort-zone min-h-[4.5rem] rounded-xl border border-dashed border-slate-600 bg-slate-950/50 p-3 ${extra || ""}"><div class="mb-2 text-sm font-bold text-sky-200">${esc(label)}</div><div class="flex flex-wrap gap-2">${sortItems.filter(item => item.zone === zone).map(bubbleHtml).join("")}</div></div>`;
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
    const practice = get("structuredPracticeText");
    const updatePracticeCount = () => {
      const count = practice.value.trim() ? practice.value.trim().split(/\s+/).length : 0;
      get("structuredPracticeWords").textContent = `${count} slov`;
    };
    practice.addEventListener("input", updatePracticeCount);
    get("speakStructuredPractice").addEventListener("click", () => speakText(practice.value, "structuredPracticeStatus"));
    get("clearStructuredPractice").addEventListener("click", () => { practice.value = ""; updatePracticeCount(); });
    const homework = get("structuredHomeworkText");
    const homeworkKey = cfg.homeworkKey || `${NOTES_KEY}_homework`;
    const homeworkStatus = get("structuredHomeworkStatus");
    const homeworkSentences = [...app.querySelectorAll(".structured-homework-sentence")];
    const sentenceKey = `${homeworkKey}:sentences`;
    let homeworkLoadFailed = false;
    const homeworkText = () => homeworkSentences.length
      ? homeworkSentences.map((field, index) => field.value.trim() ? `${index + 1}. ${field.value.trim()}` : "").filter(Boolean).join("\n")
      : homework.value;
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
    const copyHomework = () => copyText(homeworkText());
    get("copyStructuredHomework").addEventListener("click", async () => {
      homeworkStatus.textContent = !homeworkText().trim() ? "Nejdřív napiš text."
        : await copyHomework() ? "Text je zkopírovaný do schránky." : "Kopírování se nezdařilo – označ text a zkopíruj ho ručně.";
    });
    setupHomeworkCorrection(get("mailStructuredHomework"), homeworkText, homeworkStatus);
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
      <article data-review-key="exB-${index + 1}" data-sentence-index="${index}" class="glass-card space-y-3 rounded-xl p-4 sm:p-5">
        <h3 class="font-bold text-sky-300">Úkol ${index + 1}</h3>
        <p class="rounded-lg bg-slate-950 p-3"><b>Původní věta:</b> ${genderText(task.start)}</p>
        <div class="rounded-lg border border-sky-900/60 bg-sky-950/20 p-3"><b>Postupně proveď všech pět změn:</b><ol class="mt-2 list-decimal space-y-1 pl-5">${task.changes.map(change => `<li>${genderText(change)}</li>`).join("")}</ol></div>
        <textarea class="sentence-input w-full rounded-lg border border-slate-700 bg-slate-950 p-3 leading-6" rows="2" placeholder="Napiš celou novou větu…" aria-label="Nová věta ${index + 1}"></textarea>
        <div class="flex flex-wrap items-center gap-2"><button type="button" class="sentence-check rounded-lg bg-sky-700 px-3 py-2 font-bold">Zkontrolovat</button><button type="button" class="sentence-reveal rounded-lg bg-slate-800 px-3 py-2">Ukázat model</button><span class="sentence-feedback text-sm" aria-live="polite"></span></div>
        <p class="sentence-model hidden rounded-lg border border-emerald-800/60 bg-emerald-950/30 p-3 leading-6"><b>Modelová odpověď:</b> ${genderText(task.model)}</p>
      </article>`).join("");
    const normalize = value => value.trim().toLocaleLowerCase("cs-CZ").replace(/[.!?,;:]+$/g, "").replace(/\s+/g, " ");
    root.addEventListener("click", event => {
      const card = event.target.closest("[data-sentence-index]");
      if (!card || !root.contains(card)) return;
      if (event.target.closest(".sentence-reveal")) card.querySelector(".sentence-model").classList.toggle("hidden");
      if (event.target.closest(".sentence-check")) {
        const answer = card.querySelector(".sentence-input").value;
        const model = B1Gender.t(tasks[Number(card.dataset.sentenceIndex)].model);
        card.querySelector(".sentence-feedback").textContent = !answer.trim() ? "Nejdřív napiš svou odpověď."
          : normalize(answer) === normalize(model) ? "Tvoje věta odpovídá modelu."
          : "Porovnej svou větu s pěti kroky a modelem. Správných řešení může být více.";
      }
    });
    B1Gender.onChange(() => root.querySelectorAll("[data-sentence-gender]").forEach(element => {
      element.textContent = B1Gender.t(element.dataset.sentenceGender);
    }));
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
            <span class="rounded-full bg-slate-800 px-2 py-1 text-[10px] text-slate-300">${esc(item.pos)}</span>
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
      $("#exAList").innerHTML = DATA.exercises.map((item, index) => {
        const parts = item.sentence.split("___");
        const width = Math.min(280, Math.max(100, [...item.answer].length * 11 + 20));
        return `<article ${cfg.review ? `data-review-key="exA-${index + 1}"` : ""} class="glass-card rounded-xl p-4">
          <p class="text-sm leading-8 sm:text-base"><b class="mr-2 text-sky-300">${index + 1}.</b>${esc(parts[0])}<input class="exA-input mx-1 inline-block max-w-full rounded-lg border border-slate-600 bg-slate-950 px-2 py-1 text-center text-sky-200" style="width:${width}px" data-answer="${esc(item.answer)}" aria-label="Odpověď ${index + 1}"><span class="mr-1 text-slate-300">(${esc(item.hint)})</span>${esc(parts.slice(1).join("___"))}</p>
          <p class="exA-result mt-2 text-xs" aria-live="polite"></p></article>`;
      }).join("");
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
      updateExAProgress();
      updateExBProgress();
    };
    const updateExAProgress = () => {
      const inputs = $$(".exA-input");
      $("#exAProgress").textContent = `Vyplněno ${inputs.filter(input => input.value.trim()).length} z ${inputs.length}`;
    };
    const checkExA = () => {
      let correct = 0;
      $$(".exA-input").forEach(input => {
        const ok = normalize(input.value) === normalize(input.dataset.answer);
        input.classList.toggle("answer-correct", ok);
        input.classList.toggle("answer-incorrect", !ok);
        const result = input.closest("article").querySelector(".exA-result");
        result.textContent = ok ? "Správně." : "Zkontroluj tvar a nápovědu.";
        result.className = `exA-result mt-2 text-xs ${ok ? "text-emerald-300" : "text-rose-300"}`;
        if (ok) correct++;
      });
      $("#exAFeedback").textContent = `Správně: ${correct} z ${$$(".exA-input").length}.`;
    };
    const updateExBProgress = () => {
      const fields = $$(".upgrade-input, .sentence-input");
      $("#exBProgress").textContent = `Hotovo ${fields.filter(field => field.value.trim()).length} z ${fields.length}`;
    };

    renderVocab();
    renderModel();
    renderQuiz();
    renderExercises();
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
        ? `Odpověděl/a jsi na ${answered} ze 3 otázek. Správně zatím ${correct}.`
        : `Výsledek: ${correct} ze 3 správně.`;
      $("#quizFeedback").className = `text-sm ${correct === 3 && answered === 3 ? "text-emerald-300" : "text-amber-200"}`;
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
    $("#checkExA").addEventListener("click", checkExA);
    $("#revealExA").addEventListener("click", () => {
      $$(".exA-input").forEach(input => { input.value = input.dataset.answer; input.classList.remove("answer-incorrect"); input.classList.add("answer-correct"); });
      $$(".exA-result").forEach(result => { result.textContent = "Řešení."; result.className = "exA-result mt-2 text-xs text-sky-300"; });
      updateExAProgress();
      $("#exAFeedback").textContent = "Zobrazena všechna řešení.";
    });
    $("#resetExA").addEventListener("click", () => {
      $$(".exA-input").forEach(input => { input.value = ""; input.classList.remove("answer-correct", "answer-incorrect"); });
      $$(".exA-result").forEach(result => { result.textContent = ""; });
      updateExAProgress();
      $("#exAFeedback").textContent = "";
    });
    $("#exAList").addEventListener("input", updateExAProgress);
    $("#checkExB").addEventListener("click", () => {
      const fields = $$(".upgrade-input, .sentence-input");
      fields.forEach(field => {
        field.closest("article").querySelector(".upgrade-result, .sentence-feedback").textContent = field.value.trim()
          ? "Návrh zapsán — porovnej ho s kritériem a modelovou odpovědí."
          : "Nejdřív napiš svou odpověď.";
      });
      $("#exBFeedback").textContent = `Vyplněno ${fields.filter(field => field.value.trim()).length} z ${fields.length}. Jde o vlastní tvorbu, ne automatické známkování.`;
    });
    $("#resetExB").addEventListener("click", () => {
      $$(".upgrade-input, .sentence-input").forEach(field => { field.value = ""; });
      $$(".upgrade-result, .sentence-feedback").forEach(result => { result.textContent = ""; });
      $$(".upgrade-model, .sentence-model").forEach(model => model.classList.add("hidden"));
      updateExBProgress();
      $("#exBFeedback").textContent = "";
    });
    $("#exBList").addEventListener("input", updateExBProgress);
    $("#exBList").addEventListener("click", event => {
      const button = event.target.closest(".reveal-model");
      if (button) button.closest("article").querySelector(".upgrade-model").classList.toggle("hidden");
    });
    $("#speakPractice").addEventListener("click", () => speakText($("#practiceText").value, "practiceStatus"));
    $("#clearPractice").addEventListener("click", () => {
      $("#practiceText").value = "";
      $("#practiceCount").textContent = "0 slov";
      $("#practiceStatus").textContent = "";
    });
    $("#practiceText").addEventListener("input", () =>
      $("#practiceCount").textContent = `${wordCount($("#practiceText").value)} slov`);
    const homework = $("#homeworkDraft");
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
    $("#clearHomework").addEventListener("click", () => {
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

  document.addEventListener("DOMContentLoaded", () => {
    if (!document.getElementById("b1Header")) mount();
    setupNotes();
    setupTabs();
    setupHomeworkSend();
    setupFooter();
    setupAd();
    document.addEventListener("change", event => {
      const input = event.target;
      if (!input.matches('input[type="radio"]') || !input.closest("#familyQuiz, #readingQuizContainer")) return;
      const container = input.closest("#familyQuiz, #readingQuizContainer");
      const options = [...container.querySelectorAll('input[type="radio"]')].filter(option => option.name === input.name);
      B1Quiz.radios(options, option => option.dataset.correct === "true");
    });
  });

  window.B1Lesson = { mount, mountStructured, mountFamily, mountSentenceBuilding, config: cfg, notesKey: NOTES_KEY, speakText };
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

  const buildControls = (countEl, container) => {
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

    // Teacher-read texts: hide the text so a student does not see it on a shared screen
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

  const setup = (containerId, countId, phrasesRaw, label = "slov ve 2. pádě") => {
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
          setup(containerId, countId, phrasesRaw, label);
        }
      });
    }
    container.innerHTML = window.B1Gender.t(container._b1src);
    const phrases = phrasesRaw.map(phrase => window.B1Gender.t(phrase));
    unwrapHighlights(container);
    const words = tokenize(container);
    markTargets(words, phrases);
    const total = words.filter(word => word.dataset.correct === "true").length;

    buildControls(countEl, container);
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
      setFeedback(HINT, "text-slate-300");
      refresh();
    };

    words.forEach(word => {
      const toggle = () => {
        word.setAttribute("aria-pressed", String(!isSelected(word)));
        clearResults();
        setFeedback(HINT, "text-slate-300");
        refresh();
      };
      word.addEventListener("click", toggle);
      word.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggle(); }
      });
    });
    setFeedback(HINT, "text-slate-300");
    refresh();
  };

  return { setup };
})();

window.B1LessonReview = (() => {
  const TEACHER_EMAIL = "lukas@hackczech.com";
  const FORMAT_VERSION = 1;
  const staticContent = element => {
    const copy = element.cloneNode(true);
    copy.querySelectorAll("input, textarea, button, [aria-live], #homeworkCount, #homeworkWordCount, #practiceCount, #plannerWordCount, #modelText, #markCount, #dialogText, #modelLetter, #genitiveMarkCount, #roleplayGoals").forEach(child => child.remove());
    return copy.textContent.trim().replace(/\s+/g, " ");
  };

  const mount = async (data, rootId, published = window.B1_LESSON_REVIEW, options = {}) => {
    const root = typeof rootId === "string" ? document.getElementById(rootId) : rootId;
    const draftKey = options.draftKey || `b1:food:${window.B1_LESSON.number}:review-draft`;
    const groups = options.groups || [
      { label: "Gramatika", tab: "vocab", entries: [["grammar", B1Grammar.content(window.B1_LESSON.grammarTopic || "accusative")]] },
      { label: "Slovní zásoba", tab: "vocab", entries: data.vocab.map(item => [`vocab-${item[0]}`, data.vocabFormLabel ? [item, data.categories.find(category => category.id === item[5]), data.vocabFormLabel] : [item, data.categories.find(category => category.id === item[5])]]) },
      { label: "Modelový text", tab: "vocab", entries: [["model", [data.modelTitle, data.modelInstructions, data.model, data.marked, data.markLabel]]] },
      { label: "Otázky k textu", tab: "vocab", entries: data.quiz.map((item, index) => [`quiz-${index + 1}`, [data.model, item]]) },
      { label: "Cvičení A", tab: "exA", entries: data.exA.map((item, index) => [`exA-${index + 1}`, data.exAInstructions ? [data.exAInstructions, item] : item]) },
      { label: "Cvičení B", tab: "exB", entries: data.exB.map((item, index) => [`exB-${index + 1}`, [data.exBInstructions, item]]) },
      { label: "Procvičování", tab: "practice", entries: [["practice", data.practice]] },
      { label: "Domácí úkol", tab: "homework", entries: [["homework", data.homework]] }
    ];
    const entries = groups.flatMap(group => group.entries.map(([key, content]) => ({
      key, content: key === "homework" ? [content, "homework-correction-credits-v1"] : content
    })));
    const lists = (options.listIds || ["structuredVocabGrid", "structuredQuiz", "structuredExAList", "structuredExBList"]).map(id => document.getElementById(id));
    const panel = document.createElement("aside");
    panel.hidden = true;
    panel.className = "glass-card rounded-2xl p-4";
    panel.innerHTML = `
      <details>
        <summary class="cursor-pointer font-bold text-sky-200">Učitelský přehled – kontrola obsahu</summary>
        <p class="mt-2 text-sm text-slate-300">Zaškrtni zkontrolované položky přímo v lekci. Po načtení jsou nezkontrolované v učitelském režimu nahoře; během práce je můžeš znovu seřadit tlačítkem. Změny jsou jen návrh, dokud nenahradíš kód v HTML a stránku nezveřejníš.</p>
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <label class="flex items-center gap-2"><input id="reviewTeacherMode" type="checkbox" checked> Učitelský režim</label>
          <button type="button" id="reviewSort" class="rounded-lg bg-slate-700 px-3 py-2">Seřadit čekající nahoru</button>
        </div>
        <div id="reviewSummary" class="mt-3 flex flex-wrap gap-2"></div>
        <label for="reviewCode" class="mt-4 block font-semibold">Kód schválení</label>
        <p class="text-sm text-slate-300">Zkopíruj tento řádek a nahraď jím řádek <code>window.B1_LESSON_REVIEW</code> v HTML souboru této lekce. Potom změnu zveřejni.</p>
        <textarea id="reviewCode" rows="4" readonly class="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 p-3 font-mono text-sm"></textarea>
        <div class="mt-2 flex flex-wrap gap-2"><button type="button" id="reviewCopy" class="rounded-lg bg-sky-700 px-3 py-2 font-bold">Kopírovat kód</button><button type="button" id="reviewResetDraft" class="rounded-lg bg-slate-700 px-3 py-2">Zahodit místní návrh</button></div>
        <p id="reviewStatus" class="mt-2 text-sm text-slate-300" aria-live="polite"></p>
      </details>`;
    root.prepend(panel);
    const status = panel.querySelector("#reviewStatus");
    const mode = panel.querySelector("#reviewTeacherMode");
    const summary = panel.querySelector("#reviewSummary");
    const code = panel.querySelector("#reviewCode");
    let teacher = false;
    let ready = false;
    let unavailable = false;
    let draft = {};
    let draftAvailable = true;
    const hashes = new Map();
    const order = new Map(entries.map((entry, index) => [entry.key, index]));

    const publishedApproval = key => hashes.has(key) && published && published[key] === hashes.get(key);
    const draftApproval = key => {
      const change = teacher && draft[key];
      return change && change.hash === hashes.get(key) ? change.approved : publishedApproval(key);
    };
    const isTeacherMode = () => teacher && mode.checked;
    const approved = key => isTeacherMode() ? draftApproval(key) : publishedApproval(key);
    const observer = new MutationObserver(() => {
      if (options.decorate) options.decorate();
      paint();
      sortLists();
    });
    const observe = () => lists.forEach(list => observer.observe(list, { childList: true }));
    const sortLists = () => {
      observer.disconnect();
      lists.forEach(list => {
        const cards = [...list.children].filter(element => element.dataset.reviewKey);
        cards.sort((a, b) => {
          const aKey = a.dataset.reviewKey;
          const bKey = b.dataset.reviewKey;
          return (isTeacherMode() ? Number(approved(aKey)) - Number(approved(bKey)) : 0) + (order.get(aKey) - order.get(bKey)) / (entries.length + 1);
        });
        cards.forEach(card => list.appendChild(card));
      });
      observe();
    };
    const paint = () => {
      root.querySelectorAll("[data-review-key]").forEach(element => {
        const key = element.dataset.reviewKey;
        let control = element.querySelector(":scope > .b1-review-control");
        if (!control) {
          control = document.createElement("div");
          control.className = "b1-review-control mb-2 flex flex-wrap items-center gap-2 text-sm";
          control.innerHTML = `<span class="review-badge rounded-full border border-amber-500/50 bg-amber-950/50 px-2 py-1 font-semibold text-amber-200">Beta · čeká na revizi</span><label class="review-label flex items-center gap-2 text-sky-200" hidden><input type="checkbox" class="review-checkbox"><span class="review-label-text">Schváleno</span></label>`;
          if (element.tagName === "FIELDSET") element.insertBefore(control, element.querySelector("legend").nextSibling);
          else element.prepend(control);
        }
        const checkbox = control.querySelector(".review-checkbox");
        const label = control.querySelector(".review-label");
        checkbox.dataset.reviewTarget = key;
        checkbox.checked = Boolean(approved(key));
        checkbox.disabled = !ready;
        label.hidden = !isTeacherMode();
        label.style.display = isTeacherMode() ? "flex" : "none";
        const change = draft[key];
        label.querySelector(".review-label-text").textContent = change && change.hash === hashes.get(key) ? "Schváleno (návrh)" : "Schváleno";
        const badge = control.querySelector(".review-badge");
        badge.hidden = Boolean(approved(key));
        badge.textContent = ready ? "Beta · čeká na revizi" : unavailable ? "Stav revize nelze ověřit" : "Načítá se stav revize…";
      });
      if (!teacher || !ready) return;
      summary.replaceChildren();
      groups.forEach(group => {
        const remaining = group.entries.filter(([key]) => !draftApproval(key)).length;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm";
        button.textContent = `${group.label}: ${remaining} čeká / ${group.entries.length}`;
        button.addEventListener("click", () => {
          window.switchTab(`tab-${group.tab}`);
          if (group.label === "Slovní zásoba") {
            if (options.clearVocabFilter) options.clearVocabFilter();
            else {
              const search = document.getElementById("structuredSearch");
              const category = document.getElementById("structuredCategory");
              search.value = "";
              category.value = "all";
              search.dispatchEvent(new Event("input"));
            }
          }
          const first = group.entries.find(([key]) => !draftApproval(key)) || group.entries[0];
          const target = first && [...root.querySelectorAll("[data-review-key]")].find(element => element.dataset.reviewKey === first[0]);
          if (target) target.scrollIntoView({ block: "center", behavior: "smooth" });
        });
        summary.appendChild(button);
      });
      const selected = {};
      entries.forEach(({ key }) => { if (draftApproval(key)) selected[key] = hashes.get(key); });
      code.value = `<script>window.B1_LESSON_REVIEW = ${JSON.stringify(selected).replace(/</g, "\\u003c")};<\/script>`;
    };

    root.addEventListener("change", event => {
      const checkbox = event.target.closest(".review-checkbox");
      if (!checkbox || !isTeacherMode() || !ready) return;
      const key = checkbox.dataset.reviewTarget;
      if (checkbox.checked === publishedApproval(key)) delete draft[key];
      else draft[key] = { hash: hashes.get(key), approved: checkbox.checked };
      if (draftAvailable) {
        try {
          localStorage.setItem(draftKey, JSON.stringify(draft));
          status.textContent = "Návrh je uložen v tomto prohlížeči. Pro studenty zveřejni vygenerovaný kód.";
        } catch (error) {
          status.textContent = "Návrh se nepodařilo uložit v prohlížeči. Zkopíruj kód před zavřením stránky.";
          console.error("Návrh revize se nepodařilo uložit.", error);
        }
      }
      if (options.decorate) options.decorate();
      paint();
    });
    mode.addEventListener("change", () => { paint(); sortLists(); });
    panel.querySelector("#reviewSort").addEventListener("click", sortLists);
    panel.querySelector("#reviewResetDraft").addEventListener("click", () => {
      try {
        localStorage.removeItem(draftKey);
        draft = {};
        draftAvailable = true;
        status.textContent = "Místní návrh byl zahozen. Zobrazuje se zveřejněný stav.";
        paint();
        sortLists();
      } catch (error) {
        status.textContent = "Místní návrh se nepodařilo odstranit.";
        console.error("Návrh revize se nepodařilo odstranit.", error);
      }
    });
    panel.querySelector("#reviewCopy").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.value);
        status.textContent = "Kód je zkopírován. Nahraď jím řádek v HTML a změnu zveřejni.";
      } catch (error) {
        code.focus();
        code.select();
        status.textContent = "Automatické kopírování se nezdařilo. Označený kód zkopíruj ručně.";
      }
    });
    if (options.decorate) options.decorate();
    paint();
    observe();
    if (typeof firebase !== "undefined" && firebase.auth) {
      firebase.auth().onAuthStateChanged(user => {
        teacher = Boolean(user && user.email === TEACHER_EMAIL);
        panel.hidden = !teacher;
        paint();
        sortLists();
      });
    } else {
      console.error("Učitelský režim není dostupný: Firebase Authentication se nenačetlo.");
    }

    try {
      if (!window.crypto || !window.crypto.subtle) throw new Error("Web Crypto není dostupné.");
      const encoder = new TextEncoder();
      await Promise.all(entries.map(async entry => {
        const bytes = encoder.encode(JSON.stringify([FORMAT_VERSION, entry.key, entry.content]));
        const digest = await crypto.subtle.digest("SHA-256", bytes);
        hashes.set(entry.key, [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join(""));
      }));
      try {
        const stored = localStorage.getItem(draftKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Neplatný formát návrhu.");
          draft = parsed;
        }
      } catch (error) {
        draftAvailable = false;
        status.textContent = "Místní návrh se nepodařilo načíst. Zkopíruj kód před zavřením stránky.";
        console.error("Návrh revize se nepodařilo načíst.", error);
      }
      ready = true;
      paint();
      sortLists();
    } catch (error) {
      unavailable = true;
      status.textContent = "Stav revize nelze ověřit. Použij zabezpečené připojení (HTTPS) a obnov stránku.";
      console.error("Stav revize se nepodařilo ověřit.", error);
      paint();
    }
  };
  const mountFamily = (data, published) => {
    const root = document.querySelector("main");
    const grammar = document.querySelector("#tab-vocab > .glass-card");
    const model = document.getElementById("modelText").closest(".glass-card");
    const practice = document.getElementById("tab-tool");
    const homework = document.getElementById("tab-homework");
    [[grammar, "grammar"], [model, "model"], [practice, "practice"], [homework, "homework"]]
      .forEach(([element, key]) => { element.dataset.reviewKey = key; });
    const groups = [
      { label: "Gramatika", tab: "vocab", entries: [["grammar", B1Grammar.content("past")]] },
      { label: "Slovní zásoba", tab: "vocab", entries: data.vocab.map(item => [`vocab-${item.cz}`, item]) },
      { label: "Modelový text", tab: "vocab", entries: [["model", [data.model, staticContent(model)]]] },
      { label: "Otázky k textu", tab: "vocab", entries: data.quiz.map((item, index) => [`quiz-${index + 1}`, [data.model, item]]) },
      { label: "Cvičení A", tab: "exA", entries: data.exercises.map((item, index) => [`exA-${index + 1}`, item]) },
      { label: "Cvičení B", tab: "exB", entries: data.upgrades.map((item, index) => [`exB-${index + 1}`, item]) },
      { label: "Procvičování", tab: "tool", entries: [["practice", staticContent(practice)]] },
      { label: "Domácí úkol", tab: "homework", entries: [["homework", staticContent(homework)]] }
    ];
    return mount(data, root, published, {
      draftKey: `b1:family:${window.B1_LESSON.number}:review-draft`,
      groups,
      listIds: ["vocabGrid", "quizList", "exAList", "exBList"],
      clearVocabFilter: () => {
        const search = document.getElementById("vocabSearch");
        search.value = "";
        document.querySelector('.filter-btn[data-filter="all"]').click();
      }
    });
  };
  const mountTravel = data => {
    const root = document.querySelector("main");
    const grammar = document.getElementById("b1Grammar");
    const grammarDetails = document.getElementById("vocabGrid").nextElementSibling;
    const model = document.getElementById(data.modelId).closest(".glass-card");
    const practice = document.getElementById(`tab-${data.practiceTab}`);
    const homework = document.querySelector("#tab-homework > .glass-card");
    [[grammar, "grammar"], [model, "model"], [practice, "practice"], [homework, "homework"]]
      .forEach(([element, key]) => { element.dataset.reviewKey = key; });
    const modelContent = [data.model, data.modelLogic, staticContent(model)];
    const groups = [
      { label: "Gramatika", tab: "vocab", entries: [["grammar", [B1Grammar.content("genitive"), staticContent(grammarDetails)]]] },
      { label: "Slovní zásoba", tab: "vocab", entries: data.vocab.map(item => [`vocab-${encodeURIComponent(item.cz)}`, item]) },
      { label: "Modelový text", tab: "vocab", entries: [["model", modelContent]] },
      { label: "Otázky k textu", tab: "vocab", entries: data.quiz.map((item, index) => [`quiz-${index + 1}`, [modelContent, item]]) },
      { label: "Cvičení A", tab: "exA", entries: data.exercises.map((item, index) => [`exA-${index + 1}`, item]) },
      { label: "Cvičení B", tab: "exB", entries: data.upgrades.map((item, index) => [`exB-${index + 1}`, item]) },
      { label: "Procvičování", tab: data.practiceTab, entries: [["practice", [staticContent(practice), data.practice]]] },
      { label: "Domácí úkol", tab: "homework", entries: [["homework", staticContent(homework)]] }
    ];
    return mount(data, root, window.B1_LESSON_REVIEW, {
      draftKey: `b1:travel:${window.B1_LESSON.number}:review-draft`,
      groups,
      listIds: ["vocabGrid", "quiz", "drillList", "upgradeList"],
      clearVocabFilter: () => {
        document.getElementById("vocabSearch").value = "";
        document.getElementById("vocabCategory").value = "all";
        data.renderVocab();
      }
    });
  };
  const mountStandaloneFamily = data => {
    const root = document.querySelector("main");
    const grammar = document.querySelector("#tab-vocab > .glass-card");
    const model = document.getElementById("storyContainer").closest(".glass-card");
    const practice = document.getElementById("tab-exC");
    const homework = document.getElementById("tab-homework");
    [[grammar, "grammar"], [model, "model"], [practice, "practice"], [homework, "homework"]]
      .forEach(([element, key]) => { element.dataset.reviewKey = key; });
    const questions = [...document.querySelectorAll("#familyQuiz > div")].map((card, index) => {
      card.dataset.reviewKey = `quiz-${index + 1}`;
      const options = [...card.querySelectorAll("label")].map(label => ({
        text: label.textContent.trim(),
        correct: label.querySelector("input").dataset.correct === "true"
      })).sort((a, b) => a.text.localeCompare(b.text, "cs"));
      return { question: card.querySelector("p").textContent, options };
    });
    const modelContent = [data.model, staticContent(model.querySelector("div"))];
    const groups = [
      { label: "Gramatika", tab: "vocab", entries: [["grammar", B1Grammar.content("past")]] },
      { label: "Slovní zásoba", tab: "vocab", entries: data.vocab.map(item => [`vocab-${encodeURIComponent(item.cz)}`, item]) },
      { label: "Modelový text", tab: "vocab", entries: [["model", modelContent]] },
      { label: "Otázky k textu", tab: "vocab", entries: questions.map((item, index) => [`quiz-${index + 1}`, [modelContent, item]]) },
      { label: "Cvičení A", tab: "exA", entries: data.exercises.map((item, index) => [`exA-${index + 1}`, item]) },
      { label: "Cvičení B", tab: "exB", entries: data.upgrades.map((item, index) => [`exB-${index + 1}`, item]) },
      { label: "Procvičování", tab: "exC", entries: [["practice", data.practice]] },
      { label: "Domácí úkol", tab: "homework", entries: [["homework", staticContent(homework)]] }
    ];
    return mount(data, root, window.B1_LESSON_REVIEW, {
      draftKey: `b1:family:${window.B1_LESSON.number}:review-draft`,
      groups,
      listIds: ["vocabGrid", "familyQuiz", "exAList", "exBGrid"],
      clearVocabFilter: () => {
        document.getElementById("vocabSearch").value = "";
        data.resetVocabFilter();
      }
    });
  };
  const mountLegacyTravel = data => {
    const root = document.querySelector("main");
    const grammar = document.querySelector(data.grammarSelector);
    const practice = document.getElementById(`tab-${data.practiceTab}`);
    const homework = document.getElementById("tab-homework");
    [[grammar, "grammar"], [practice, "practice"], [homework, "homework"]]
      .forEach(([element, key]) => { element.dataset.reviewKey = key; });
    const modelEntries = data.models.map((model, index) => {
      const card = document.getElementById(model.id).closest(".glass-card");
      const key = data.models.length === 1 ? "model" : `model-${index + 1}`;
      card.dataset.reviewKey = key;
      return [key, [model.source, staticContent(card.querySelector("h3").parentElement)]];
    });
    const quizEntries = data.quizzes.flatMap((quiz, group) =>
      quiz.items.map((item, index) => [`quiz-${group + 1}-${index + 1}`, [modelEntries[group][1], item]]));
    const exerciseEntries = data.exercises.flatMap((set, group) =>
      set.items.map((item, index) => [`exA-${group + 1}-${index + 1}`, item]));
    const groups = [
      { label: "Gramatika", tab: "vocab", entries: [["grammar", data.grammarSource]] },
      { label: "Slovní zásoba", tab: "vocab", entries: data.vocab.map(item => [`vocab-${encodeURIComponent(item.cz)}`, item]) },
      { label: "Modelový text", tab: "vocab", entries: modelEntries },
      { label: "Otázky k textu", tab: "vocab", entries: quizEntries },
      { label: "Cvičení A", tab: "exA", entries: exerciseEntries },
      { label: "Cvičení B", tab: "exB", entries: data.upgrades.map((item, index) => [`exB-${index + 1}`, item]) },
      { label: "Procvičování", tab: data.practiceTab, entries: [["practice", data.practice]] },
      { label: "Domácí úkol", tab: "homework", entries: [["homework", staticContent(homework)]] }
    ];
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
    return mount(data, root, window.B1_LESSON_REVIEW, {
      draftKey: `b1:travel:${window.B1_LESSON.number}:review-draft`,
      groups,
      listIds: ["vocabGrid", ...data.quizzes.map(quiz => quiz.id), ...data.exercises.map(set => set.id), "exBGrid"],
      decorate,
      clearVocabFilter: () => {
        document.getElementById("vocabSearch").value = "";
        data.resetVocabFilter();
      }
    });
  };
  return { mount, mountFamily, mountStandaloneFamily, mountTravel, mountLegacyTravel };
})();
