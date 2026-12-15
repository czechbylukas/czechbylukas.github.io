// Per-item teacher review shared by grammar, quiz, podcast and B1 pages.
// Approvals live inline (window.REVIEW_APPROVALS, or "review" in an episode JSON) as {key: fingerprint}.
// The fingerprint covers the item content, so any change makes the item pending again.

const IGNORE = "[data-review-ignore], [data-review-status], .review-panel, .review-controls, script, style";

const STYLE = `
.review-controls { display: inline-flex; gap: 6px; align-items: center; margin: 0 0 4px; font-size: 12px; font-weight: 600; vertical-align: middle; }
.review-item-badge { padding: 1px 8px; border-radius: 999px; background: #fed7aa; color: #9a3412; border: 1px solid #f97316; white-space: nowrap; }
.review-tick { display: inline-flex; gap: 4px; align-items: center; padding: 1px 8px; border-radius: 999px; background: #1e293b; color: #e2e8f0; cursor: pointer; white-space: nowrap; }
.review-tick input { margin: 0; width: 14px; height: 14px; }
[data-review-key]:not(h2):not(h3):not(fieldset) { position: relative; }
[data-review-key]:not(h2):not(h3):not(fieldset) > .review-controls { position: absolute; top: 4px; right: 4px; z-index: 5; margin: 0; }
.review-panel { margin: 12px 0; padding: 8px 12px; border-radius: 8px; background: #1e293b; color: #e2e8f0; font-size: 13px; line-height: 1.4; }
.review-panel summary { cursor: pointer; font-weight: 700; color: #bae6fd; }
.review-panel p { margin: 6px 0; font-size: 12px; color: #94a3b8; }
.review-panel-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; }
.review-chip { padding: 2px 8px; border-radius: 6px; background: #334155; font-size: 12px; }
.review-panel-actions { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; }
.review-panel button { padding: 3px 8px; border-radius: 6px; background: #334155; color: #f1f5f9; border: 0; font-size: 12px; cursor: pointer; }
.review-panel button.primary { background: #0369a1; }
.review-panel textarea { width: 100%; font-family: monospace; font-size: 11px; background: #0f172a; color: #e2e8f0; border: 1px solid #334155; border-radius: 6px; padding: 4px; }
.review-panel-footer { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
.review-sorted:not(.grid) { display: flex; flex-direction: column; }
.review-sorted:not(.grid) > * { margin-top: 0 !important; }
.review-sorted:not(.grid).space-y-2 { gap: .5rem; }
.review-sorted:not(.grid).space-y-3 { gap: .75rem; }
.review-sorted:not(.grid).space-y-4 { gap: 1rem; }
.review-sorted:not(.grid).space-y-5 { gap: 1.25rem; }
.review-sorted:not(.grid).space-y-6 { gap: 1.5rem; }
.review-sorted > .review-approved { order: 1; }
`;

let session = null;

function cyrb53(text) {
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
        const ch = text.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

function fingerprint(key, content) {
    return cyrb53(`${key}\u0000${content.replace(/\s+/g, " ").trim()}`);
}

function dedupe(items) {
    const seen = new Map();
    items.forEach(item => {
        const count = seen.get(item.key) || 0;
        seen.set(item.key, count + 1);
        if (count) item.key = `${item.key}#${count + 1}`;
    });
    return items;
}

// Collects every object inside arrays, walking nested objects. Entries are not descended into.
function collect(value, path, out, useIds) {
    if (Array.isArray(value)) {
        value.forEach((entry, index) => {
            if (!entry || typeof entry !== "object") return;
            const id = useIds && entry.id !== undefined ? entry.id : index;
            const label = ["czech", "question", "word", "title", "verb", "name"].map(field => entry[field]).find(text => typeof text === "string");
            out.push({ key: `${path}[${id}]`, label: label || `${path}[${id}]`, content: JSON.stringify(entry), group: path.split(/[.[]/)[0] });
        });
    } else if (value && typeof value === "object") {
        Object.entries(value).forEach(([name, child]) => collect(child, path ? `${path}.${name}` : name, out, useIds));
    }
}

function sectionText(heading, root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode: node => node.nodeType === Node.ELEMENT_NODE && node.matches(IGNORE) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    const parts = [];
    let active = false;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.nodeType === Node.ELEMENT_NODE) {
            if (node === heading) active = true;
            else if (active && /^H[23]$/.test(node.tagName)) break;
            continue;
        }
        if (active && !heading.contains(node)) parts.push(node.textContent);
    }
    return parts.join(" ");
}

function headingItems(root) {
    const items = [...root.querySelectorAll("h2, h3")]
        .filter(heading => !heading.closest(IGNORE))
        .map(heading => {
            const copy = heading.cloneNode(true);
            copy.querySelectorAll(".review-controls").forEach(node => node.remove());
            const label = copy.textContent.trim().replace(/\s+/g, " ");
            return { key: `heading:${label}`, label, content: sectionText(heading, root), heading };
        });
    return dedupe(items);
}

// Text that students change while working (inputs, feedback, counters) is not part of the reviewed content.
const CONTENT_IGNORE = "input, textarea, button, select, [aria-live], [data-review-ignore], .review-controls, .review-panel, #homeworkCount, #homeworkWordCount, #practiceCount, #plannerWordCount, #modelText, #markCount, #dialogText, #modelLetter, #genitiveMarkCount, #roleplayGoals";

function elementContent(element) {
    if (element.hasAttribute("data-review-content")) return element.dataset.reviewContent;
    const answers = [...element.querySelectorAll("[data-answer], input[type=radio]")].map(node =>
        `${node.dataset.answer ?? ""}=${node.getAttribute("value") ?? ""}${node.hasAttribute("data-alternatives") ? `;alternatives=${node.dataset.alternatives}` : ""}`);
    const images = [...element.querySelectorAll("[data-review-image]")].map(node => `image=${node.getAttribute("src")}|${node.getAttribute("alt")}`);
    const copy = element.cloneNode(true);
    copy.querySelectorAll(CONTENT_IGNORE).forEach(node => node.remove());
    return `${copy.textContent} ${answers.join(" ")}${images.length ? ` ${images.join(" ")}` : ""}`;
}

function itemLabel(node) {
    const copy = node.cloneNode(true);
    copy.querySelectorAll(".review-controls").forEach(child => child.remove());
    const title = copy.querySelector("h2, h3, legend, b") || copy;
    return (title.textContent || node.dataset.reviewKey).trim().replace(/\s+/g, " ").slice(0, 80);
}

// Each item is grouped under the nearest preceding h2, which the panel shows as a count chip.
function elementItems(root) {
    let group = "";
    const items = [];
    root.querySelectorAll("h2, [data-review-key]").forEach(node => {
        if (node.dataset.reviewKey === undefined) {
            group = node.textContent.trim().replace(/\s+/g, " ").slice(0, 40);
            return;
        }
        items.push({
            key: node.dataset.reviewKey,
            label: itemLabel(node),
            content: elementContent(node),
            group
        });
    });
    return items;
}

function computeStates(items, approved) {
    const states = new Map();
    items.forEach(item => {
        const hash = fingerprint(item.key, item.content);
        states.set(item.key, { hash, done: approved[item.key] === hash });
    });
    return states;
}

export function pendingCount(items, approved = {}) {
    return [...computeStates(items, approved).values()].filter(state => !state.done).length;
}

// Episode items are single questions: levels.<level>.exercises[e].items[i], matching the keys the podcast page renders.
export function episodeItems(data) {
    const items = [];
    Object.entries(data.levels || {}).forEach(([level, block]) => {
        (block.exercises || []).forEach((exercise, e) => {
            (exercise.items || []).forEach((item, i) => {
                const prompt = typeof item === "string" ? item : item.prompt;
                const label = `${level} · ${exercise.title || `cvičení ${e + 1}`} · ${i + 1}. ${String(prompt || "").replace(/<[^>]+>/g, "")}`;
                items.push({ key: `levels.${level}.exercises[${e}].items[${i}]`, label: label.slice(0, 120), content: JSON.stringify(item), group: level });
            });
        });
    });
    Object.entries(data.levels || {}).forEach(([level, block]) => {
        (block.vocabulary || []).forEach((word, i) => {
            items.push({ key: `levels.${level}.vocabulary[${i}]`, label: `${level} · slovní zásoba · ${word.czech || i + 1}`, content: JSON.stringify(word), group: level });
        });
    });
    collect(data.answer_key, "answer_key", items, false);
    return dedupe(items);
}

function refreshItems() {
    if (session.collect) session.items = session.collect();
}

function ensureMarker() {
    let marker = document.querySelector("[data-review-status]");
    if (!marker) {
        marker = document.createElement("p");
        marker.dataset.reviewStatus = "";
        marker.hidden = true;
        (document.querySelector("main") || document.body).prepend(marker);
    }
    return marker;
}

function ensureStyle() {
    if (document.getElementById("review-style")) return;
    const style = document.createElement("style");
    style.id = "review-style";
    style.textContent = STYLE;
    document.head.append(style);
}

function refresh() {
    if (!session) return;
    refreshItems();
    const { marker, items } = session;
    session.states = computeStates(items, session.approved);
    const pending = [...session.states.values()].filter(state => !state.done).length;
    if (marker) {
        const params = new URLSearchParams(location.search);
        marker.dataset.reviewState = pending ? "pending" : "done";
        marker.textContent = pending ? "Čeká na revizi" : "Všechny položky zkontrolovány";
        marker.hidden = !params.has("reviewScan");
    }
    document.querySelectorAll("[data-review-key]").forEach(element => {
        ensureControls(element, session.states.get(element.dataset.reviewKey));
    });
    session.sortLists.forEach(list => {
        let hasApproved = false;
        [...list.children].forEach(element => {
            const approved = session.teacher && Boolean(session.states.get(element.dataset.reviewKey)?.done);
            element.classList.toggle("review-approved", approved);
            hasApproved ||= approved;
        });
        list.classList.toggle("review-sorted", hasApproved);
    });
    renderPanel();
}

// One controls element per keyed item: the pending badge and the "Schváleno" checkbox.
// Non-heading items position it absolutely so the page layout does not shift.
function ensureControls(element, state) {
    let controls = element.querySelector(":scope > .review-controls");
    if (!controls) {
        controls = document.createElement("span");
        controls.className = "review-controls";
        controls.innerHTML = '<span class="review-item-badge">Čeká na revizi</span>';
        controls.addEventListener("click", event => event.stopPropagation());
        const legend = element.tagName === "FIELDSET" ? element.querySelector(":scope > legend") : null;
        if (legend) legend.after(controls);
        else element.prepend(controls);
    }
    controls.querySelector(".review-item-badge").hidden = Boolean(state?.done);

    // The tick exists only while the teacher is signed in.
    let tick = controls.querySelector(".review-tick");
    if (session.teacher && !tick) {
        tick = document.createElement("label");
        tick.className = "review-tick";
        tick.innerHTML = '<input type="checkbox"> Schváleno';
        tick.querySelector("input").addEventListener("change", event => {
            const key = element.dataset.reviewKey;
            const current = session.states.get(key);
            if (!current) return;
            if (event.target.checked) session.approved[key] = current.hash;
            else delete session.approved[key];
            refresh();
        });
        controls.append(tick);
    } else if (!session.teacher && tick) {
        tick.remove();
        tick = null;
    }
    if (tick) tick.querySelector("input").checked = Boolean(state?.done);
}


function buildCode() {
    const selected = {};
    const shared = session.sharedReview ? { ...session.sharedReview.approved } : null;
    session.items.forEach(item => {
        const state = session.states.get(item.key);
        if (shared && item.key.startsWith(session.sharedReview.prefix)) {
            delete shared[item.key];
            if (state && state.done) shared[item.key] = state.hash;
        } else if (state && state.done) {
            selected[item.key] = state.hash;
        }
    });
    const json = JSON.stringify(selected, null, 2).replace(/</g, "\\u003c");
    if (session.format === "json") return `"review": ${json},`;
    if (session.format === "js") {
        const code = `window.${session.variable} = ${json};`;
        if (!shared) return code;
        const sharedJson = JSON.stringify(shared, null, 2).replace(/</g, "\\u003c");
        return `${code}\n\nwindow.${session.sharedReview.variable} = ${sharedJson};`;
    }
    return `<script>window.${session.variable} = ${json};<\/script>`;
}

function mountPanel() {
    const panel = document.createElement("details");
    panel.className = "review-panel";
    panel.open = false;

    const summary = document.createElement("summary");
    summary.textContent = "Učitelský přehled – kontrola obsahu";

    const hint = document.createElement("p");
    hint.textContent = "Zaškrtněte zkontrolované položky přímo u každého štítku. Po změně obsahu se položka vrátí do revize. Změny jsou jen návrh, dokud nenahradíte kód v HTML nebo v JSON epizody a stránku zveřejníte.";

    const where = document.createElement("p");
    if (session.format === "json" && session.fileName) {
        where.textContent = `Kód vložte do souboru episodes/${session.fileName} jako klíč "review" na nejvyšší úrovni JSON: vložte kód na druhý řádek, hned pod první řádek { (před "title"). Kód končí čárkou, ta je správně. Pokud tam už klíč "review" je, nahraďte ho celý (včetně čárky na konci). Soubor uložte a stránku zveřejněte.`;
    } else if ((session.format === "inline" || session.format === "js") && session.fileName) {
        where.textContent = `Kód vložte do souboru ${session.fileName} za inicializaci schválení. Nahraďte pouze přiřazení pro toto téma, ostatní témata ponechte. Soubor uložte a stránku zveřejněte.`;
    }
    if (session.sharedReview) {
        where.textContent += ` Sdílené položky uložte samostatně do ${session.sharedReview.fileName}, ostatní položky ponechte.`;
    }

    const actions = document.createElement("div");
    actions.className = "review-panel-actions";
    const clear = document.createElement("button");
    clear.type = "button";
    clear.textContent = "Zahodit změny na této stránce";
    clear.addEventListener("click", () => {
        session.approved = {};
        refresh();
    });
    actions.append(clear);

    const chips = document.createElement("div");
    chips.className = "review-panel-chips";

    const code = document.createElement("textarea");
    code.readOnly = true;
    code.rows = 6;
    const copy = document.createElement("button");
    copy.type = "button";
    copy.textContent = "Kopírovat kód";
    const status = document.createElement("p");
    status.setAttribute("aria-live", "polite");
    copy.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(code.value);
            status.textContent = "Kód byl zkopírován.";
        } catch {
            code.select();
            status.textContent = "Kód označen – zkopírujte jej ručně (Ctrl+C).";
        }
    });

    panel.append(summary, hint, where, actions, chips, code, copy, status);
    session.panel = { root: panel, chips, code, status, signature: null };
    const anchor = session.marker;
    if (anchor) anchor.after(panel);
    else document.querySelector("main, body").append(panel);
}

// Shows only totals per section (the h2 groups); individual ticks live next to each item.
function renderPanel() {
    if (!session || !session.panel) return;
    const { chips, code } = session.panel;
    const groups = new Map();
    session.items.forEach(item => {
        const group = groups.get(item.group) || { total: 0, pending: 0 };
        group.total += 1;
        if (!session.states.get(item.key)?.done) group.pending += 1;
        groups.set(item.group, group);
    });
    const signature = [...groups].map(([name, g]) => `${name}:${g.pending}/${g.total}`).join("|");
    if (signature !== session.panel.signature) {
        session.panel.signature = signature;
        chips.replaceChildren(...[...groups].map(([name, g]) => {
            const chip = document.createElement("span");
            chip.className = "review-chip";
            chip.textContent = `${name || "Obsah"}: ${g.pending} čeká / ${g.total}`;
            return chip;
        }));
    }
    code.value = buildCode();
}



// The teacher is the Firebase Auth user lukas@hackczech.com (the same check as the admin buttons on index.html).
// Students never get ticks or the panel. Scan frames (reviewScan) never get them either.
const TEACHER_EMAIL = "lukas@hackczech.com";

function setTeacher(value) {
    if (!session) return;
    session.teacher = value;
    if (value && !session.panel && !session.scan) mountPanel();
    if (!value && session.panel) {
        session.panel.root.remove();
        session.panel = null;
    }
    refresh();
}

// The login state comes from scripts-header.js (window.haczUser), which is the only place that talks to Firebase.
function watchTeacher() {
    const apply = user => setTeacher(user?.email === TEACHER_EMAIL);
    window.addEventListener("hacz-auth-changed", event => apply(event.detail));
    if (window.haczAuthReady) apply(window.haczUser);
}

function start({ items = [], collect, lists = [], sortLists = [], approved, format, variable = "REVIEW_APPROVALS", fileName, sharedReview }) {
    ensureStyle();
    const scan = new URLSearchParams(location.search).has("reviewScan");
    session = { marker: ensureMarker(), items, collect, sortLists,
        approved: { ...(approved || {}), ...(sharedReview?.approved || {}) },
        format, variable, fileName, sharedReview, states: new Map(), panel: null, teacher: false, scan };
    refresh();
    if (!scan) watchTeacher();
    lists.forEach(list => {
        if (list) new MutationObserver(refresh).observe(list, { childList: true });
    });
    return api;
}

// Grammar pages: every h2/h3 in <main> is a reviewable item.
export function initHeadingReview(root = document.querySelector("main") || document.body) {
    const items = headingItems(root);
    items.forEach(item => { item.heading.dataset.reviewKey = item.key; });
    return start({ items, approved: window.REVIEW_APPROVALS, format: "inline" });
}

// Quiz pages: every object inside the named global databases is a reviewable item.
export function initDatabaseReview(names, { approved = window.REVIEW_APPROVALS, variable = "REVIEW_APPROVALS", fileName, format = "inline", sharedReview } = {}) {
    const items = [];
    names.forEach(name => collect(window[name], name, items, true));
    if (sharedReview && (format !== "js" || !sharedReview.prefix || !sharedReview.variable
        || !sharedReview.fileName || !sharedReview.approved)) {
        throw new Error("Invalid shared database review options.");
    }
    return start({ items: dedupe(items), approved, format, variable, fileName, sharedReview });
}

// B1 pages: every element with data-review-key is an item. Items are read from the DOM on each refresh,
// so lists that the page re-renders keep their badges. Approvals live in the page's variable named by `variable`.
export function initElementReview({ root = document.querySelector("main") || document.body, approved, variable, lists = [], decorate } = {}) {
    return start({ collect: () => {
        decorate?.();
        return elementItems(root);
    }, lists, sortLists: lists, approved, format: "inline", variable });
}

// Podcast: items are rendered by the page, which tags elements with data-review-key and calls refresh().
export function initEpisodeReview(data, options = {}) {
    return start({ items: episodeItems(data), approved: data.review, format: "json", fileName: options.fileName });
}

export function refreshReview() {
    refresh();
}

export function isReviewTeacher() {
    return Boolean(session?.teacher && !session.scan);
}

export function approveReviewItems(keys) {
    if (!isReviewTeacher()) throw new Error("Teacher access is required to approve review items.");
    const states = keys.map(key => {
        const state = session.states.get(key);
        if (!state) throw new Error(`Unknown review item: ${key}`);
        return [key, state];
    });
    states.forEach(([key, state]) => { session.approved[key] = state.hash; });
    refresh();
}

const api = { refresh: refreshReview };

// Resolves with the marker state of a page loaded in a hidden frame.
export function scanReview(url, timeout = 15000) {
    return new Promise(resolve => {
        const target = new URL(url, location.href);
        target.searchParams.set("reviewScan", "1");
        const frame = document.createElement("iframe");
        frame.hidden = true;
        const started = Date.now();
        const finish = result => {
            clearInterval(timer);
            frame.remove();
            resolve(result);
        };
        const timer = setInterval(() => {
            const marker = frame.contentDocument?.querySelector("[data-review-status]");
            const state = marker?.dataset.reviewState;
            if (state === "pending" || state === "done") finish({ state, text: marker.textContent });
            else if (state === "error" || Date.now() - started > timeout) finish({ state: "unavailable" });
        }, 200);
        frame.src = target.href;
        document.body.append(frame);
    });
}
