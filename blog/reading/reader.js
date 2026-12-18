(() => {
  const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
  const FREE_PARAGRAPHS = 4;
  const MISSING = "not translated";
  const lower = word => word.toLocaleLowerCase("cs-CZ");

  const theme = window.READING_THEME || {};
  const root = document.documentElement.style;
  root.setProperty("--reading-accent", theme.accent);
  root.setProperty("--reading-mark-bg", theme.markBackground);
  root.setProperty("--reading-mark-text", theme.markText);
  root.setProperty("--reading-translation", theme.translationColor);
  root.setProperty("--reading-missing", theme.missingColor);
  root.setProperty("--reading-font", theme.textFont);
  root.setProperty("--reading-size", theme.textSize);
  root.setProperty("--reading-line", theme.lineHeight);
  root.setProperty("--reading-max", theme.maxWidth);

  const id = new URLSearchParams(location.search).get("text");
  const text = window.READING_TEXTS.find(item => item.id === id);
  if (!text) {
    document.getElementById("reader-missing").style.display = "block";
    document.querySelector(".reader-controls").style.display = "none";
    document.getElementById("reader-vocab").style.display = "none";
    document.getElementById("reader-untranslated").style.display = "none";
    document.getElementById("reader-text").style.display = "none";
    document.getElementById("reader-title").textContent = "Reading";
    return;
  }

  // Marks are stored per occurrence ("paragraph.word"), so only the clicked form is marked.
  const storageKey = `reading-marks:${text.id}:occurrences`;
  const loadMarks = () => {
    try { return new Set(JSON.parse(localStorage.getItem(storageKey)) || []); } catch (e) { return new Set(); }
  };
  const saveMarks = () => {
    try { localStorage.setItem(storageKey, JSON.stringify([...marks])); } catch (e) { /* storage unavailable */ }
  };
  const marks = loadMarks();

  const body = document.getElementById("reader-text");
  const vocabList = document.getElementById("reader-vocab");
  const count = document.getElementById("reader-count");
  const untranslatedList = document.getElementById("reader-untranslated-list");
  const untranslatedCount = document.getElementById("reader-untranslated-count");

  document.title = `${text.title} | HáCZech`;
  document.getElementById("reader-title").textContent = text.title;
  document.getElementById("reader-meta").textContent = `${text.author} · úroveň ${text.level}`;
  document.getElementById("reader-license").textContent = text.license;

  const words = [];
  const untranslated = new Set();
  const placeAfter = {};
  if (text.illustrations) {
    text.illustrations.forEach(item => {
      const figure = document.createElement("figure");
      const img = document.createElement("img");
      img.src = item.src;
      img.alt = item.alt || "";
      img.loading = "lazy";
      figure.append(img);
      placeAfter[item.after] = figure;
    });
  }
  text.paragraphs.forEach((paragraph, p) => {
    const element = document.createElement("p");
    // Paragraphs from FREE_PARAGRAPHS on are blurred for visitors who are not logged in (see scripts-header.js).
    if (p >= FREE_PARAGRAPHS) element.classList.add("hacz-locked");
    let last = 0;
    let index = 0;
    for (const match of paragraph.matchAll(WORD)) {
      if (match.index > last) element.append(paragraph.slice(last, match.index));
      const key = lower(match[0]);
      const ruby = document.createElement("ruby");
      ruby.className = "reader-word";
      ruby.textContent = match[0];
      ruby.dataset.occ = `${p}.${index++}`;
      ruby.dataset.form = match[0];
      ruby.dataset.key = key;
      ruby.setAttribute("role", "button");
      ruby.tabIndex = 0;
      element.append(ruby);
      words.push(ruby);
      if (!text.vocab[key]) untranslated.add(key);
      last = match.index + match[0].length;
    }
    if (last < paragraph.length) element.append(paragraph.slice(last));
    body.append(element);
    if (placeAfter[p]) {
      if (p >= FREE_PARAGRAPHS) placeAfter[p].classList.add("hacz-locked");
      body.append(placeAfter[p]);
    }
  });

  const firstLocked = body.querySelector(".hacz-locked");
  if (firstLocked) {
    document.documentElement.classList.add("hacz-teaser");
    const banner = document.createElement("div");
    banner.className = "hacz-unlock-banner";
    banner.innerHTML = "<span>🔒 Log in to read the rest of this text.</span><button type=\"button\">Log in</button>";
    banner.querySelector("button").onclick = () => { const icon = document.getElementById("auth-icon"); if (icon) icon.click(); };
    firstLocked.before(banner);
  }

  const translationOf = key => text.vocab[key] || null;

  const render = () => {
    words.forEach(word => {
      const marked = marks.has(word.dataset.occ);
      word.classList.toggle("is-marked", marked);
      word.querySelector("rt")?.remove();
      if (marked) {
        const rt = document.createElement("rt");
        const english = translationOf(word.dataset.key);
        rt.textContent = english || MISSING;
        rt.classList.toggle("is-missing", !english);
        word.append(rt);
      }
    });

    const markedWords = words.filter(word => marks.has(word.dataset.occ));
    vocabList.replaceChildren(...markedWords.map(word => {
      const li = document.createElement("li");
      li.textContent = `${word.dataset.form} — ${translationOf(word.dataset.key) || MISSING}`;
      return li;
    }));
    count.textContent = `Označeno: ${markedWords.length}`;
  };

  const markWord = word => {
    if (!marks.has(word.dataset.occ)) {
      marks.add(word.dataset.occ);
      saveMarks();
      render();
    }
  };

  body.addEventListener("click", event => {
    const word = event.target.closest(".reader-word");
    if (word) markWord(word);
  });
  body.addEventListener("keydown", event => {
    const word = event.target.closest(".reader-word");
    if (word && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      markWord(word);
    }
  });

  document.getElementById("reader-clear").addEventListener("click", () => {
    marks.clear();
    saveMarks();
    render();
  });

  untranslatedCount.textContent = `Nepřeloženo: ${untranslated.size} slov`;
  untranslatedList.replaceChildren(...[...untranslated].map(key => {
    const li = document.createElement("li");
    li.textContent = key;
    return li;
  }));

  render();
})();
