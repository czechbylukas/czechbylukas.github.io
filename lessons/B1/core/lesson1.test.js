const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const lessonPath = path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "1_Moje_rodina.html");
const lessonHtml = fs.readFileSync(lessonPath, "utf8");
const dataSource = lessonHtml.match(/const DATA = (\{[\s\S]*?\n\});/);
assert.ok(dataSource, "Lesson data must be present");
const data = vm.runInNewContext(`(${dataSource[1]})`);
const adapterSource = lessonHtml.match(/const categoryLabels =[\s\S]*?B1LessonReview\.mount\("lessonContent"\);/)[0];
let lesson;
vm.runInNewContext(adapterSource, {
  DATA: data,
  B1Lesson: { mountStructured: value => { lesson = value; } },
  B1LessonReview: { mount() {} }
});

test("shared grammar script loads and renders its separate topics", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-grammar.js"), "utf8");
  const context = { window: {}, document: { currentScript: { src: "https://example.com/lessons/B1/core/b1-grammar.js" } }, URL };
  vm.runInNewContext(source, context);

  assert.match(context.window.B1Grammar.markup("questions"), /tvoření otázek/);
  assert.match(context.window.B1Grammar.markup("accusative"), /4\. pád \(akuzativ\)/);
  assert.match(context.window.B1Grammar.markup("pronounsNumerals"), /skloňování zájmen a číslovek/);
});

test("vocabulary supplies gender badges and past-tense agreement examples", () => {
  const nouns = data.vocab.filter(item => item.category === "noun");
  assert.equal(nouns.length, 20);
  for (const item of nouns) {
    assert.match(item.hint, /^(mužský|ženský|střední) rod/);
    assert.match(item.past, / byl[aoi]?$/);
  }
  const forms = new Map(lesson.vocab.map(item => [item[0], item[3]]));
  assert.equal(forms.get("rodina"), "rodina byla");
  assert.equal(forms.get("rodiče"), "rodiče byli");
  assert.equal(forms.get("dítě"), "dítě bylo");
  assert.equal(forms.get("žít s"), "{{žil|žila}} jsem s");
  assert.equal(lesson.vocabFormLabel, "Minulý čas");
});

test("second family lesson displays past-tense forms for every vocabulary card", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  const vocabSource = html.match(/const VOCAB_DATA = (\[[\s\S]*?\n    \]);/);
  const vocab = vm.runInNewContext(`(${vocabSource[1]})`);
  for (const item of vocab.filter(item => item.category === "family")) {
    assert.equal(item.past, `${item.cz} ${item.pos === "Noun (f)" ? "byla" : "byl"}`);
  }
  assert.equal(vocab.find(item => item.id === 12).past, "vdovec byl / vdova byla");
  assert.equal(vocab.find(item => item.id === 13).past, "byl rozvedený / byla rozvedená");
  assert.equal(vocab.find(item => item.id === 14).past, "byl svobodný / byla svobodná");
  const render = html.slice(html.indexOf("    function renderVocab() {"), html.indexOf("    function filterVocab()"));
  const grid = {};
  vm.runInNewContext(`${render}\nrenderVocab();`, {
    VOCAB_DATA: vocab,
    currentVocabCategory: "all",
    document: { getElementById: id => id === "vocabGrid" ? grid : { value: "" } },
    B1Lesson: { vocabBadge: () => "" },
    encodeURIComponent
  });
  assert.equal((grid.innerHTML.match(/<strong>Minulý čas:<\/strong>/g) || []).length, vocab.length);
  for (const item of vocab) assert.ok(grid.innerHTML.includes(item.past || item.gen), item.cz);
});

test("family story transfer preserves existing homework and separates paragraphs", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  const source = html.slice(html.indexOf("    function transferFamilyStory()"), html.indexOf("    function saveFamilyHomework()"));
  const field = { value: "Můj původní text.", events: 0, dispatchEvent() { this.events++; }, focus() {} };
  let accepted = false;
  let tab;
  const context = {
    document: {
      getElementById: () => field,
      querySelectorAll: () => [{ textContent: "První odstavec." }, { textContent: "Druhý odstavec." }]
    },
    Event: function () {},
    confirm: () => accepted,
    alert: () => assert.fail("Story should not be empty"),
    window: { switchTab: value => { tab = value; } }
  };
  vm.runInNewContext(source, context);
  context.transferFamilyStory();
  assert.equal(field.value, "Můj původní text.");
  assert.equal(field.events, 0);
  accepted = true;
  context.transferFamilyStory();
  assert.equal(field.value, "Můj původní text.\n\nPrvní odstavec.\n\nDruhý odstavec.");
  assert.equal(field.events, 1);
  assert.equal(tab, "tab-homework");
});

test("family homework restores drafts without overwriting conflicting text", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  const source = html.slice(html.indexOf("    function saveFamilyHomework()"), html.indexOf("    async function familyTreeImage()"));
  const field = { value: "" }, status = {};
  const storage = new Map([["draft", "Uložený úkol."]]);
  const context = {
    document: { getElementById: id => id === "homeworkTextarea" ? field : status },
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    console
  };
  vm.runInNewContext(`const FAMILY_HOMEWORK_KEY = "draft"; let familyHomeworkLoadFailed = false;\n${source}`, context);
  context.restoreFamilyHomework();
  assert.equal(field.value, "Uložený úkol.");
  field.value = "Nový úkol.";
  context.saveFamilyHomework();
  assert.equal(storage.get("draft"), "Nový úkol.");
  field.value = "Jiný text v poli.";
  context.restoreFamilyHomework();
  context.saveFamilyHomework();
  assert.equal(storage.get("draft"), "Nový úkol.");
  assert.match(status.textContent, /různé texty/);
});

test("family tree restores relatives and describes another person's former partner", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  const restore = html.slice(html.indexOf("    function restoreFamilyTree()"), html.indexOf("    /* STATE VARIABLES */"));
  const story = html.slice(html.indexOf("    function generateNarrativeStory()"), html.indexOf("    function readGeneratedStory()"));
  const elements = { name: { value: "" }, familyTreeStatus: {}, generatedStoryText: {} };
  const data = {
    profile: { name: "Alex" }, absences: { son: false },
    nodes: [
      { id: "root", firstname: "Alex", lastname: "", relation: "Já", gender: "M" },
      { id: "aunt", firstname: "Eva", lastname: "", relation: "Teta", gender: "Z", anchorId: "root" },
      { id: "ex", firstname: "Jan", lastname: "", relation: "Strýc", gender: "M", anchorId: "aunt", unionEnded: true }
    ]
  };
  const context = {
    document: { getElementById: id => elements[id] || { value: "" } },
    localStorage: { getItem: () => JSON.stringify(data) },
    placeForms() {},
    familyRelation: node => node.relation,
    console
  };
  vm.runInNewContext(`let familyNodes = []; const familyAbsences = { son: false }; const familyProfileFields = ["name"]; const FAMILY_TREE_KEY = "tree"; let familyTreeLoadFailed = false;\n${restore}\n${story}`, context);
  context.restoreFamilyTree();
  context.generateNarrativeStory();
  assert.equal(elements.name.value, "Alex");
  assert.match(elements.generatedStoryText.innerHTML, /Jan<\/strong> a Eva spolu dříve tvořili pár/);
  assert.doesNotMatch(elements.generatedStoryText.innerHTML, /Můj bývalý partner/);
});

test("family tree places relatives by generation and links only selected parents", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  const infer = html.slice(html.indexOf("    function inferRelation("), html.indexOf("    function updateStudentNode()"));
  const graph = html.slice(html.indexOf("    function familyGeneration("), html.indexOf("    function populateOtherParent("));
  const render = html.slice(html.indexOf("    function renderFamilyCanvas()"), html.indexOf("    function fitFamilyTreeRows()"));
  const nodes = [
    { id: "root", firstname: "Alex", lastname: "", relation: "Já", gender: "M" },
    { id: "father", firstname: "Pavel", lastname: "", relation: "Otec", gender: "M", anchorId: "root", relationType: "parent" },
    { id: "aunt", firstname: "Eva", lastname: "", relation: "Teta", gender: "Z", anchorId: "father", relationType: "sibling" },
    { id: "cousin", firstname: "Tomáš", lastname: "", relation: "Bratranec", gender: "M", anchorId: "aunt", relationType: "child" },
    { id: "brother", firstname: "Jan", lastname: "", relation: "Bratr", gender: "M", anchorId: "root", relationType: "sibling" },
    { id: "ex", firstname: "Dana", lastname: "", relation: "Přítelkyně", gender: "Z", anchorId: "root", relationType: "partner", unionEnded: true },
    { id: "child", firstname: "Adam", lastname: "", relation: "Syn", gender: "M", anchorId: "root", relationType: "child", otherParentId: "ex" },
    { id: "grandchild", firstname: "Míla", lastname: "", relation: "Syn", gender: "M", anchorId: "child", relationType: "child" }
  ];
  const canvas = {};
  const context = {
    document: { getElementById: () => canvas },
    populateFamilyAnchors() {},
    requestAnimationFrame() {},
    nodes
  };
  vm.runInNewContext(`let familyNodes = nodes; let selectedFamilyId = null;\n${infer}\n${graph}\n${render}`, context);
  context.renderFamilyCanvas();
  const rows = [...canvas.innerHTML.matchAll(/<section data-family-level="(-?\d+)"[\s\S]*?<\/section>/g)];
  const levels = new Map(rows.flatMap(row => [...row[0].matchAll(/data-node-id="([^"]+)"/g)].map(card => [card[1], Number(row[1])])));
  assert.equal(levels.size, nodes.length);
  assert.equal(levels.get("cousin"), 0);
  assert.equal(levels.get("brother"), levels.get("root"));
  assert.equal(levels.get("child"), 1);
  assert.equal(levels.get("grandchild"), 2);
  assert.equal(context.familyRelation(nodes[7]), "Vnuk");
  const generation = nodes.filter(node => context.familyGeneration(node) === 0);
  const branches = Array.from(context.familyRowGroups(generation), group => Array.from(group, node => node.id));
  assert.ok(branches.some(group => group.includes("root") && group.includes("brother") && group.includes("ex")));
  assert.ok(branches.some(group => group.includes("cousin") && !group.includes("root")));
  assert.ok(canvas.innerHTML.includes("Partner/ka: Alex"));
  const edges = Array.from(context.familyEdges(), edge => `${edge.from}:${edge.to}`);
  assert.ok(edges.includes("root:child"));
  assert.ok(edges.includes("ex:child"));
  assert.equal(edges.filter(edge => edge.endsWith(":cousin")).length, 1);
  nodes.push({ id: "uncle", firstname: "Karel", lastname: "", gender: "M", anchorId: "cousin", relationType: "parent" });
  assert.equal(context.familyOtherParent(nodes[3]).id, "uncle");
  assert.equal(context.familyParentCount(nodes[3]), 2);
  context.renderFamilyCanvas();
  assert.match(canvas.innerHTML, /Druhý rodič: Karel/);
});

test("removing one parent preserves children linked to the other parent", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  const remove = html.slice(html.indexOf("    function removeFamilyNode("), html.indexOf("    /* DYNAMIC FLUID NARRATIVE"));
  const nodes = [
    { id: "root" },
    { id: "partner", anchorId: "root", relationType: "partner" },
    { id: "child", anchorId: "partner", relationType: "child", otherParentId: "root" },
    { id: "grandchild", anchorId: "child", relationType: "child" }
  ];
  const context = { nodes, renderFamilyCanvas() {}, generateNarrativeStory() {}, saveFamilyTree() {} };
  vm.runInNewContext(`let familyNodes = nodes; let selectedFamilyId = null;\n${remove}\nfunction remaining() { return familyNodes; }`, context);
  context.removeFamilyNode(1);
  const remaining = context.remaining();
  assert.deepEqual(Array.from(remaining, node => node.id), ["root", "child", "grandchild"]);
  assert.equal(remaining[1].anchorId, "root");
  assert.equal(remaining[1].otherParentId, undefined);
});

test("family partner links use card positions after the drawing layer is inserted", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  const draw = html.slice(html.indexOf("    function drawFamilyConnections()"), html.indexOf("    function addFamilyNode()"));
  let inserted = false;
  const paths = [];
  const svg = {
    style: {},
    setAttribute() {},
    appendChild(path) { paths.push(path); },
    getBoundingClientRect: () => ({ left: 10, top: 100 })
  };
  const card = left => ({ getBoundingClientRect: () => ({ left, top: inserted ? 150 : 126, width: 80, height: 40 }) });
  const cards = { root: card(20), partner: card(140) };
  const canvas = {
    classList: { add() {} },
    scrollWidth: 400, clientWidth: 400, scrollHeight: 200, clientHeight: 200,
    querySelector(selector) {
      if (selector === ".family-links") return null;
      const match = selector.match(/data-node-id="([^"]+)"/);
      return match && cards[match[1]];
    },
    prepend() { inserted = true; }
  };
  const context = {
    document: {
      getElementById: () => canvas,
      createElementNS(namespace, tag) {
        if (tag === "svg") return svg;
        return { attrs: {}, setAttribute(name, value) { this.attrs[name] = value; } };
      }
    },
    familyEdges: () => [{ from: "root", to: "partner", kind: "partner", former: false }]
  };
  vm.runInNewContext(`${draw}\ndrawFamilyConnections();`, context);
  assert.match(paths[0].attrs.d, /^M 50 50 V /);
  assert.match(paths[0].attrs.d, / H 170 V 50$/);
});

test("family homework requires a current downloaded tree before opening email", async () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  const source = html.slice(html.indexOf("    let downloadedFamilyTreeSignature"), html.indexOf("    /* TEACHER NOTES SYNC"));
  const field = { value: "Můj úkol." }, status = {};
  const button = { disabled: false, focus() {} };
  const confirmation = { checked: false, focus() {} };
  let handler;
  const tab = { addEventListener: (type, fn) => { handler = fn; } };
  let linkHandler;
  const link = { click() { this.clicked = true; }, classList: { remove() {} }, addEventListener(type, fn) { linkHandler = fn; } };
  const familyNodes = [{ id: "root", firstname: "Alex" }];
  const context = {
    document: {
      getElementById: id => ({ homeworkTextarea: field, familyShareStatus: status, downloadFamilyTree: button, familyAttachConfirmation: confirmation, familyTreeDownloadLink: link, "tab-homework": tab })[id]
    },
    familyNodes,
    familyTreeImage: async () => "image",
    URL: { createObjectURL: () => "blob:test", revokeObjectURL() {} },
    setTimeout() {},
    console
  };
  vm.runInNewContext(source, context);
  const blocked = () => {
    let prevented = false;
    handler({ preventDefault() { prevented = true; } });
    return prevented;
  };
  assert.equal(blocked(), true);
  await context.downloadFamilyTreeImage();
  assert.equal(link.href, "blob:test");
  assert.equal(link.clicked, true);
  assert.match(status.textContent, /přilož soubor/);
  assert.equal(blocked(), true);
  confirmation.checked = true;
  assert.equal(blocked(), false);
  familyNodes[0].firstname = "Změna";
  assert.equal(blocked(), true);
  let staleLinkBlocked = false;
  linkHandler({ preventDefault() { staleLinkBlocked = true; } });
  assert.equal(staleLinkBlocked, true);
  context.familyTreeImage = async () => { throw new Error("export failed"); };
  context.console = { error() {} };
  await context.downloadFamilyTreeImage();
  assert.match(status.textContent, /nepodařilo/);
  assert.equal(blocked(), true);
  field.value = "   ";
  assert.equal(blocked(), false);
});

test("homework prerequisite blocks credit consumption before opening email", async () => {
  const core = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const source = core.slice(core.indexOf("  const setupHomeworkCorrection ="), core.indexOf("  let familyPassageTest ="));
  const element = () => ({ classList: { add() {} }, setAttribute() {}, insertAdjacentElement() {} });
  let click, transactions = 0, sent = 0, permitted = false;
  const button = { ...element(), addEventListener(type, handler) { click = handler; } };
  const user = { uid: "student" };
  const auth = { currentUser: user, onAuthStateChanged(handler) { handler(user); } };
  const ref = {
    on(type, handler) { handler({ val: () => 2 }); return handler; },
    async transaction(update) {
      transactions++;
      return { committed: true, snapshot: { val: () => update(2) } };
    }
  };
  const firebase = { auth: () => auth, database: () => ({ ref: () => ref }) };
  const context = {
    document: { createElement: element },
    window: { firebase },
    firebase,
    HOMEWORK_EMAIL: "teacher@example.test",
    sendHomework: async () => { sent++; },
    console
  };
  vm.runInNewContext(`${source}\nsetupHomeworkCorrection(button, () => "Můj úkol.", {}, "", () => permitted());`, {
    ...context, button, permitted: () => permitted
  });
  await click();
  assert.equal(transactions, 0);
  assert.equal(sent, 0);
  permitted = true;
  await click();
  assert.equal(transactions, 1);
  assert.equal(sent, 1);
});

test("second family lesson reading marks past-tense forms for both speakers", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  const source = html.slice(html.indexOf("    function renderModelStory()"), html.indexOf("    function readStoryText()"));
  for (const male of [true, false]) {
    const container = { classList: { add() {} }, querySelectorAll: () => [] };
    let phrases;
    vm.runInNewContext(`${source}\nrenderModelStory();`, {
      document: { getElementById: id => id === "storyContainer" ? container : {} },
      B1Gender: { isMale: () => male },
      B1Marking: { setup: (id, count, targets) => { phrases = targets; } }
    });
    const words = container.innerHTML.replace(/<[^>]+>/g, " ").toLocaleLowerCase("cs").match(/[A-Za-zÀ-ž0-9]+/g);
    assert.ok(words.length >= 150, `Reading is too short: ${words.length} words`);
    const marked = new Set();
    for (const phrase of phrases) {
      const parts = phrase.split(/\s+/);
      let found = false;
      words.forEach((word, index) => {
        if (parts.every((part, offset) => words[index + offset] === part.replace(/^~/, ""))) {
          found = true;
          parts.forEach((part, offset) => { if (!part.startsWith("~")) marked.add(index + offset); });
        }
      });
      assert.ok(found, phrase);
    }
    const ending = male ? "" : "a";
    assert.deepEqual(words.filter((word, index) => marked.has(index)), [
      "jsem", `navštívil${ending}`, "pomáhala", "jsem", "se", `přidal${ending}`, "přijel",
      "jsme", "našli", "vyprávěla", "se", "narodila", "vyrůstala", "zemřel", "byla",
      "se", "přestěhovala", "vystudovala", "přijela", "přivezl", "poslouchaly", "ptaly", "se",
      "žila", "vyprávěla", "se", "vzali", "jsem", `vycházel${ending}`, "jsme", "se", "domluvili",
      "jsem", "se", `vrátil${ending}`, `rozhodl${ending}`, "jsem", "se"
    ]);
    for (const term of ["sestřenice", "bratranec", "sourozenci", "vdova", "švagr", "synovce", "neteř", "tchýni", "tchánovi"]) {
      assert.ok(words.includes(term), term);
    }
  }
});

test("shared vocabulary badges recognize Czech and legacy English gender labels", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const helper = source.slice(source.indexOf("  const genderLabels ="), source.indexOf("  const NOTES_KEY ="));
  const badge = vm.runInNewContext(`${helper}\nvocabBadge;`, { esc: String });
  for (const [label, color, text] of [
    ["podstatné jméno (m)", "masculine", "mužský rod"],
    ["podstatné jméno (ž)", "feminine", "ženský rod"],
    ["podstatné jméno (s)", "neuter", "střední rod"],
    ["podstatné jméno (stř)", "neuter", "střední rod"],
    ["podstatné jméno (m, živ.)", "masculine", "mužský rod, životný"],
    ["podstatné jméno (ž. množné)", "feminine", "ženský rod, množné číslo"],
    ["podstatné jméno (s, mn. č.)", "neuter", "střední rod, množné číslo"],
    ["Noun (f)", "feminine", "ženský rod"],
    ["Noun (n)", "neuter", "střední rod"],
    ["mužský rod, množné číslo", "masculine", "mužský rod, množné číslo"]
  ]) {
    const markup = badge(label);
    assert.ok(markup.includes(`b1-gender-badge--${color}`), label);
    assert.ok(markup.includes(text), label);
  }
  assert.match(badge("podstatné jméno (m/ž)"), /b1-gender-badge--masculine.*b1-gender-badge--feminine/);
  assert.match(badge("podstatné jméno (ž/m, mn.)"), /ženský rod, množné číslo.*mužský rod, množné číslo/);
  assert.doesNotMatch(badge("sloveso"), /b1-gender-badge--/);
  assert.match(badge("podstatné jméno (m)", "negramatická nápověda"), /b1-gender-badge--masculine/);
  const lessonDirs = fs.readdirSync(path.join(__dirname, ".."), { withFileTypes: true })
    .filter(entry => /^\d+_/.test(entry.name) && entry.isDirectory());
  const labels = new Set();
  for (const dir of lessonDirs) {
    const directory = path.join(__dirname, "..", dir.name);
    for (const file of fs.readdirSync(directory).filter(name => name.endsWith(".html"))) {
      const content = fs.readFileSync(path.join(directory, file), "utf8");
      for (const match of content.matchAll(/(?:podstatné jméno|Noun)\s*\([^)]*\)/g)) labels.add(match[0]);
    }
  }
  for (const label of labels) {
    assert.match(badge(label), /b1-gender-badge--(?:masculine|feminine|neuter)/, label);
  }
  const daily = fs.readFileSync(path.join(__dirname, "..", "3_denni_rezim", "5_pracovni_den_a_vikend.html"), "utf8");
  assert.match(daily, /"všední dny","mužský rod, množné číslo"/);
});

test("lesson has three questions and one reading instruction", () => {
  assert.equal(lesson.quiz.length, 3);
  assert.ok(lesson.quiz.every(item => item.answer >= 0));
  assert.match(lesson.modelInstructions, /^Čti nahlas\./);
  assert.equal(lesson.markHint, "");
});

test("child vocabulary distinguishes neuter singular from feminine plural agreement", () => {
  const child = lesson.vocab.find(item => item[0] === "dítě");
  assert.equal(child[1], "střední rod");
  assert.equal(child[3], "dítě bylo");
  assert.match(child[6], /děti.*ženský rod/);
  assert.match(child[6], /děti si hrály/);
});

test("shared vocabulary renders gender-aware forms and sentence building has no duplicate check", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const helpers = source.slice(source.indexOf("  const vocabCard ="), source.indexOf("  const NOTES_KEY ="));
  const renderer = source.slice(source.indexOf("  const mountStructured ="), source.indexOf("  const mountSentenceBuilding ="));
  const app = { dataset: {}, innerHTML: "" };
  const stopAfterMarkup = new Error("Markup captured");
  const context = {
    document: { getElementById: () => app },
    cfg: { review: true },
    esc: value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char])),
    B1Gender: { t: value => value },
    B1Grammar: { markup: () => "", loadSummaries: () => { throw stopAfterMarkup; } },
    renderHomeworkPrompts: () => "",
    renderPracticePassages: () => "",
    exerciseActions: () => "",
    lesson
  };
  assert.throws(() => vm.runInNewContext(`${helpers}\n${renderer}\nmountStructured(lesson);`, context), error => error === stopAfterMarkup);
  assert.doesNotMatch(app.innerHTML, /checkStructuredExBProgress|Zkontrolovat postup/);
  assert.doesNotMatch(app.innerHTML, /id="resetStructuredExB"/);
  assert.doesNotMatch(source, /get\("resetStructuredExB"\)/);
  assert.doesNotMatch(app.innerHTML, /id="checkStructuredQuiz"/);
  assert.match(app.innerHTML, /id="resetStructuredQuiz"/);
  assert.match(source, /genderText\(form\)/);
  assert.ok(app.innerHTML.includes(lesson.modelInstructions));

  context.cfg.topic = "Stravování";
  context.lesson = { ...lesson, modelInstructions: undefined, markLabel: undefined };
  assert.throws(() => vm.runInNewContext("mountStructured(lesson);", context), error => error === stopAfterMarkup);
  const instruction = "Čti nahlas. Označ tvary ve 4. pádě. Potom odpověz na otázky ke čtení.";
  assert.ok(app.innerHTML.includes(instruction));
  assert.match(app.innerHTML, /instructions&quot;:&quot;Čti nahlas\. Označ tvary ve 4\. pádě/);

  const workHtml = fs.readFileSync(path.join(__dirname, "..", "6_prace", "1_kde_pracuji.html"), "utf8");
  context.lesson = vm.runInNewContext(`(${workHtml.match(/window\.B1_LESSON_DATA\s*=\s*(\{[\s\S]*?\n\});/)[1]})`);
  assert.throws(() => vm.runInNewContext("mountStructured(lesson);", context), error => error === stopAfterMarkup);
  assert.match(app.innerHTML, /Povolání<input type="text" data-menu-field="name"/);
  assert.match(app.innerHTML, /Můj profil povolání/);
  assert.doesNotMatch(app.innerHTML, /data-menu-field="[^"]+:price"/);
});

test("holiday lesson covers Czech public holidays and comparison homework", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "3_denni_rezim", "8_svatky_a_tradice.html"), "utf8");
  const lesson = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  const calendar = html.match(/<h3 class="font-bold text-sky-200">Státní svátky<\/h3>([\s\S]*?)<\/section>\s*<section[\s\S]*?<h3 class="font-bold text-emerald-200">Ostatní svátky<\/h3>([\s\S]*?)<\/section>/);
  assert.ok(calendar);
  assert.equal((calendar[1].match(/<li>/g) || []).length, 7);
  assert.equal((calendar[2].match(/<li>/g) || []).length, 6);
  for (const name of ["Den obnovy samostatného českého státu", "Den vítězství", "Cyrila a Metoděje", "Jana Husa", "Den české státnosti", "Den vzniku samostatného československého státu", "Den boje za svobodu a demokracii"]) assert.ok(calendar[1].includes(name), name);
  for (const name of ["Nový rok", "Velký pátek", "Velikonoční pondělí", "Svátek práce", "Štědrý den", "1. svátek vánoční", "2. svátek vánoční"]) assert.ok(calendar[2].includes(name), name);
  for (const [date, name] of [["1. ledna","Den obnovy"],["8. května","Den vítězství"],["5. července","Cyrila a Metoděje"],["6. července","Jana Husa"],["28. září","Den české státnosti"],["28. října","Den vzniku"],["17. listopadu","Den boje"],["1. ledna","Nový rok"],["1. května","Svátek práce"],["24. prosince","Štědrý den"],["25. prosince","1. svátek vánoční"],["26. prosince","2. svátek vánoční"]]) {
    assert.ok(html.includes(`<strong>${date}</strong>`) && new RegExp(`<strong>${date.replace(".", "\\.")}</strong>[^<]*${name}`).test(html), `${date}: ${name}`);
  }
  assert.match(lesson.homework.prompt, /český svátek.*svátkem ve své zemi/i);
  assert.ok(lesson.homework.outline.some(item => /podobnost a jeden rozdíl/.test(item)));
  assert.ok(lesson.homework.links.some(link => link.url.includes("245")));
  assert.equal(lesson.vocab.length, 21);
  assert.equal(new Set(lesson.vocab.map(item => item[0])).size, lesson.vocab.length);
  assert.equal(lesson.quiz.length, 3);
  assert.deepEqual(Array.from(lesson.quiz, item => item.options[item.answer]), [
    "Vznik Československa.", "Velký pátek a Velikonoční pondělí.", "Rodiny slaví různě a někteří lidé o svátcích pracují."
  ]);
  assert.match(lesson.model, /vznik Československa/);
  assert.match(lesson.model, /Velký pátek a Velikonoční pondělí/);
  assert.match(lesson.model, /každá rodina slaví jinak/);
  assert.match(fs.readFileSync(path.join(__dirname, "..", "B1_List_of_lessons.html"), "utf8"), /3_denni_rezim\/8_svatky_a_tradice\.html/);
});

test("holiday sentence-building instructions lead to the model answers", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "3_denni_rezim", "8_svatky_a_tradice.html"), "utf8");
  const lesson = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  const steps = [
    ["V prosinci slavíme svátek.", "V prosinci slavíme oblíbený svátek.", "V prosinci slavíme oblíbený svátek s rodinou.", "V prosinci obvykle slavíme oblíbený svátek s rodinou.", "V prosinci obvykle slavíme oblíbený svátek s rodinou a společně večeříme."],
    ["V říjnu mluvíme o události.", "V říjnu mluvíme o důležité události.", "V říjnu mluvíme o důležité události z českých dějin.", "V říjnu každý rok mluvíme o důležité události z českých dějin.", "V říjnu každý rok mluvíme o důležité události z českých dějin a čteme o historii."],
    ["Před Vánocemi zdobíme stromeček.", "Před Vánocemi zdobíme vánoční stromeček.", "Před Vánocemi zdobíme vánoční stromeček s dětmi.", "Před Vánocemi společně zdobíme vánoční stromeček s dětmi.", "Před Vánocemi společně zdobíme vánoční stromeček s dětmi a posloucháme hudbu."],
    ["O svátku navštěvuji rodinu.", "O svátku navštěvuji moji rodinu.", "O svátku navštěvuji moji rodinu v Brně.", "O svátku často navštěvuji moji rodinu v Brně.", "O svátku často navštěvuji moji rodinu v Brně a společně odpočíváme."],
    ["V naší zemi máme tradici.", "V naší zemi máme podobnou tradici.", "V naší zemi máme podobnou tradici jako v Česku.", "V naší zemi také máme podobnou tradici jako v Česku.", "V naší zemi také máme podobnou tradici jako v Česku a slavíme s přáteli."]
  ];
  assert.equal(lesson.sharedSentenceBuilding, true);
  lesson.exB.forEach((task, index) => {
    let before = task.start;
    assert.equal(task.changes.length, 5);
    task.changes.forEach((change, step) => {
      const after = steps[index][step];
      const position = change.match(/^(Před|Za) slovo „([^“]+)“ přidej/);
      if (position) {
        const anchor = before.indexOf(position[2]);
        assert.notEqual(anchor, -1, change);
        const insertion = anchor + (position[1] === "Za" ? position[2].length : 0);
        assert.ok(after.startsWith(before.slice(0, insertion)) && after.endsWith(before.slice(insertion)), change);
      } else if (change.startsWith("Na konec věty")) {
        assert.ok(after.startsWith(before.slice(0, -1)) && after.endsWith("."), change);
      } else {
        assert.ok(change.startsWith("Na začátek věty"), change);
        assert.ok(after.toLocaleLowerCase("cs").endsWith(before.toLocaleLowerCase("cs")), change);
      }
      before = after;
    });
    assert.equal(before, task.model);
  });
});

test("restaurant vocabulary has gender labels, unique headwords and an unambiguous payment question", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "5_stravovani", "5_dialog_v_restauraci.html"), "utf8");
  const restaurant = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  const headwords = restaurant.vocab.map(item => item[0]);
  assert.equal(new Set(headwords).size, headwords.length);
  assert.ok(headwords.includes("obsazený"));
  assert.ok(!headwords.includes("obsazenost"));
  for (const item of restaurant.vocab.filter(item => item[5] !== "phrase")) {
    assert.match(item[1], /^(mužský|ženský|střední) rod$/);
  }
  assert.ok(restaurant.marked.includes("houbovou polévku"));
  const payment = restaurant.quiz.find(item => item.question.includes("zaplatit"));
  assert.equal(payment.options[payment.answer], "Kartou.");
  assert.ok(!payment.options.includes("Zvlášť."));
  assert.equal(restaurant.practice.test, true);
  assert.equal(restaurant.practice.passages.length, 4);
  let totalGaps = 0;
  for (const passage of restaurant.practice.passages) {
    const gapCount = (passage.text.match(/___/g) || []).length;
    assert.equal(gapCount, passage.answers.length, passage.title);
    assert.equal(gapCount, passage.wordBank.length, passage.title);
    assert.ok(passage.answers.every(answers => answers.length && answers.every(answer => answer.trim())), passage.title);
    assert.ok(passage.text.split("\n").every(line => /^[AB]: /.test(line)), passage.title);
    totalGaps += gapCount;
  }
  assert.equal(totalGaps, 32);
  assert.equal(restaurant.homework.promptBubblesMarkUsed, true);
  assert.match(restaurant.homework.prompt, /novém řádku.*A:.*B:/);
  assert.match(restaurant.homework.submission, /společně v jednom e-mailu/);
});

test("market and recipe lessons give clear number and sentence-building instructions", () => {
  const folder = path.join(__dirname, "..", "5_stravovani");
  for (const file of ["6_nakup_na_trhu.html", "7_oblibene_jidlo.html"]) {
    const html = fs.readFileSync(path.join(folder, file), "utf8");
    const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
    const numbered = data.exA.filter(item => /-\s*(?:pl\.,\s*)?\d/.test(item[0]));
    assert.equal(numbered.length, file.startsWith("6_") ? 15 : 5);
    for (const [prompt, answer] of numbered) {
      assert.match(prompt, answer.startsWith("250 ") ? /250, číslicemi/ : /\d(?:\/\d)?, slovy/);
    }
    if (file.startsWith("6_")) {
      assert.equal(data.exA.find(item => item[0].includes("250"))[1], "250 gramů mouky");
    }
    assert.equal(data.exB.length, 10);
    for (const task of data.exB) {
      assert.equal(task.changes.length, 5);
      assert.doesNotMatch(task.changes.join(" "), /shoduj|malým písmenem/);
    }
    assert.ok(data.marked.includes("zbytek"));
  }
  const recipe = fs.readFileSync(path.join(folder, "7_oblibene_jidlo.html"), "utf8");
  const data = vm.runInNewContext(`(${recipe.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  assert.ok(data.marked.includes("čistou pokličku"));
  assert.ok(data.marked.includes("směs"));
  assert.ok(data.marked.includes("hrnek"));
  assert.ok(!data.marked.includes("hrnek rýže"));
  assert.match(data.exB[0].changes.join(" "), /na \+ prkénko/);
  assert.equal(data.exB[0].model, "Nakrájím nejdřív na prkénku malou cibuli na malé kostičky, které potom osmahnu.");
});

test("market dialogue test has a complete answer key and linked homework", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "5_stravovani", "6_nakup_na_trhu.html"), "utf8");
  const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  assert.equal(data.practice.test, true);
  assert.equal(data.practice.passages.length, 3);
  assert.match(data.practice.passages[0].text, /Anna:.*Petře/);
  assert.match(data.practice.passages[0].text, /nákupní|připravila/i);
  assert.match(data.practice.passages[1].title, /Na trhu/);
  for (const passage of data.practice.passages) {
    const count = (passage.text.match(/___/g) || []).length;
    assert.equal(count, passage.answers.length);
    assert.equal(count, passage.wordBank.length);
    assert.ok(passage.answers.every(answers => answers.length && answers.every(answer => answer.trim())));
  }
  assert.match(data.homework.submission, /test.*domácí úkol/i);
});

test("market test accepts either produce order without crediting duplicate choices", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "5_stravovani", "6_nakup_na_trhu.html"), "utf8");
  const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  const passage = data.practice.passages[0];
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const evaluate = source.slice(source.indexOf("      const evaluateTest ="), source.indexOf("      const testReport =", source.indexOf("      const evaluateTest =")));
  const context = {
    practice: { passages: [passage] }, passageFields: Array(passage.answers.length),
    B1Gender: { t: String }, esc: String,
    normalize: value => String(value).trim().toLocaleLowerCase("cs-CZ").replace(/[.!?,;:]+$/g, "").replace(/\s+/g, " ")
  };
  vm.runInNewContext(`${evaluate}\nthis.evaluate = evaluateTest;`, context);
  const answers = passage.answers.map(choices => choices[0]);
  assert.equal(context.evaluate([answers]).score, 7);
  const reversed = [...answers];
  [reversed[2], reversed[3]] = [reversed[3], reversed[2]];
  assert.equal(context.evaluate([reversed]).score, 7);
  const duplicate = [...answers];
  duplicate[3] = duplicate[2];
  const result = context.evaluate([duplicate]);
  assert.equal(result.score, 6);
  assert.match(result.mistakes[0].correctSentence, /dvě kila rajčat na salát a dvě mrkve do polévky/);
  const partial = [...reversed];
  partial[2] = "";
  const missing = context.evaluate([partial]);
  assert.equal(missing.score, 6);
  assert.match(missing.mistakes[0].correctSentence, /dvě mrkve na salát a dvě kila rajčat do polévky/);
});

test("recipe generator respects entered steps and preserves custom sentence order", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "5_stravovani", "7_oblibene_jidlo.html"), "utf8");
  const generator = html.slice(html.indexOf("    const sentence = text =>"), html.indexOf('    get("recipeGenerate").addEventListener'));
  const preview = { value: "" }, status = { textContent: "" };
  let recipe = { name: "", ingredients: "", steps: [] };
  const context = { values: () => recipe, preview, status, loadFailed: false, saveFailed: false };
  vm.runInNewContext(`${generator}\nthis.generate = generate;`, context);
  assert.equal(context.generate(), "");
  assert.match(status.textContent, /Vyplň/);
  recipe = { name: "rizoto", ingredients: "rýži a cibuli", steps: [
    { verb: "Nakrájím", detail: "cibuli" },
    { verb: "other", detail: "Připravím si vývar." },
    { verb: "Promíchám", detail: "rýži s vývarem" }
  ] };
  assert.equal(context.generate(), "Moje oblíbené jídlo: rizoto.\n\nPotřebuji rýži a cibuli.\n\nNejdřív nakrájím cibuli. Připravím si vývar. Nakonec promíchám rýži s vývarem.");
  context.saveFailed = true;
  context.generate();
  assert.match(status.textContent, /neukládá/);
  recipe.steps[0].detail = "";
  assert.equal(context.generate(), "");
});

test("recipe transfer never silently replaces existing homework", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "5_stravovani", "7_oblibene_jidlo.html"), "utf8");
  const transfer = html.slice(html.indexOf('    get("recipeTransfer").addEventListener'), html.indexOf("  })();", html.indexOf('    get("recipeTransfer").addEventListener')));
  const homework = { value: "Můj úvod.", events: 0, dispatchEvent() { this.events++; }, focus() {} };
  let handler, allow = false, tab = "";
  const context = {
    get: id => id === "recipeTransfer" ? { addEventListener: (_, fn) => { handler = fn; } } : homework,
    generate: () => "Můj recept.", status: {}, confirm: () => allow,
    Event: function () {}, window: { switchTab: value => { tab = value; } }
  };
  vm.runInNewContext(transfer, context);
  handler();
  assert.equal(homework.value, "Můj úvod.");
  assert.equal(homework.events, 0);
  allow = true;
  handler();
  assert.equal(homework.value, "Můj úvod.\n\nMůj recept.");
  assert.equal(homework.events, 1);
  assert.equal(tab, "tab-homework");
  handler();
  assert.equal(homework.events, 1);
});

test("quiz checks selections automatically and reports only the score", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const checker = source.slice(source.indexOf("    const checkStructuredQuiz ="), source.indexOf("    if (hasQuiz) {", source.indexOf("    const checkStructuredQuiz =")));
  const feedback = {};
  const context = {
    quizChecked: false,
    data: { quiz: [{}, {}, {}] },
    app: { querySelectorAll: selector => [{ checked: true, value: selector.includes("-2") ? "false" : "true" }] },
    B1Quiz: { radios() {} },
    get: () => feedback
  };
  vm.runInNewContext(`${checker}\ncheckStructuredQuiz();`, context);
  assert.equal(feedback.textContent, "Správně: 2 z 3.");
  assert.equal(context.quizChecked, true);
  assert.match(source, /get\("structuredQuiz"\)\.addEventListener\("change", checkStructuredQuiz\)/);
});

test("passage word banks have a concise heading without repeated grammar instructions", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const renderer = source.slice(source.indexOf("  const renderPracticePassages ="), source.indexOf("  const mountPracticePassages ="));
  const html = vm.runInNewContext(`${renderer}\nrenderPracticePassages(passages, true);`, {
    passages: data.practice.passages,
    esc: String,
    B1Gender: { t: String }
  });
  assert.match(html, /<h4[^>]*>Možnosti<\/h4>/);
  assert.doesNotMatch(html, /1\. pádě|infinitivu/);
  assert.equal((html.match(/class="structured-word-bank-option /g) || []).length, 40);
});

test("empty homework submission is red and the warning clears when the student types", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const validator = source.slice(source.indexOf("    const canSubmitHomework ="), source.indexOf("    const homeworkSubmission ="));
  const saver = source.slice(source.indexOf("    const saveHomework ="), source.indexOf("    (homeworkSentences.length ? homeworkSentences : [homework]).forEach"));
  const homeworkStatus = {};
  const homework = { value: "" };
  const context = {
    homeworkStatus, homework,
    data: { practice: {}, homework: {} },
    hasValidPassageTest: () => true,
    homeworkText: () => homework.value,
    updateHomeworkCount() {},
    homeworkLoadFailed: false,
    homeworkSentences: [],
    homeworkKey: "fixture",
    localStorage: { setItem() {} }
  };
  const actions = vm.runInNewContext(`${validator}\n${saver}\n({canSubmitHomework, saveHomework});`, context);
  assert.equal(actions.canSubmitHomework(), false);
  assert.equal(homeworkStatus.textContent, "Nejdřív napiš domácí úkol.");
  assert.equal(homeworkStatus.className, "text-sm text-red-300");
  homework.value = "Moje rodina byla doma.";
  actions.saveHomework();
  assert.equal(homeworkStatus.className, "text-sm text-slate-400");
  assert.equal(actions.canSubmitHomework(), true);
});
test("past-tense gaps accept feminine plural when the subject permits it", () => {
  for (const [answer, alternative] of [["navštívili", "navštívily"], ["našli", "našly"], ["odjeli", "odjely"]]) {
    const exercise = data.exercises.find(item => item[1] === answer);
    assert.ok(exercise, answer);
    assert.ok(exercise[2].includes(alternative), alternative);
  }
});

test("second family lesson accepts gender alternatives for unspecified speakers", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  const source = html.match(/const DRILLS_EX_A = (\[[\s\S]*?\n    \]);/);
  const drills = vm.runInNewContext(`(${source[1]})`);
  for (const [answer, alternative] of [
    ["přestěhovali", "přestěhovaly"],
    ["narodil", "narodila"],
    ["vyrůstala", "vyrůstal"],
    ["vycházel", "vycházela"]
  ]) {
    const drill = drills.find(item => item[1] === answer);
    assert.ok(drill[2].includes(alternative), alternative);
  }
  assert.equal(drills.find(item => item[1] === "rozvedli")[2], undefined);
  assert.ok(drills.find(item => item[1] === "strýc")[2].includes("strejda"));
});

test("family lesson shares the structured exercise controls", () => {
  const core = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const helper = core.slice(core.indexOf("  const exerciseActions ="), core.indexOf("  const genderLabels ="));
  const actions = vm.runInNewContext(`${helper}\nexerciseActions;`, { esc: String });
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  assert.match(core, /\$\{exerciseActions\(\{ check: "checkStructuredExA"/);
  assert.match(html, /B1Lesson\.exerciseActions\(\)/);
  for (const id of ["checkExA", "revealExA", "resetExA", "exAFeedback"]) assert.match(actions(), new RegExp(`id="${id}"`));
  assert.match(actions(), /exercise-actions sticky/);
});

test("travel essay sentence-building instructions lead to their models in five steps", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "4_cestovani", "2_Esej_Moje_posledni_dovolena.html"), "utf8");
  const tasks = vm.runInNewContext(`(${html.match(/const SCENARIOS_EX_B = (\[[\s\S]*?\n    \]);/)[1]})`);
  const steps = [
    ["Jeli jsme z Prahy do města.", "Jeli jsme z Prahy do malého města.", "Jeli jsme vlakem z Prahy do malého města.", "Minulý rok jsme jeli vlakem z Prahy do malého města.", "Minulý rok jsme jeli vlakem z Prahy do malého města, protože jsme chtěli poznat jeho památky."],
    ["Hotel stál blízko historického centra.", "Hotel stál už od roku 1900 blízko historického centra.", "Malý hotel stál už od roku 1900 blízko historického centra.", "Malý hotel stál už od roku 1900 blízko historického centra a měl výhled na řeku.", "Malý hotel stál už od roku 1900 blízko historického centra a měl výhled na řeku z terasy."],
    ["Muzeum stálo nedaleko starého náměstí.", "Místní muzeum stálo nedaleko starého náměstí.", "Místní muzeum stálo už dlouho nedaleko starého náměstí.", "Místní muzeum stálo už dlouho nedaleko starého náměstí a bylo otevřené každý den.", "Místní muzeum stálo už dlouho nedaleko starého náměstí a bylo otevřené od rána každý den."],
    ["Prošli jsme se k řece.", "Prošli jsme se od hotelu k řece.", "Prošli jsme se od malého hotelu k řece.", "Prošli jsme se od malého hotelu k široké řece.", "Prošli jsme se od malého hotelu k široké řece a udělali jsme si několik fotografií."],
    ["Obchod stál blízko hlavního nádraží.", "Malý obchod stál blízko hlavního nádraží.", "Malý obchod stál blízko hlavního nádraží a byl otevřený.", "Malý obchod stál blízko hlavního nádraží a byl otevřený během dovolené.", "Malý obchod stál blízko hlavního nádraží a byl otevřený během celé dovolené."],
    ["Cesta z nádraží trvala dlouho.", "Cesta z nádraží do hotelu trvala dlouho.", "Cesta z nádraží do malého hotelu trvala dlouho.", "Cesta z hlavního nádraží do malého hotelu trvala dlouho.", "Cesta z hlavního nádraží do malého hotelu trvala dlouho kvůli dopravě."],
    ["Restaurace byla poblíž historického náměstí.", "Místní restaurace byla poblíž historického náměstí.", "Místní restaurace byla otevřená poblíž historického náměstí.", "Místní restaurace byla otevřená do večera poblíž historického náměstí.", "Místní restaurace byla otevřená do večera poblíž historického náměstí a nabízela dobré jídlo."],
    ["Výlet vedl do malé vesnice.", "Výlet vedl z města do malé vesnice.", "Výlet vedl z krásného města do malé vesnice.", "Jednodenní výlet vedl z krásného města do malé vesnice.", "Jednodenní výlet vedl z krásného města do malé vesnice bez průvodce."],
    ["Cesta vedla kolem krásného jezera.", "Cesta vedla z vesnice kolem krásného jezera.", "Cesta vedla z vesnice kolem krásného jezera do lesa.", "Cesta vedla z vesnice kolem krásného jezera do hustého lesa.", "Cesta vedla z malé vesnice kolem krásného jezera do hustého lesa."],
    ["Prohlížím si fotografie z dovolené.", "Prohlížím si fotografie z poslední dovolené.", "Prohlížím si společné fotografie z poslední dovolené.", "Prohlížím si často společné fotografie z poslední dovolené.", "Prohlížím si často společné fotografie z poslední dovolené a vzpomínám na cestu."]
  ];
  const male = value => value.replace(/\{\{([^|]*)\|([^}]*)\}\}/g, "$1");
  assert.equal(tasks.length, steps.length);
  tasks.forEach((task, index) => {
    let before = male(task.start);
    assert.equal(task.changes.length, 5);
    task.changes.forEach((raw, step) => {
      const change = male(raw);
      const after = steps[index][step];
      const position = change.match(/^(Před|Za) slovo „([^“]+)“ přidej/);
      if (position) {
        const anchor = before.indexOf(position[2]);
        assert.notEqual(anchor, -1, `${index + 1}.${step + 1}: ${change}`);
        const insertion = anchor + (position[1] === "Za" ? position[2].length : 0);
        const prefix = before.slice(0, insertion).toLocaleLowerCase("cs-CZ");
        const suffix = before.slice(insertion).toLocaleLowerCase("cs-CZ");
        assert.ok(after.toLocaleLowerCase("cs-CZ").startsWith(prefix), change);
        assert.ok(after.toLocaleLowerCase("cs-CZ").endsWith(suffix), change);
        assert.ok(after.length > before.length, change);
      } else if (change.startsWith("Na konec věty")) {
        assert.ok(after.startsWith(before.slice(0, -1)) && after.endsWith("."), change);
      } else if (change.startsWith("Nahraď")) {
        assert.equal(before, "Šli jsme k řece.");
        assert.equal(after, "Prošli jsme se k řece.");
      }
      const literal = change.match(/přidej „([^“]+)“/);
      if (literal && !literal[1].includes("+")) {
        assert.ok(after.toLocaleLowerCase("cs-CZ").includes(literal[1].toLocaleLowerCase("cs-CZ")), change);
      }
      before = after;
    });
    assert.equal(before, male(task.model));
  });
});

test("travel essay accepts plural gender variants but rejects incorrect genitives", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "4_cestovani", "2_Esej_Moje_posledni_dovolena.html"), "utf8");
  const tasks = vm.runInNewContext(`(${html.match(/const SCENARIOS_EX_B = (\[[\s\S]*?\n    \]);/)[1]})`);
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const renderer = source.slice(source.indexOf("  const mountSentenceBuilding ="), source.indexOf("  const mountFamily ="));
  const handlers = {}, feedback = { textContent: "", classList: { toggle() {}, remove() {} } }, input = { value: "" };
  const card = { dataset: { sentenceIndex: "0" }, querySelector: selector => selector === ".sentence-input" ? input : feedback };
  const root = { innerHTML: "", contains: () => true, addEventListener: (type, handler) => { handlers[type] = handler; } };
  let gender = 0;
  vm.runInNewContext(`${renderer}\nmountSentenceBuilding(tasks);`, {
    document: { getElementById: () => root }, esc: String, tasks,
    B1Gender: { t: value => value.replace(/\{\{([^|]*)\|([^}]*)\}\}/g, (_, male, female) => gender ? female : male), onChange() {} }
  });
  const check = answer => {
    input.value = answer;
    handlers.click({ target: { closest: selector => selector === "[data-sentence-index]" ? card : selector === ".sentence-check" ? {} : null } });
    return feedback.textContent === "Tvoje věta odpovídá modelu.";
  };
  for (gender of [0, 1]) {
    assert.ok(check("Minulý rok jsme jeli vlakem z Prahy do malého města, protože jsme chtěli poznat jeho památky."));
    assert.ok(check("Minulý rok jsme jely vlakem z Prahy do malého města, protože jsme chtěly poznat jeho památky."));
    assert.ok(check("Minulý rok jsme jely vlakem z Prahy do malého města, protože jsme chtěli poznat jeho památky."));
    assert.equal(check("Minulý rok jsme jely vlakem z Prahy do malý město, protože jsme chtěly poznat jeho památky."), false);
  }
});

test("remaining travel lessons have ordered sentence-building instructions", () => {
  const folder = path.join(__dirname, "..", "4_cestovani");
  const cases = {
    1: [2, ["Balím si do kufru oblečení.", "Balím si do malého kufru oblečení.", "Balím si do malého kufru teplé oblečení.", "Balím si do malého kufru teplé oblečení na týdenní dovolenou.", "Balím si do malého kufru teplé oblečení na týdenní dovolenou, protože má být chladno."]],
    3: [0, ["Potřebuji zpáteční jízdenku.", "Potřebuji zpáteční jízdenku z Prahy.", "Potřebuji zpáteční jízdenku z Prahy do Brna.", "Potřebuji zpáteční jízdenku z Prahy do Brna na zítřejší ráno.", "Potřebuji zpáteční jízdenku z Prahy do Brna na zítřejší ráno bez přestupu."]],
    4: [4, ["Během pobytu jsme si v půjčovně kol půjčili kolo.", "Během pobytu jsme si v půjčovně kol půjčili kolo na jeden den.", "Během pobytu jsme si v půjčovně kol půjčili kolo na jeden den a jeli.", "Během pobytu jsme si v půjčovně kol půjčili kolo na jeden den a jeli podél řeky.", "Během pobytu jsme si v půjčovně kol půjčili kolo na jeden den a jeli podél široké řeky."]],
    5: [8, ["Potřebujeme zjistit cenu dopravního spojení.", "Potřebujeme zjistit cenu přímého dopravního spojení.", "Potřebujeme zjistit cenu přímého dopravního spojení z Brna.", "Potřebujeme zjistit cenu přímého dopravního spojení z Brna do Prahy.", "Před cestou potřebujeme zjistit cenu přímého dopravního spojení z Brna do Prahy."]],
    6: [5, ["Po týdnu jsme se vrátili ze Slovenska do Prahy.", "Po týdnu jsme se vrátili ze Slovenska do Prahy vlakem.", "Po týdnu jsme se vrátili ze Slovenska do Prahy vlakem, protože jsme nechtěli řídit.", "Po jednom týdnu jsme se vrátili ze Slovenska do Prahy vlakem, protože jsme nechtěli řídit.", "Po jednom týdnu jsme se vrátili ze severního Slovenska do Prahy vlakem, protože jsme nechtěli řídit."]],
    7: [4, ["Pojedeme vlakem z Prahy.", "Pojedeme vlakem z Prahy do Brna.", "V pátek ráno pojedeme vlakem z Prahy do Brna.", "V pátek ráno pojedeme vlakem z Prahy do Brna bez přestupu.", "V pátek ráno pojedeme vlakem z Prahy do Brna bez přestupu, abychom se vyhnuli dopravní zácpě."]],
    8: [1, ["Na konci září jsme letěli z Prahy do Španělska.", "Na konci září jsme letěli brzy ráno z Prahy do Španělska.", "Na konci září jsme letěli brzy ráno z Prahy do Španělska bez přestupu.", "Na konci září jsme letěli brzy ráno z Prahy do Španělska bez přestupu, protože jsme chtěli ušetřit.", "Na konci září jsme letěli brzy ráno z Prahy do Španělska bez přestupu, protože jsme chtěli ušetřit čas."]]
  };
  const male = value => value.replace(/\{\{([^|]*)\|([^}]*)\}\}/g, "$1");
  for (const [number, [index, steps]] of Object.entries(cases)) {
    const file = fs.readdirSync(folder).find(name => name.startsWith(`${number}_`) && name.endsWith(".html"));
    const html = fs.readFileSync(path.join(folder, file), "utf8");
    const source = html.match(/const (?:SCENARIOS_EX_B|UPGRADES) = (\[[\s\S]*?\n    \]);/);
    const tasks = vm.runInNewContext(`(${source[1]})`);
    assert.equal(tasks.length, 10, file);
    tasks.forEach((task, taskIndex) => {
      assert.equal(task.changes.length, 5, `${file}, task ${taskIndex + 1}`);
      for (const change of task.changes) {
        assert.match(change, /^(Před|Za|Nahraď|Na začátek věty|Na konec věty)/, `${file}: ${change}`);
      }
    });
    const task = tasks[index];
    let before = male(task.start);
    task.changes.forEach((change, step) => {
      const after = steps[step];
      const position = change.match(/^(Před|Za) (?:slovo|výraz) „([^“]+)“ přidej/);
      if (position) {
        const escaped = position[2].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const anchor = before.search(new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u"));
        assert.notEqual(anchor, -1, `${file}: ${change}`);
        const insertion = anchor + (position[1] === "Za" ? position[2].length : 0);
        assert.ok(after.toLocaleLowerCase("cs-CZ").startsWith(before.slice(0, insertion).toLocaleLowerCase("cs-CZ")), change);
        assert.ok(after.toLocaleLowerCase("cs-CZ").endsWith(before.slice(insertion).toLocaleLowerCase("cs-CZ")), change);
      } else if (change.startsWith("Na začátek věty")) {
        assert.ok(after.toLocaleLowerCase("cs-CZ").endsWith(before.toLocaleLowerCase("cs-CZ")), change);
      } else {
        assert.match(change, /^Na konec věty/);
        assert.ok(after.startsWith(before.slice(0, -1)) && after.endsWith(before.slice(-1)), change);
      }
      before = after;
    });
    assert.equal(before, male(task.model), file);
  }
});

test("all rewritten travel sentence models accept both permitted genders", () => {
  const folder = path.join(__dirname, "..", "4_cestovani");
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const renderer = source.slice(source.indexOf("  const mountSentenceBuilding ="), source.indexOf("  const mountFamily ="));
  for (const file of fs.readdirSync(folder).filter(name => /^[1345678]_.*\.html$/.test(name))) {
    const html = fs.readFileSync(path.join(folder, file), "utf8");
    const tasks = vm.runInNewContext(`(${html.match(/const (?:SCENARIOS_EX_B|UPGRADES) = (\[[\s\S]*?\n    \]);/)[1]})`);
    const handlers = {}, feedback = { textContent: "", classList: { toggle() {}, remove() {} } }, input = { value: "" };
    const card = { dataset: { sentenceIndex: "0" }, querySelector: selector => selector === ".sentence-input" ? input : feedback };
    const root = { innerHTML: "", contains: () => true, addEventListener: (type, handler) => { handlers[type] = handler; } };
    let gender = 0;
    const resolve = value => value.replace(/\{\{([^|]*)\|([^}]*)\}\}/g, (_, male, female) => gender ? female : male);
    vm.runInNewContext(`${renderer}\nmountSentenceBuilding(tasks);`, {
      document: { getElementById: () => root }, esc: String, tasks,
      B1Gender: { t: resolve, onChange() {} }
    });
    tasks.forEach((task, index) => {
      card.dataset.sentenceIndex = String(index);
      for (gender of [0, 1]) {
        for (const answer of [resolve(task.model), ...(task.alternatives || [])]) {
          input.value = answer;
          handlers.click({ target: { closest: selector => selector === "[data-sentence-index]" ? card : selector === ".sentence-check" ? {} : null } });
          assert.equal(feedback.textContent, "Tvoje věta odpovídá modelu.", `${file}, task ${index + 1}: ${answer}`);
        }
      }
    });
  }
});

test("travel essay story length and shared actions match the lesson design", () => {
  const folder = path.join(__dirname, "..", "4_cestovani");
  const html = fs.readFileSync(path.join(folder, "2_Esej_Moje_posledni_dovolena.html"), "utf8");
  const reading = html.match(/<template id="readingSource">([\s\S]*?)<\/template>/)[1]
    .replace(/<[^>]+>/g, " ").replace(/\{\{([^|]*)\|([^}]*)\}\}/g, "$1").trim();
  const count = reading.split(/\s+/).length;
  assert.ok(count >= 135 && count <= 165, `Model text has ${count} words`);
  assert.match(html, /B1Lesson\.modelTextLayout\(/);
  assert.match(html, /B1Lesson\.vocabCard\(/);
  assert.match(html, /B1Lesson\.exerciseIntro\(/);
  assert.match(html, /onclick="switchTab\('tab-homework'\)"[^>]*>Pokračovat na domácí úkol/);
  for (const file of fs.readdirSync(folder).filter(file => /\.html$/.test(file))) {
    const lesson = fs.readFileSync(path.join(folder, file), "utf8");
    assert.match(lesson, /B1Lesson\.exerciseActions\(\)/, file);
    assert.doesNotMatch(lesson, /id="(?:checkExA|revealExA|resetExA|exAFeedback)"/, file);
  }
});

test("structured and travel lessons use the same vocabulary and reading layouts", () => {
  const core = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const helpers = core.slice(core.indexOf("  const vocabCard ="), core.indexOf("  const NOTES_KEY ="));
  const { vocabCard, modelTextLayout, exerciseIntro } = vm.runInNewContext(`${helpers}\n({ vocabCard, modelTextLayout, exerciseIntro });`, {
    esc: String, vocabBadge: label => `<span>${label}</span>`, B1Gender: { t: value => value }
  });
  const card = vocabCard({ word: "pobyt", badge: "mužský rod", translation: "stay", formLabel: "2. pád", form: "během pobytu", example: "Během pobytu jsme cestovali." });
  assert.match(card, /<b>2\. pád:<\/b>.*během pobytu/);
  assert.match(card, /<b>Příklad:<\/b>.*Během pobytu/);
  assert.ok(card.indexOf("2. pád:") < card.indexOf("Příklad:"));
  const model = modelTextLayout({ title: "Modelový text", instructions: "Čti.", textId: "text", countId: "count", speakId: "speak" });
  assert.ok(model.indexOf('id="speak"') < model.indexOf('id="text"'));
  assert.ok(model.indexOf('id="text"') < model.indexOf('id="count"'));
  assert.match(exerciseIntro({ count: 25, instructions: "Doplň.", progressId: "progress" }), /bg-slate-900\/80/);
  assert.match(core, /items\.map\(item => vocabCard\(/);
  assert.match(core, /\$\{modelTextLayout\(\{ title: data\.modelTitle/);
  assert.match(core, /\$\{exerciseIntro\(\{ count: data\.exA\.length/);
});

test("travel vocabulary uses shared cards while preserving filtering, speech and review keys", () => {
  const folder = path.join(__dirname, "..", "4_cestovani");
  const core = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const helpers = core.slice(core.indexOf("  const vocabCard ="), core.indexOf("  const modelTextClass ="));
  for (const file of fs.readdirSync(folder).filter(file => /^[1345678]_.*\.html$/.test(file))) {
    const html = fs.readFileSync(path.join(folder, file), "utf8");
    const source = html.match(/const VOCAB(?:_DATA)? = (\[[\s\S]*?\n[ \t]*\]);/);
    const vocab = vm.runInNewContext(`(${source[1]})`);
    const categoryField = file.startsWith("1_") ? "type" : "category";
    const grid = { dataset: {}, innerHTML: "", listeners: [], addEventListener(type, handler) { this.listeners.push(handler); }, contains: () => true };
    const search = { value: "" }, category = { value: "all" }, spoken = [];
    const context = {
      document: { getElementById: id => ({ vocabGrid: grid, vocabSearch: search, vocabCategory: category })[id] },
      esc: String, vocabBadge: label => `<span>${label}</span>`, B1Gender: { t: value => value },
      speakText: word => spoken.push(word), encodeURIComponent
    };
    const render = vm.runInNewContext(`${helpers}\nrenderTravelVocab;`, context);
    render(vocab, categoryField);
    assert.equal((grid.innerHTML.match(/<article /g) || []).length, 21, file);
    assert.match(grid.innerHTML, /<b>Příklad:<\/b>/, file);
    assert.match(grid.innerHTML, /data-review-key="vocab-/, file);
    category.value = vocab[0][categoryField];
    render(vocab, categoryField);
    assert.equal((grid.innerHTML.match(/<article /g) || []).length, vocab.filter(item => item[categoryField] === category.value).length, file);
    category.value = "all";
    search.value = "výraz-který-neexistuje";
    render(vocab, categoryField);
    assert.match(grid.innerHTML, /Žádná slovíčka/, file);
    assert.equal(grid.listeners.length, 1, file);
    grid.listeners[0]({ target: { closest: () => ({ dataset: { word: vocab[0].cz } }) } });
    assert.equal(spoken[0], vocab[0].cz, file);
    if (vocab[0].pattern) {
      search.value = vocab[0].pattern;
      render(vocab, categoryField);
      assert.ok(grid.innerHTML.includes(vocab[0].pattern), file);
    }
    assert.match(html, /B1Lesson\.exerciseIntro\(/, file);
    assert.match(html, /B1Lesson\.formatModelText\(/, file);
  }
});

test("travel letter planner transfers its draft without silently overwriting homework", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "4_cestovani", "8_Dopis_spolecna_dovolena.html"), "utf8");
  const source = html.slice(html.indexOf("    function transferPlannerDraft()"), html.indexOf("    function saveHomework()"));
  const draft = { value: "Ahoj, vzpomínám na dovolenou." };
  const submission = { value: "Můj původní dopis.", events: 0, dispatchEvent() { this.events++; } };
  let approved = false, tab = "";
  const context = {
    document: { getElementById: id => id === "letterDraft" ? draft : submission },
    confirm: () => approved, Event: function () {}, switchTab: value => { tab = value; }
  };
  vm.runInNewContext(source, context);
  context.transferPlannerDraft();
  assert.equal(submission.value, "Můj původní dopis.");
  assert.equal(tab, "");
  approved = true;
  context.transferPlannerDraft();
  assert.equal(submission.value, draft.value);
  assert.equal(submission.events, 1);
  assert.equal(tab, "tab-homework");
  draft.value = "";
  submission.value = "Zachovaný dopis.";
  context.transferPlannerDraft();
  assert.equal(submission.value, "Zachovaný dopis.");
});

test("travel sentence checker accepts feminine plural without accepting incorrect agreement", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "4_cestovani", "8_Dopis_spolecna_dovolena.html"), "utf8");
  const tasks = vm.runInNewContext(`(${html.match(/const UPGRADES = (\[[\s\S]*?\n    \]);/)[1]})`);
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const renderer = source.slice(source.indexOf("  const mountSentenceBuilding ="), source.indexOf("  const mountFamily ="));
  const handlers = {}, feedback = { textContent: "", classList: { toggle() {}, remove() {} } }, input = { value: "" };
  const card = { dataset: { sentenceIndex: "1" }, querySelector: selector => selector === ".sentence-input" ? input : feedback };
  const root = { innerHTML: "", contains: () => true, addEventListener: (type, handler) => { handlers[type] = handler; } };
  vm.runInNewContext(`${renderer}\nmountSentenceBuilding(tasks);`, {
    document: { getElementById: () => root }, esc: String, tasks,
    B1Gender: { t: value => value.replace(/\{\{([^|]*)\|([^}]*)\}\}/g, "$1"), onChange() {} }
  });
  const check = answer => {
    input.value = answer;
    handlers.click({ target: { closest: selector => selector === "[data-sentence-index]" ? card : selector === ".sentence-check" ? {} : null } });
    return feedback.textContent === "Tvoje věta odpovídá modelu.";
  };
  assert.ok(check("Na konci září jsme letěly brzy ráno z Prahy do Španělska bez přestupu, protože jsme chtěly ušetřit čas."));
  assert.equal(check("Na konci září jsme letěly brzy ráno z Prahy do Španělska bez přestupu, protože jsme chtěli ušetřit čas."), false);
});

test("travel reading audio uses the displayed text rather than a separate transcript", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "4_cestovani", "3_Role_play_Cesta_do_zahranici.html"), "utf8");
  const source = html.slice(html.indexOf("    function readStoryText()"), html.indexOf("    /* VOCABULARY FILTERING */"));
  let spoken;
  vm.runInNewContext(`${source}\nreadStoryText();`, {
    document: { getElementById: () => ({ textContent: "Koupila jsem půl litru vody." }) },
    B1Lesson: { speakText: text => { spoken = text; } }
  });
  assert.equal(spoken, "Koupila jsem půl litru vody.");
});

test("shopping lessons avoid duplicate model instructions and use coherent corrected prompts", () => {
  const folder = path.join(__dirname, "..", "2_nakupovani");
  const lessons = fs.readdirSync(folder).filter(file => /\.html$/.test(file)).map(file => {
    const html = fs.readFileSync(path.join(folder, file), "utf8");
    const match = html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/);
    return vm.runInNewContext(`(${match[1]})`);
  });
  assert.equal(lessons.length, 7);
  for (const data of lessons) {
    assert.equal(data.markHint, "");
    assert.equal(data.quizInstructions, "Odpověz na každou otázku.");
  }
  const models = lessons.flatMap(data => data.exB.map(task => task.model));
  assert.ok(models.includes("Dnes si konečně kupuji novou knihu ve slevě, kterou dlouho hledám."));
  assert.ok(models.includes("Na jaře si obvykle raději kupuji koženou kabelku na každý den."));
  assert.ok(models.includes("Jana z Liberce často kupuje online levné knihy, které jsou hezké a dodají se rychle."));
  assert.doesNotMatch(models.join("\n"), /\b(?:Včera|Minulý týden)\b[^\n.]*(?:kupuji|vracím|objednávám|radí|balí)\b/);
});

test("shopping questionnaire has ten grouped questions and a homework preview", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "2_nakupovani", "4_dotaznik.html"), "utf8");
  const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  const menu = data.practice.menu;
  const questions = menu.sections.filter(section => section.multiline);
  assert.equal(questions.length, 10);
  assert.deepEqual(Array.from(new Set(questions.map(section => section.group))), ["Informace o produktu", "Popis produktu", "Celkové hodnocení"]);
  assert.equal(menu.sections[0].type, "date");
  assert.match(menu.nameLabel, /Jméno/);
  assert.equal(data.homework.menuOnly, true);
  assert.equal(data.practice.sampleTexts, undefined);
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const renderer = source.slice(source.indexOf("  const mountStructured ="), source.indexOf("  const mountSentenceBuilding ="));
  const app = { dataset: {}, innerHTML: "" };
  const stop = new Error("Markup captured");
  const context = {
    document: { getElementById: () => app }, cfg: {},
    esc: String, B1Gender: { t: String },
    B1Grammar: { markup: () => "", loadSummaries: () => { throw stop; } },
    renderHomeworkPrompts: () => "", renderPracticePassages: () => "", exerciseActions: () => "",
    data
  };
  assert.throws(() => vm.runInNewContext(`${renderer}\nmountStructured(data);`, context), error => error === stop);
  for (const question of questions) assert.ok(app.innerHTML.includes(question.label));
  assert.equal((app.innerHTML.match(/<textarea rows="2" data-menu-field=/g) || []).length, 10);
  assert.match(app.innerHTML, /id="structuredMenuPreview"/);
  assert.match(app.innerHTML, /id="structuredMenuHomework"/);
});

test("shopping questionnaire restores previous answers and carries them into the report", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "2_nakupovani", "4_dotaznik.html"), "utf8");
  const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  const menu = data.practice.menu;
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const controller = source.slice(source.indexOf("  const mountMenuBuilder ="), source.indexOf("  const mountStructured ="));
  const fields = ["name", ...menu.sections.map(section => `${section.id}:dish`)].map(name => ({ dataset: { menuField: name }, value: "" }));
  const answers = ["Koupil jsem batoh.", ...Array(9).fill("")];
  const saved = new Map([[menu.legacyAnswersKey, JSON.stringify(answers)]]);
  const status = {}, preview = {}, listeners = {}, nextListeners = {};
  const root = { querySelectorAll: () => fields, addEventListener: (event, fn) => { listeners[event] = fn; } };
  const next = { addEventListener: (event, fn) => { nextListeners[event] = fn; } };
  const app = { querySelector: selector => ({ "#structuredMenuBuilder": root, "#structuredMenuStatus": status, "#structuredMenuPreview": preview, "#structuredMenuHomework": next })[selector] };
  const context = {
    menu, app, cfg: { homeworkKey: "questionnaire" }, NOTES_KEY: "notes", esc: String,
    localStorage: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) },
    window: { switchTab: tab => { context.tab = tab; } }
  };
  const report = vm.runInNewContext(`${controller}\nmountMenuBuilder(menu, app);`, context);
  assert.equal(fields.find(field => field.dataset.menuField === "product:dish").value, answers[0]);
  assert.match(report(), /Jaký produkt jsi koupil\/a\?\nKoupil jsem batoh\./);
  assert.match(preview.innerHTML, /Koupil jsem batoh\./);
  fields.find(field => field.dataset.menuField === "place:dish").value = "Na internetu.";
  listeners.input();
  nextListeners.click();
  assert.equal(context.tab, "tab-homework");
  assert.match(report(), /Kde jsi produkt koupil\/a\?\nNa internetu\./);
  assert.equal(saved.get(menu.legacyAnswersKey), JSON.stringify(answers));
  fields.forEach(field => { field.value = ""; });
  const restored = vm.runInNewContext("mountMenuBuilder(menu, app);", context);
  assert.match(restored(), /Na internetu\./);
  fields.forEach(field => { field.value = ""; });
  fields[0].value = "Jméno";
  assert.equal(restored(), "");
  const validator = source.slice(source.indexOf("    const canSubmitHomework ="), source.indexOf("    const homeworkSubmission ="));
  context.data = data;
  context.getMenuReport = restored;
  context.homeworkStatus = {};
  context.hasValidPassageTest = () => true;
  const canSubmit = vm.runInNewContext(`${validator}\ncanSubmitHomework;`, context);
  assert.equal(canSubmit(), false);
  assert.match(context.homeworkStatus.textContent, /Nejdřív odpověz/);
  const submitStart = source.indexOf("    const homeworkSubmission =");
  const submit = source.slice(submitStart, source.indexOf("    setupHomeworkCorrection(get(\"mailStructuredHomework\")", submitStart));
  context.getPassageTestReport = () => "";
  fields.find(field => field.dataset.menuField === "product:dish").value = "Koupil jsem batoh.";
  assert.equal(canSubmit(), true);
  const submission = vm.runInNewContext(`${submit}\nhomeworkSubmission();`, context);
  assert.match(submission, /Jaký produkt jsi koupil\/a\?\nKoupil jsem batoh\./);
  assert.doesNotMatch(submission, /DOMÁCÍ ÚKOL\n/);
});

test("product review activity renders two samples and a single review homework field", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "2_nakupovani", "5_recenze_produktu.html"), "utf8");
  const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const renderer = source.slice(source.indexOf("  const mountStructured ="), source.indexOf("  const mountSentenceBuilding ="));
  const app = { dataset: {}, innerHTML: "" };
  const stop = new Error("Markup captured");
  const context = {
    document: { getElementById: () => app }, cfg: {},
    esc: String, B1Gender: { t: String },
    B1Grammar: { markup: () => "", loadSummaries: () => { throw stop; } },
    renderHomeworkPrompts: () => "", renderPracticePassages: () => "", exerciseActions: () => "",
    data
  };
  assert.throws(() => vm.runInNewContext(`${renderer}\nmountStructured(data);`, context), error => error === stop);
  assert.equal(data.practice.sampleTexts.length, 2);
  for (const sample of data.practice.sampleTexts) {
    assert.ok(app.innerHTML.includes(sample.title));
    assert.ok(app.innerHTML.includes(sample.category));
    assert.ok(app.innerHTML.includes(sample.icon));
    const wordCount = sample.paragraphs.join(" ").trim().split(/\s+/).length;
    assert.ok(wordCount >= 80 && wordCount <= 100, `${sample.title}: ${wordCount} slov`);
    for (const paragraph of sample.paragraphs) assert.ok(app.innerHTML.includes(paragraph));
  }
  assert.match(app.innerHTML, /★★★★★<\/span> <span>5 z 5 hvězdiček/);
  assert.match(app.innerHTML, /★★★☆☆<\/span> <span>3 z 5 hvězdiček/);
  assert.match(app.innerHTML, /id="structuredPracticeHomework"/);
  assert.match(app.innerHTML, /id="structuredHomeworkText"/);
  assert.doesNotMatch(app.innerHTML, /structured-homework-sentence/);
  assert.equal(data.homework.wordCount, "80–100");
  assert.equal(data.homework.includeWordCount, true);
});

test("product review preparation transfers without overwriting existing homework", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "2_nakupovani", "5_recenze_produktu.html"), "utf8");
  const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  assert.equal(data.practice.transferToHomework, true);
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const handler = source.slice(source.indexOf("    const practiceHomeworkButton ="), source.indexOf("    if (essaySections) {", source.indexOf("    const practiceHomeworkButton =")));
  const practice = { value: "Moje poznámky." };
  const homework = { value: "", events: 0, dispatchEvent(event) { assert.equal(event.type, "input"); this.events++; } };
  const button = { addEventListener(type, listener) { this.click = listener; } };
  let accepted = false, tab;
  const context = {
    data, get: id => ({ structuredPracticeHomework: button, structuredPracticeText: practice, structuredHomeworkText: homework })[id],
    Event: function (type) { this.type = type; },
    window: { confirm: () => accepted, switchTab: value => { tab = value; } }
  };
  vm.runInNewContext(handler, context);
  button.click();
  assert.equal(homework.value, "Moje poznámky.");
  assert.equal(homework.events, 1);
  assert.equal(tab, "tab-homework");
  button.click();
  assert.equal(homework.events, 1);
  homework.value = "Můj původní text.";
  tab = undefined;
  button.click();
  assert.equal(homework.value, "Můj původní text.");
  assert.equal(tab, undefined);
  accepted = true;
  button.click();
  assert.equal(homework.value, "Můj původní text.\n\nMoje poznámky.");
  assert.equal(homework.events, 2);
  button.click();
  assert.equal(homework.events, 2);
  practice.value = " ";
  button.click();
  assert.equal(homework.events, 2);
  assert.equal(tab, "tab-homework");
});

test("review word count is included in copied and submitted text", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const helper = source.slice(source.indexOf("    const homeworkWithWordCount ="), source.indexOf("    const copyHomework ="));
  const context = { data: { homework: { includeWordCount: true, wordCount: "80–100" } }, homeworkText: () => "První věta.\nDruhá věta." };
  assert.equal(vm.runInNewContext(`${helper}\nhomeworkWithWordCount();`, context), "Počet slov: 4 / 80–100 slov\n\nPrvní věta.\nDruhá věta.");
  context.homeworkText = () => "  ";
  assert.equal(vm.runInNewContext(`${helper}\nhomeworkWithWordCount();`, context), "  ");
  assert.match(source, /copyText\(data\.homework\.menuOnly \? getMenuReport\(\) : homeworkWithWordCount\(\)\)/);
  assert.match(source, /const text = homeworkWithWordCount\(\);/);
});

test("questionnaire retains access to previously saved answers", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "2_nakupovani", "4_dotaznik.html"), "utf8");
  const script = html.match(/<script>\s*(\(\(\) => \{[\s\S]*?Původní domácí úkol se nepodařilo načíst\.[\s\S]*?\}\)\(\);)\s*<\/script>/)[1];
  const saved = JSON.stringify(["Starý batoh.", ...Array(9).fill("")]);
  const storage = new Map([["b1:shopping:4:homework:sentences", saved]]);
  const preview = { before: element => { preview.details = element; } };
  const status = {};
  const document = {
    getElementById: id => id === "structuredMenuPreview" ? preview : status,
    createElement: tag => ({ tag, append(...children) { this.children = children; }, setAttribute() {} })
  };
  vm.runInNewContext(script, { document, localStorage: { getItem: key => storage.get(key) ?? null }, console });
  assert.equal(preview.details.children[1].value, "Jaký produkt jsi koupil/a?\nStarý batoh.");
  assert.equal(storage.get("b1:shopping:4:homework:sentences"), saved);
});

test("product review retains access to a draft saved in lesson four", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "2_nakupovani", "5_recenze_produktu.html"), "utf8");
  const script = html.match(/<script>\s*(\(\(\) => \{[\s\S]*?Původní recenzi se nepodařilo načíst\.[\s\S]*?\}\)\(\);)\s*<\/script>/)[1];
  const field = { value: "Současná recenze.", before: element => { field.details = element; } };
  const document = {
    getElementById: id => id === "structuredHomeworkText" ? field : {},
    createElement: tag => ({ tag, append(...children) { this.children = children; }, setAttribute() {} })
  };
  vm.runInNewContext(script, {
    document, localStorage: { getItem: key => key === "b1:shopping:4:review" ? "Dřívější recenze." : null }, console
  });
  assert.equal(field.value, "Současná recenze.");
  assert.equal(field.details.children[1].value, "Dřívější recenze.");
});

test("shopping vocabulary examples pair a question with an answer", () => {
  const folder = path.join(__dirname, "..", "2_nakupovani");
  const files = fs.readdirSync(folder).filter(file => /\.html$/.test(file));
  assert.equal(files.length, 7);
  for (const file of files) {
    const html = fs.readFileSync(path.join(folder, file), "utf8");
    const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
    for (const [word, , , , example] of data.vocab) {
      assert.match(example, /^[^?]+\?\s+\S.+[.!]$/, `${file}: ${word}`);
    }
  }
});

test("remaining shopping lessons use gendered vocabulary and shared question and sentence exercises", () => {
  const folder = path.join(__dirname, "..", "2_nakupovani");
  const files = fs.readdirSync(folder).filter(file => /^[134567]_.*\.html$/.test(file));
  assert.equal(files.length, 6);
  const lessons = new Map(files.map(file => {
    const html = fs.readFileSync(path.join(folder, file), "utf8");
    const match = html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/);
    return [file[0], vm.runInNewContext(`(${match[1]})`)];
  }));
  for (const data of lessons.values()) {
    assert.equal(data.vocab.length, 21);
    assert.ok(data.vocab.every(item => /^(mužský rod|ženský rod|střední rod|sloveso|přídavné jméno|příslovce|spojka|předložková vazba)/.test(item[1])));
    assert.equal(data.exA.length, 25);
    assert.ok(data.exA.every(([prompt, answer]) => /^Otázka: ___ .+\?\nOdpověď: .+/.test(prompt) && answer && !/\([^)]*\)$/.test(prompt)));
    assert.equal(data.sharedSentenceBuilding, true);
    assert.ok(data.exB.every(task => task.changes.length === 5 && task.changes.every(change => !/shoduj|malým písmenem|před tečku/i.test(change))));
  }
  assert.equal(lessons.get("1").exA[21][0], "Otázka: ___ se promítá nový film?\nOdpověď: V kině.");
  assert.ok(lessons.get("3").exA[5][2].includes("Čím"));
  assert.ok(lessons.get("4").exA[2][2].includes("Na co"));
  assert.equal(lessons.get("6").exA[7][0], "Otázka: ___ zákazník požádal?\nOdpověď: O výměnu.");
  assert.equal(lessons.get("5").vocab.find(item => item[0] === "sluchátka")[1], "střední rod");
});

test("obchody a služby lesson includes the shopping dialogue test and dialogue homework", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "2_nakupovani", "2_obchody_a_sluzby.html"), "utf8");
  const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);

  assert.ok(data.model.split(/\s+/).length >= 90 && data.model.split(/\s+/).length <= 110);
  assert.ok(data.vocab.every(item => /^(mužský rod|ženský rod|střední rod)/.test(item[1]) || /^sloveso/.test(item[1])));
  assert.ok(data.vocab.every(item => item[0] && item[2] && item[3] && item[4]));
  assert.ok(data.exA.every(item => item[0].includes("Otázka:") && item[0].includes("Odpověď:")));
  assert.ok(data.exA.some(item => item[0].includes("___ šla Jana nakupovat?") && item[1] === "Kdy"));
  assert.equal(data.sharedSentenceBuilding, true);
  assert.equal(data.exB.length, 10);
  for (const task of data.exB) {
    assert.equal(task.changes.length, 5);
    assert.ok(task.changes.every(change => !/shoduj|malým písmenem|shoduj se|malými písmeny/i.test(change)));
  }
  assert.equal(data.practice.test, true);
  assert.equal(data.practice.testVersion, 3);
  assert.equal(data.practice.passages.length, 12);
  assert.equal(data.practice.passages[0].title, "Grilování: dialog");
  for (const passage of data.practice.passages) {
    const gapCount = (passage.text.match(/___/g) || []).length;
    assert.equal(gapCount, passage.answers.length, passage.title);
    assert.equal(gapCount, passage.wordBank.length, passage.title);
  }
  assert.equal(data.homework.title, "Krátký dialog při nakupování");
  assert.ok(data.homework.promptBubbles.length > 0);
  assert.match(data.homework.submission, /test a dialog.*společně/i);
  assert.equal(data.homework.sections, undefined);
});

test("můj poslední nákup uses a four-part essay builder in practice and homework tabs", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "2_nakupovani", "3_muj_nakup.html"), "utf8");
  const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  const config = vm.runInNewContext(`(${html.match(/window\.B1_LESSON = (\{[\s\S]*?\});/)[1]})`);
  const core = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");

  assert.equal(config.tabs.practice, "Pomocník pro esej");
  assert.equal(data.homework.title, "Esej: Můj nákup");
  assert.equal(data.homework.wordCount, "150–180");
  assert.match(data.homework.prompt, /jídlo, oblečení/);
  assert.match(data.homework.prompt, /\{\{komunikoval\|komunikovala\}\} s prodavačem/);
  assert.equal(data.homework.sections.length, 4);
  assert.deepEqual(Array.from(data.homework.sections, section => section.title), [
    "Úvod", "Obchod a zboží", "Průběh nákupu a komunikace", "Závěr a hodnocení"
  ]);
  assert.ok(data.homework.sections.every(section => section.hint.length && section.phrases.length));
  const phrases = data.homework.sections.flatMap(section => section.phrases).join("\n");
  for (const phrase of ["Máte dnes čerstvé pečivo?", "Dovezli vám dnes novou zeleninu?",
    "Mám velikost 45, máte něco v této velikosti?", "Líbí se mi tyto, jsou skladem?",
    "Je to ve slevě?", "Kde najdu oddělení s…?"]) {
    assert.ok(phrases.includes(phrase), phrase);
  }
  assert.match(core, /if \(essaySections\) \{\s*mountEssay\(data\.homework, app, \{ continueToHomework: true \}\);/);
  assert.match(core, /\$\{essaySections \? `<h2 class="text-xl font-bold">\$\{genderText\(data\.homework\.title\)\}<\/h2>/);
  assert.match(core, /\$\{essaySections \? `<div id="structuredEssayReview"><\/div>`/);
});

test("second family lesson sentence-building follows five ordered changes", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  const source = html.match(/const SCENARIOS_EX_B = (\[[\s\S]*?\n    \]);/);
  const scenarios = vm.runInNewContext(`(${source[1]})`);
  const steps = [
    ["Moji rodiče se vzali.", "Moji rodiče se před třiceti lety vzali.", "Moji rodiče se před třiceti lety vzali na Moravě.", "Moji rodiče se před třiceti lety vzali na Moravě v kostele.", "Moji rodiče se před třiceti lety vzali na Moravě v malém kostele."],
    ["Moje sestra se vdala.", "Moje starší sestra se vdala.", "Moje starší sestra se v červnu vdala.", "Moje starší sestra se v červnu vdala na úřadě.", "Moje starší sestra se v červnu vdala narychlo na úřadě."],
    ["Moje babička oslavila narozeniny.", "Moje babička nedávno oslavila narozeniny.", "Moje babička nedávno oslavila osmdesáté narozeniny.", "Moje babička nedávno oslavila osmdesáté narozeniny s rodinou.", "Moje babička nedávno oslavila osmdesáté narozeniny s rodinou na zahradě."],
    ["Můj bratranec přijel.", "Můj bratranec v sobotu přijel.", "Můj bratranec v sobotu přijel z Brna.", "Můj sympatický bratranec v sobotu přijel z Brna.", "Můj sympatický bratranec v sobotu také přijel z Brna."],
    ["Můj strýc se rozvedl.", "Můj starý strýc se rozvedl.", "Můj starý strýc se bohužel rozvedl.", "Můj starý strýc se bohužel před dvěma lety rozvedl.", "Můj starý strýc se bohužel před dvěma lety rozvedl v Praze."],
    ["Moje teta vystudovala medicínu.", "Moje milá teta vystudovala medicínu.", "Moje milá teta před deseti lety vystudovala medicínu.", "Moje milá teta před deseti lety vystudovala medicínu v Praze.", "Moje milá teta před deseti lety úspěšně vystudovala medicínu v Praze."],
    ["Můj synovec dostal kolo.", "Můj synovec dostal nové kolo.", "Můj synovec dostal k narozeninám nové kolo.", "Můj synovec dostal k narozeninám nové kolo a měl z něj radost.", "Můj synovec konečně dostal k narozeninám nové kolo a měl z něj radost."],
    ["Moje švagrová upekla koláč.", "Moje švagrová v neděli upekla koláč.", "Moje švagrová v neděli pečlivě upekla koláč.", "Moje švagrová v neděli pečlivě upekla výborný koláč.", "Moje švagrová v neděli pečlivě upekla výborný koláč, protože přijeli hosté."],
    ["Vyrůstal jsem na vesnici.", "Vyrůstal jsem na malé vesnici.", "Vyrůstal jsem na malé vesnici s bratrem.", "Vyrůstal jsem na malé vesnici s bratrem a s kamarády.", "Vyrůstal jsem šťastně na malé vesnici s bratrem a s kamarády."],
    ["Navštívil jsem svého tchána.", "Navštívil jsem svého tchána a tchýni.", "Navštívil jsem svého tchána a tchýni při obědě.", "Navštívil jsem nedávno svého tchána a tchýni při obědě.", "Navštívil jsem nedávno svého tchána a tchýni v neděli při obědě."]
  ];
  assert.equal(scenarios.length, steps.length);
  scenarios.forEach((task, index) => {
    let before = task.start.replace(/\{\{([^|]*)\|([^}]*)\}\}/g, "$1");
    assert.equal(task.changes.length, 5);
    task.changes.forEach((change, step) => {
      const after = steps[index][step];
      const position = change.match(/^(Před|Za) slovo „([^“]+)“ přidej/);
      if (position) {
        const anchor = before.indexOf(position[2]);
        assert.notEqual(anchor, -1, `${index + 1}.${step + 1}: ${change}`);
        const insertion = anchor + (position[1] === "Za" ? position[2].length : 0);
        assert.ok(after.startsWith(before.slice(0, insertion)), change);
        assert.ok(after.endsWith(before.slice(insertion)), change);
        const inserted = after.slice(insertion, after.length - before.slice(insertion).length);
        assert.ok(inserted.trim(), change);
        const literal = change.match(/přidej „([^“]+)“/);
        if (literal) assert.ok(inserted.includes(literal[1].trim()), change);
      } else if (change.startsWith("Na konec věty")) {
        assert.ok(after.startsWith(before.slice(0, -1)) && after.endsWith("."), change);
        const inserted = after.slice(before.length - 1, -1);
        assert.ok(inserted.trim(), change);
        const literal = change.match(/přidej „([^“]+)“/);
        if (literal) assert.ok(inserted.includes(literal[1].trim()), change);
      }
      before = after;
    });
    assert.equal(before, task.model.replace(/\{\{([^|]*)\|([^}]*)\}\}/g, "$1"));
  });
});

test("family sentence checker accepts the guided answer and rejects incorrect forms", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "1_rodina_a_osobni_zivot", "2_Osobni_zivot.html"), "utf8");
  const tasks = vm.runInNewContext(`(${html.match(/const SCENARIOS_EX_B = (\[[\s\S]*?\n    \]);/)[1]})`);
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const renderer = source.slice(source.indexOf("  const mountSentenceBuilding ="), source.indexOf("  const mountFamily ="));
  const handlers = {};
  const feedback = { textContent: "", classList: { toggle() {}, remove() {} } };
  const input = { value: "" };
  const card = { dataset: { sentenceIndex: "3" }, querySelector: selector => selector === ".sentence-input" ? input : feedback };
  const root = { innerHTML: "", contains: () => true, addEventListener: (type, handler) => { handlers[type] = handler; } };
  let gender = 0;
  vm.runInNewContext(`${renderer}\nmountSentenceBuilding(tasks);`, {
    document: { getElementById: () => root }, esc: String, tasks,
    B1Gender: { t: value => value.replace(/\{\{([^|]*)\|([^}]*)\}\}/g, (_, male, female) => gender ? female : male), onChange() {} }
  });
  const check = answer => {
    input.value = answer;
    handlers.click({ target: { closest: selector => selector === "[data-sentence-index]" ? card : selector === ".sentence-check" ? {} : null } });
    return feedback.textContent;
  };
  assert.equal(check("Můj sympatický bratranec v sobotu také přijel z Brna."), "Tvoje věta odpovídá modelu.");
  assert.notEqual(check("Můj sympatický bratranec v sobota také přijel z Brno."), "Tvoje věta odpovídá modelu.");
  card.dataset.sentenceIndex = "8";
  gender = 1;
  assert.equal(check("Vyrůstala jsem šťastně na malé vesnici s bratrem a s kamarády."), "Tvoje věta odpovídá modelu.");
});

test("sentence checker accepts the grammatical alternative for either speaker gender", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const renderer = source.slice(source.indexOf("  const mountSentenceBuilding ="), source.indexOf("  const mountFamily ="));
  const task = data.upgrades[0];
  const handlers = {};
  const feedback = { textContent: "", classList: { toggle() {}, remove() {} } };
  const input = { value: "" };
  const card = { dataset: { sentenceIndex: "0" }, querySelector: selector =>
    selector === ".sentence-input" ? input : feedback };
  const root = { innerHTML: "", contains: () => true, addEventListener: (type, handler) => { handlers[type] = handler; } };
  let gender = 0;
  const context = {
    document: { getElementById: () => root }, esc: String, tasks: [task],
    B1Gender: { t: value => value.replace(/\{\{([^|]*)\|([^}]*)\}\}/g, (_, male, female) => gender ? female : male), onChange() {} }
  };
  vm.runInNewContext(`${renderer}\nmountSentenceBuilding(tasks);`, context);
  const check = answer => {
    input.value = answer;
    handlers.click({ target: { closest: selector => selector === "[data-sentence-index]" ? card : selector === ".sentence-check" ? {} : null } });
    return feedback.textContent;
  };
  for (const [index, verb] of [[0, "Navštívil"], [1, "Navštívila"]]) {
    gender = index;
    for (const form of ["svou", "svoji"]) {
      assert.equal(check(`${verb} jsem minulý víkend ${form} milou babičku, která mi vyprávěla o rodině.`), "Tvoje věta odpovídá modelu.");
    }
    assert.notEqual(check(`${verb} jsem minulý víkend svojí milou babičku, která mi vyprávěla o rodině.`), "Tvoje věta odpovídá modelu.");
  }
});

test("anniversary sentence accepts a feminine-plural celebration without changing the grandparents' verb", () => {
  const task = data.upgrades.find(item => item.model.includes("oslavili výročí svatby"));
  assert.ok(task);
  assert.ok(task.alternatives.includes(task.model.replace("oslavili", "oslavily")));
  assert.match(task.changes.join(" "), /skupinu žen.*oslavily/);
});

test("lesson model and test keep gendered targets and matching answer keys", () => {
  assert.match(data.model, /\{\{\*\*přijel\*\*\|\*\*přijela\*\*\}\}/);
  for (const passage of data.practice.passages) {
    assert.equal((passage.text.match(/___/g) || []).length, passage.answers.length, passage.title);
    assert.equal(passage.wordBank.length, passage.answers.length, passage.title);
    assert.ok(passage.answers.every(answers => answers.length > 0), passage.title);
  }
  for (const question of data.quiz) assert.ok(question.options.includes(question.correct), question.question);
});

test("review fingerprints use canonical source rather than displayed option order", () => {
  const reviewPath = path.join(__dirname, "..", "Grammar", "shared", "review.js");
  const source = fs.readFileSync(reviewPath, "utf8").replace(/^export /gm, "");
  const review = vm.runInNewContext(`${source}\n({ elementContent, fingerprint })`);
  const item = content => ({
    dataset: { reviewContent: JSON.stringify(content) },
    hasAttribute: name => name === "data-review-content"
  });
  const question = { question: "Kdo?", options: ["Já", "Ty"], answer: 0 };
  const original = review.fingerprint("quiz-1", review.elementContent(item(question)));
  assert.equal(original, review.fingerprint("quiz-1", review.elementContent(item(question))));
  assert.notEqual(original, review.fingerprint("quiz-1", review.elementContent(item({ ...question, answer: 1 }))));
  const passage = { text: "Já jsem ___.", answers: [["šel", "šla"]] };
  assert.notEqual(
    review.fingerprint("practice", review.elementContent(item(passage))),
    review.fingerprint("practice", review.elementContent(item({ ...passage, answers: [["šel"]] })))
  );
});

test("shared header links adjacent lessons and handles topic boundaries and load failures", async () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const navigation = source.slice(source.indexOf("  const setupLessonNavigation ="), source.indexOf("  const mount ="));
  const hrefs = ["5_stravovani/5_dialog_v_restauraci.html", "Grammar/wip/index.html?id=akuzativ",
    "5_stravovani/6_nakup_na_trhu.html", "5_stravovani/7_oblibene_jidlo.html"];
  const link = { hidden: true };
  const previous = { hidden: true };
  const status = { hidden: true };
  const errors = [];
  const context = {
    URL, link, previous, status,
    topicMatch: ["", "5"],
    indexUrl: "https://example.test/lessons/B1/B1_List_of_lessons.html",
    window: { location: { href: "https://example.test/lessons/B1/5_stravovani/5_dialog_v_restauraci.html" } },
    fetch: async () => ({ ok: true, text: async () => "" }),
    DOMParser: class {
      parseFromString() {
        return { querySelector: () => ({ querySelectorAll: () => hrefs.map(href => ({ getAttribute: () => href })) }) };
      }
    },
    console: { error: (...args) => errors.push(args) }
  };
  await vm.runInNewContext(`${navigation}\nsetupLessonNavigation(previous, link, status);`, context);
  assert.equal(link.href, "https://example.test/lessons/B1/5_stravovani/6_nakup_na_trhu.html");
  assert.equal(link.hidden, false);
  assert.equal(previous.hidden, true);
  assert.equal(status.hidden, true);

  context.window.location.href = "https://example.test/lessons/B1/5_stravovani/6_nakup_na_trhu.html";
  await vm.runInNewContext("setupLessonNavigation(previous, link, status);", context);
  assert.equal(previous.href, "https://example.test/lessons/B1/5_stravovani/5_dialog_v_restauraci.html");
  assert.equal(previous.hidden, false);
  assert.equal(link.href, "https://example.test/lessons/B1/5_stravovani/7_oblibene_jidlo.html");

  link.hidden = true;
  delete link.href;
  context.window.location.href = "https://example.test/lessons/B1/5_stravovani/7_oblibene_jidlo.html";
  await vm.runInNewContext("setupLessonNavigation(previous, link, status);", context);
  assert.equal(link.hidden, true);
  assert.equal(link.href, undefined);
  assert.equal(previous.href, "https://example.test/lessons/B1/5_stravovani/6_nakup_na_trhu.html");
  assert.equal(errors.length, 0);

  context.fetch = async () => ({ ok: false, status: 503 });
  await vm.runInNewContext("setupLessonNavigation(previous, link, status);", context);
  assert.equal(link.hidden, true);
  assert.equal(status.hidden, false);
  assert.match(status.textContent, /nepodařilo načíst/);
  assert.equal(errors.length, 1);
});

test("checked passage tests offer homework navigation until answers change, including restored results", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const controller = source.slice(source.indexOf("  const mountPracticePassages ="), source.indexOf("  const mountStructured ="));
  const element = () => ({ hidden: true, listeners: {}, addEventListener(name, handler) { this.listeners[name] = handler; } });
  const panel = { dataset: {} };
  const field = { ...element(), value: "", dataset: { passageIndex: "0", gapIndex: "0" }, closest: () => panel };
  const ids = Object.fromEntries(["tab-homework", "structuredPassagesStatus", "structuredPassageTestFeedback",
    "structuredPassageTestMistakes", "homeworkPassageTestSummary", "checkStructuredPassageTest"].map(id => [id, element()]));
  let link;
  ids.structuredPassageTestMistakes.insertAdjacentElement = (position, node) => {
    assert.equal(position, "afterend");
    link = node;
  };
  const saved = new Map();
  let selectedTab;
  const context = {
    practice: { test: true, testVersion: 1, passages: [{ title: "Objednávka", text: "A: Dám si ___.",
      answers: [["polévku"]], wordBank: ["polévka"] }] },
    app: { addEventListener() {}, querySelectorAll: () => [field] },
    NOTES_KEY: "test",
    document: { getElementById: id => ids[id], createElement: element },
    localStorage: { getItem: key => saved.get(key) || null, setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key) },
    B1Gender: { t: String }, esc: String,
    window: { switchTab: tab => { selectedTab = tab; } }
  };
  vm.runInNewContext(`${controller}\nmountPracticePassages(practice, app);`, context);
  assert.equal(panel.dataset.passageTest, "true");
  assert.equal(link.hidden, true);
  assert.equal(link.href, "#tab-homework");
  field.value = "polévku";
  field.listeners.input();
  ids.checkStructuredPassageTest.listeners.click();
  assert.equal(link.hidden, false);
  link.listeners.click({ preventDefault() {} });
  assert.equal(selectedTab, "tab-homework");

  field.value = "";
  vm.runInNewContext("mountPracticePassages(practice, app);", context);
  assert.equal(field.value, "polévku");
  assert.equal(link.hidden, false);
  field.value = "čaj";
  field.listeners.input();
  assert.equal(link.hidden, true);
});

test("gap tests share tab headings while other activities retain their own labels", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const metadata = source.slice(source.indexOf("  const TABS ="), source.indexOf("  const setupLessonNavigation ="));
  const tabs = source.slice(source.indexOf("  const setupTabs ="), source.indexOf("  const setupFooter ="));
  const sections = ["vocab", "exA", "exB", "practice", "homework"].map(key => ({
    id: `tab-${key}`, dataset: {}, classList: { toggle() {} }, style: {}
  }));
  sections[3].dataset.passageTest = "true";
  const nav = { querySelectorAll: () => [], addEventListener() {} };
  const context = {
    cfg: { tabs: { practice: "Vlastní aktivita", homework: "Vlastní úkol" } },
    document: { getElementById: () => nav, querySelectorAll: () => sections },
    window: { scrollTo() {} }, esc: String
  };
  vm.runInNewContext(`${metadata}\n${tabs}\nsetupTabs();`, context);
  assert.match(nav.innerHTML, /4\. Procvičování/);
  assert.match(nav.innerHTML, /5\. Domácí úkol/);
  assert.doesNotMatch(nav.innerHTML, /Vlastní/);
  delete sections[3].dataset.passageTest;
  vm.runInNewContext("setupTabs();", context);
  assert.match(nav.innerHTML, /4\. Vlastní aktivita/);
  assert.match(nav.innerHTML, /5\. Domácí úkol/);
});

test("essay phrases move beside their matching writing sections on narrow screens", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const placement = source.slice(source.indexOf("    const wideLayout = window.matchMedia"), source.indexOf("    let essayLoadFailed"));
  const groups = [{ id: 0 }, { id: 1 }, { id: 2 }];
  const sidebar = { hidden: false, children: [], appendChild(group) { this.children.push(group.id); } };
  const parts = groups.map(() => ({ children: [], appendChild(group) { this.children.push(group.id); } }));
  const media = { matches: false, addEventListener(event, callback) { this.callback = callback; } };
  vm.runInNewContext(placement, {
    window: { matchMedia: () => media }, groups, builderParts: parts, phraseSidebar: sidebar
  });
  assert.equal(sidebar.hidden, true);
  assert.deepEqual(parts.map(part => part.children), [[0], [1], [2]]);
  media.matches = true;
  media.callback();
  assert.equal(sidebar.hidden, false);
  assert.deepEqual(sidebar.children, [0, 1, 2]);
});

test("essay email and copied text include the live word count", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const essayTextSource = source.slice(source.indexOf("    const essayWordCount ="), source.indexOf("    const updateEssayCount ="));
  const values = ["Tři slova tady", "a dvě další"];
  const context = {
    essaySections: [{ title: "Úvod" }, { title: "Závěr" }],
    sectionText: index => values[index],
    countWords: text => text.trim() ? text.trim().split(/\s+/).length : 0,
    target: "150–180",
    B1Gender: { t: text => text }
  };
  const submission = vm.runInNewContext(`(() => { ${essayTextSource}; return essayText(); })()`, context);
  assert.match(submission, /^Počet slov: 6 \/ 150–180 slov\n\n/);
  assert.match(submission, /1\. Úvod\nTři slova tady/);
  values.fill("");
  assert.equal(vm.runInNewContext(`(() => { ${essayTextSource}; return essayText(); })()`, context), "");
});

test("all B1 text fields disable autocorrection, including dynamically rendered fields", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const start = source.indexOf("  const disableLessonAutocorrection =");
  const setup = source.slice(start, source.indexOf('  document.addEventListener("DOMContentLoaded"', start));
  const makeField = () => ({
    nodeType: 1, isTextField: true, attributes: {},
    matches() { return this.isTextField; },
    querySelectorAll() { return []; },
    setAttribute(name, value) { this.attributes[name] = value; }
  });
  const initial = makeField();
  let observe, observerCallback;
  const context = {
    document: { documentElement: {}, querySelectorAll: () => [initial] },
    MutationObserver: class {
      constructor(callback) { observerCallback = callback; }
      observe(target, options) { observe = { target, options }; }
    }
  };
  vm.runInNewContext(`${setup}\ndisableLessonAutocorrection();`, context);
  const expected = { autocorrect: "off", autocapitalize: "off", spellcheck: "false" };
  assert.deepEqual(initial.attributes, expected);
  assert.equal(observe.options.childList, true);
  assert.equal(observe.options.subtree, true);
  const dynamic = makeField();
  const wrapper = { nodeType: 1, matches() { return false; }, querySelectorAll: () => [dynamic] };
  observerCallback([{ addedNodes: [wrapper] }]);
  assert.deepEqual(dynamic.attributes, expected);
});

test("essay homework button exits fullscreen before navigating and is optional for standalone essays", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const markup = source.slice(source.indexOf('    get("structuredEssayBuilder").outerHTML'), source.indexOf('    get("structuredEssayReview").outerHTML'));
  const navigation = source.slice(source.indexOf('    const fullscreenBtn = get("essayFullscreenBtn")'), source.indexOf('    get("copyStructuredHomework").addEventListener'));
  assert.match(markup, /\$\{continueToHomework \? `[^`]*id="essayHomework"/);
  assert.match(source, /hasHomework && !essaySections && !data\.practice\.test/);
  let fullscreen = false;
  let slot;
  const bodyClass = { toggle(name, value) { fullscreen = value; } };
  const builder = {
    classList: { contains() { return fullscreen; }, toggle(name, value) { fullscreen = value; } },
    replaceWith(value) { slot = value; }
  };
  const buttons = {
    essayFullscreenBtn: { addEventListener(event, callback) { this.click = callback; }, setAttribute() {}, querySelector: () => ({}) },
    essayHomework: { addEventListener(event, callback) { this.click = callback; } }
  };
  const calls = [];
  const context = {
    get: id => buttons[id],
    builderRoot: builder,
    document: {
      body: { appendChild() {}, classList: bodyClass },
      createComment: () => ({ replaceWith(value) { assert.equal(value, builder); calls.push("restore"); } }),
      addEventListener() {}
    },
    window: { switchTab(tab) { calls.push(tab); } }
  };
  vm.runInNewContext(navigation, context);
  buttons.essayHomework.click();
  assert.deepEqual(calls, ["tab-homework"]);
  calls.length = 0;
  buttons.essayFullscreenBtn.click();
  assert.equal(fullscreen, true);
  assert.ok(slot);
  buttons.essayHomework.click();
  assert.equal(fullscreen, false);
  assert.deepEqual(calls, ["restore", "tab-homework"]);
});

test("healthy eating marks the object pronoun je but not the verb je", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "5_stravovani", "4_zdrave_a_nezdrave_jidlo.html"), "utf8");
  const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const marker = source.slice(source.indexOf("  const markTargets ="), source.indexOf("  const addHideControl ="));
  const words = [...data.model.matchAll(/[A-Za-zÀ-ž0-9]+(?:[’'-][A-Za-zÀ-ž0-9]+)*/g)]
    .map(match => ({ textContent: match[0], dataset: {} }));
  vm.runInNewContext(`${marker}\nmarkTargets(words, phrases);`, {
    words, phrases: data.marked, norm: text => text.toLocaleLowerCase("cs-CZ")
  });
  const occurrences = words.filter(word => word.textContent === "je");
  assert.equal(occurrences.length, 2);
  assert.equal(occurrences[0].dataset.correct, "true");
  assert.equal(occurrences[1].dataset.correct, undefined);
});

test("work lesson uses its target seventh-case forms consistently", () => {
  const folder = path.join(__dirname, "..", "6_prace");
  const html = fs.readFileSync(path.join(folder, "1_kde_pracuji.html"), "utf8");
  const match = html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/);
  const data = vm.runInNewContext(`(${match[1]})`);

  assert.ok(data.model.split(/\s+/).length >= 90 && data.model.split(/\s+/).length <= 110);
  assert.doesNotMatch(data.model, /;/);
  assert.ok(data.vocab.every(([, , , form, example]) => example.includes(form)));
  for (const index of [0, 1, 2, 16, 17]) {
    assert.match(data.exA[index][0], /použij 7\. pád, ne 1\. pád/);
  }

  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const marker = source.slice(source.indexOf("  const markTargets ="), source.indexOf("  const addHideControl ="));
  const words = [...data.model.matchAll(/[A-Za-zÀ-ž0-9]+(?:[’'-][A-Za-zÀ-ž0-9]+)*/g)]
    .map(match => ({ textContent: match[0], dataset: {} }));
  vm.runInNewContext(`${marker}\nmarkTargets(words, phrases);`, {
    words, phrases: data.marked, norm: text => text.toLocaleLowerCase("cs-CZ")
  });
  assert.deepEqual(words.filter(word => word.dataset.correct).map(word => word.textContent), [
    "lékařkou", "pacienty", "zkušenou", "zdravotní", "sestrou", "kolegy",
    "nadřízeným", "řidičem", "cestujícími", "dispečerem", "kadeřnicí", "nůžkami",
    "zákazníky", "kolegyní", "přáteli", "lidmi"
  ]);
});

test("remaining work lessons use instrumental vocabulary, models and unambiguous exercises", () => {
  const folder = path.join(__dirname, "..", "6_prace");
  const files = fs.readdirSync(folder).filter(file => /^[2-9]_.*\.html$/.test(file));
  const expected = {
    2: ["Mým", "snem", "různými", "lidmi", "příjemným", "kolektivem", "výhodou", "pravidelnou", "pracovní", "dobou", "kolegy"],
    3: ["pružnou", "pracovní", "dobou", "klienty", "počítačem", "objednávkami", "e-mailem", "znalostí", "ostatními", "Výhodou", "zákaznickým", "servisem"],
    4: ["administrativní", "prací", "novým", "počítačovým", "programem", "odborným", "kurzem", "svou", "jazykovou", "úrovní", "osobními", "údaji", "odesláním"],
    5: ["administrativní", "prací", "komunikací", "zákazníky", "počítačovým", "programem", "Mojí", "silnou", "stránkou", "ostatními", "kolegy"],
    6: ["novým", "formulářem", "podpisem", "přímým", "nadřízeným", "pracovní", "náplní", "kolegyní", "formulářem", "pracovištěm"],
    7: ["milým", "přivítáním", "přátelským", "týmem", "pracovním", "prostředím", "novým", "systémem", "pomocí", "dalšími", "kolegy", "dobrým", "pocitem"],
    8: ["posledním", "projektem", "výsledkem", "dobrou", "spoluprací", "zákazníky", "Vaším", "dalším", "cílem", "vaším", "návrhem"],
    9: ["vámi", "svým", "rozhodnutím", "celým", "týmem", "odchodem", "předáním", "důležitými", "dokumenty", "kolegy"]
  };
  const ambiguous = {
    2: [8, 9, 10, 20], 3: [12, 13, 24, 25], 4: [14, 15, 16, 22],
    5: [10, 11], 6: [22, 23], 7: [10, 24, 25], 8: [15, 17, 24, 25],
    9: [16, 17, 19, 24, 25]
  };
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const marker = source.slice(source.indexOf("  const markTargets ="), source.indexOf("  const addHideControl ="));
  assert.equal(files.length, 8);
  for (const file of files) {
    const html = fs.readFileSync(path.join(folder, file), "utf8");
    const match = html.match(/window\.B1_LESSON_DATA\s*=\s*(\{[\s\S]*?\n\});/);
    const data = vm.runInNewContext(`(${match[1]})`);
    const count = data.model.split(/\s+/).length;
    assert.ok(count >= 90 && count <= 110, `${file}: ${count} words`);
    assert.doesNotMatch(data.model, /;/);
    assert.ok(data.vocab.every(([, , , form, example]) => example.toLocaleLowerCase("cs-CZ").includes(form.toLocaleLowerCase("cs-CZ"))), file);
    for (const index of ambiguous[file[0]]) {
      assert.match(data.exA[index - 1][0], /použij 7\. pád, ne 1\. pád/, `${file} exercise ${index}`);
    }
    const words = [...data.model.matchAll(/[A-Za-zÀ-ž0-9]+(?:[’'-][A-Za-zÀ-ž0-9]+)*/g)]
      .map(match => ({ textContent: match[0], dataset: {} }));
    vm.runInNewContext(`${marker}\nmarkTargets(words, phrases);`, {
      words, phrases: data.marked, norm: text => text.toLocaleLowerCase("cs-CZ")
    });
    assert.deepEqual(words.filter(word => word.dataset.correct).map(word => word.textContent), expected[file[0]], file);
  }
});

test("dream job sentence-building uses shared layout and five ordered changes", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "6_prace", "2_prace_snu.html"), "utf8");
  const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA\s*=\s*(\{[\s\S]*?\n\});/)[1]})`);
  const steps = [
    ["Pracuji s přátelským kolegou.", "Ve firmě pracuji s přátelským kolegou.", "Ve firmě pracuji denně s přátelským kolegou.", "Ve firmě pracuji denně s přátelským kolegou, protože spolupráce mě baví.", "Ve firmě pracuji denně s přátelským kolegou, protože spolupráce mě baví a práce mě těší."],
    ["Anna je učitelka.", "Anna je novinářkou.", "Anna je zkušenou novinářkou.", "Anna je zkušenou novinářkou, protože ji baví psaní.", "Anna je zkušenou novinářkou, protože ji baví psaní a práce v redakci."],
    ["Jana pracuje v kanceláři.", "Jana pracuje v malé kanceláři.", "Jana pracuje obvykle v malé kanceláři.", "Jana pracuje obvykle v malé kanceláři, protože tam má klid.", "Jana pracuje obvykle v malé kanceláři, protože tam má klid a může se soustředit."],
    ["Pracujeme s lidmi.", "Pracujeme se zákazníky.", "Pracujeme se zahraničními zákazníky.", "Pracujeme v hotelu se zahraničními zákazníky.", "Pracujeme v hotelu se zahraničními zákazníky každý den."],
    ["Ve firmě se zabývám komunikací.", "Ve firmě se zabývám písemnou komunikací.", "Ve firmě se pravidelně zabývám písemnou komunikací.", "Ve firmě se pravidelně zabývám písemnou komunikací s klienty.", "Ve firmě se pravidelně zabývám písemnou komunikací s klienty, protože mě to baví."],
    ["Výhodou práce je klid.", "Výhodou práce z domova je klid.", "Výhodou práce z domova je velký klid.", "Výhodou práce z domova je někdy velký klid.", "Výhodou práce z domova je někdy velký klid, protože člověk pracuje v tichu."],
    ["Jana je zdravotní sestra.", "Jana je zkušená zdravotní sestra.", "Jana je zkušená zdravotní sestra v nemocnici.", "Jana je opravdu zkušená zdravotní sestra v nemocnici.", "Jana je opravdu zkušená zdravotní sestra v nemocnici a pracuje s pacienty."],
    ["Firma pracuje s přístroji.", "Firma pracuje s moderními přístroji.", "Firma pracuje každý den s moderními přístroji.", "Firma pracuje každý den v laboratoři s moderními přístroji.", "Firma pracuje každý den v laboratoři s moderními přístroji, protože je to důležité."],
    ["Práce v prostředí mě baví.", "Práce v příjemném prostředí mě baví.", "Práce v příjemném pracovním prostředí mě baví.", "Práce v příjemném pracovním prostředí mě opravdu baví.", "Práce v příjemném pracovním prostředí mě opravdu baví, protože mám dobré kolegy."],
    ["Nová pozice je příležitost.", "Nová pozice je zajímavá příležitost.", "Nová pozice je zajímavá příležitost k profesnímu rozvoji.", "Nová pozice je zajímavá příležitost k profesnímu rozvoji, protože se mohu učit nové věci.", "Nová pozice je opravdu zajímavá příležitost k profesnímu rozvoji, protože se mohu učit nové věci."]
  ];
  assert.equal(data.sharedSentenceBuilding, true);
  assert.equal(data.exB.length, steps.length);
  data.exB.forEach((task, index) => {
    let before = task.start;
    assert.equal(task.changes.length, 5);
    task.changes.forEach((change, step) => {
      const after = steps[index][step];
      assert.doesNotMatch(change, /shoduj|malým písmenem|před tečku/i);
      const insertion = change.match(/^(Před|Za) slovo „([^“]+)“ přidej/);
      const replacement = change.match(/^(?:Slovo|Spojení) „([^“]+)“ nahraď/);
      if (insertion) {
        const anchor = before.indexOf(insertion[2]);
        assert.notEqual(anchor, -1, change);
        const position = anchor + (insertion[1] === "Za" ? insertion[2].length : 0);
        assert.ok(after.startsWith(before.slice(0, position)) && after.endsWith(before.slice(position)), change);
      } else if (replacement) {
        assert.ok(before.includes(replacement[1]), change);
        const [prefix, suffix] = before.split(replacement[1]);
        assert.ok(after.startsWith(prefix) && after.endsWith(suffix), change);
      } else if (change.startsWith("Na začátek věty")) {
        assert.ok(after.endsWith(before[0].toLocaleLowerCase("cs-CZ") + before.slice(1)), change);
      } else if (change.startsWith("Na konec věty")) {
        assert.ok(after.startsWith(before.slice(0, -1)) && after.endsWith("."), change);
      } else {
        assert.fail(`Unexpected instruction: ${change}`);
      }
      before = after;
    });
    assert.equal(before, task.model);
  });
});

test("remaining work lessons use shared sentence building with consistent corrected tasks", () => {
  const folder = path.join(__dirname, "..", "6_prace");
  const files = fs.readdirSync(folder).filter(file => /^[13456789]_.*\.html$/.test(file));
  assert.equal(files.length, 8);
  const lessons = new Map(files.map(file => {
    const html = fs.readFileSync(path.join(folder, file), "utf8");
    const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA\s*=\s*(\{[\s\S]*?\n\});/)[1]})`);
    return [Number(file[0]), data];
  }));
  for (const [number, data] of lessons) {
    assert.equal(data.sharedSentenceBuilding, true, `lesson ${number}`);
    assert.equal(data.exB.length, 10);
    for (const task of data.exB) {
      assert.equal(task.changes.length, 5);
      assert.ok(task.changes.every(change => !/shoduj|malým písmenem|před tečku/i.test(change)));
    }
  }
  const farewell = lessons.get(9).exB[2];
  assert.match(farewell.changes[0], /„kolegou“ nahraď/);
  assert.match(farewell.changes[1], /Před slovo „kolegy“/);
  assert.equal(farewell.model, "Loučím se před odchodem v kanceláři s milými kolegy a děkuji jim za spolupráci.");
  assert.match(lessons.get(5).exB[1].model, /se zahraničním zákazníkem/);
  assert.match(lessons.get(6).exB[1].model, /se vstupním formulářem/);
  assert.match(lessons.get(8).exB[2].model, /^Nyní se zabývám svým profesním rozvojem/);
  for (const [number, index] of [[5, 3], [6, 5], [8, 0], [9, 1], [9, 7]]) {
    const task = lessons.get(number).exB[index];
    assert.match(task.start, /spokojen\{\{ý\|á\}\}/);
    assert.match(task.model, /spokojen\{\{ý\|á\}\}/);
  }
  assert.match(lessons.get(4).exB[6].model, /^Jana je velmi spokojená/);
});

test("profession practice connects examples and sorting to a homework profile", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "6_prace", "1_kde_pracuji.html"), "utf8");
  const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA\s*=\s*(\{[\s\S]*?\n\});/)[1]})`);
  assert.equal(data.practice.examples.menus.length, 3);
  assert.equal(data.practice.sort.categories.length, 6);
  assert.equal(new Set(data.practice.sort.items.map(item => item[0])).size, data.practice.sort.items.length);
  for (const [profession, categories] of data.practice.sort.items) {
    for (const category of [].concat(categories)) {
      assert.ok(data.practice.sort.categories.some(item => item.id === category), profession);
    }
  }
  assert.equal(data.practice.menu.showPrices, false);
  assert.equal(data.practice.roleplay, undefined);
  assert.doesNotMatch(html, /work-roleplay\.js/);
  assert.equal(data.practice.menu.sections.length, 6);
  assert.deepEqual(Array.from(data.practice.menu.sections, section => section.label), [
    "Kde pracujete?", "Co v práci děláte?", "S kým pracujete?",
    "S čím pracujete?", "Co musíte umět?", "Proč je vaše práce důležitá?"
  ]);
  for (const example of data.practice.examples.menus) {
    assert.deepEqual(Array.from(example.items, item => item[0]),
      ["Kde pracujete?", "Co děláte?", "S kým pracujete?", "S čím pracujete?"]);
  }
  assert.match(data.homework.prompt, /v 1\. osobě/);
  assert.ok(data.homework.promptBubbles.includes("Spolupracuji s…"));
  assert.equal(data.homework.promptBubblesMarkUsed, true);
  assert.match(data.homework.prompt, /kartě 4/);
});

test("work exercises form natural sentences and accept either manager gender", () => {
  const folder = path.join(__dirname, "..", "6_prace");
  const getLesson = file => {
    const html = fs.readFileSync(path.join(folder, file), "utf8");
    return vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA\s*=\s*(\{[\s\S]*?\n\});/)[1]})`);
  };
  const resume = getLesson("4_zivotopis.html");
  const interview = getLesson("5_pracovni_pohovor.html");
  const evaluation = getLesson("8_evaluacni_pohovor.html");
  const sentence = ([prompt, answer]) => prompt.replace("___", answer).replace(/ \([^)]*\)/, "");
  assert.equal(sentence(resume.exA[6]), "Mluvíme se zkušenou kandidátkou.");
  assert.equal(sentence(resume.exA[11]), "Je spokojená s její jazykovou úrovní.");
  assert.equal(sentence(interview.exA[1]), "Mluvím se zkušenou personalistkou.");
  assert.equal(sentence(evaluation.exA[21]), "Mluvím se zkušenou vedoucí.");
  assert.equal(sentence(evaluation.exA[2]), "Vedoucí mi pomáhá užitečnou zpětnou vazbou.");
  assert.equal(sentence(evaluation.exA[13]), "Pracovní postup prochází postupným zlepšením.");
  const [, answer, alternatives] = interview.exA[22];
  assert.equal(answer, "budoucím vedoucím");
  assert.ok(alternatives.includes("budoucí vedoucí"));
});

test("shopping model marks question words but not matching relative words", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "2_nakupovani", "2_obchody_a_sluzby.html"), "utf8");
  const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const marker = source.slice(source.indexOf("  const markTargets ="), source.indexOf("  const addHideControl ="));
  const words = [...data.model.matchAll(/[A-Za-zÀ-ž0-9]+(?:[’'-][A-Za-zÀ-ž0-9]+)*/g)]
    .map(match => ({ textContent: match[0], dataset: {} }));
  vm.runInNewContext(`${marker}\nmarkTargets(words, phrases);`, {
    words, phrases: data.marked, norm: text => text.toLocaleLowerCase("cs-CZ")
  });
  assert.deepEqual(words.filter(word => word.dataset.correct).map(word => word.textContent),
    ["Kdy", "kam", "Co", "kolik", "Jaká", "odkud", "Kolik", "Které", "Kolik", "čím"]);
  const relativeKde = words.findIndex((word, index) => word.textContent === "kde" && words[index + 1].textContent === "prodávali");
  assert.ok(relativeKde >= 0 && !words[relativeKde].dataset.correct);
  assert.deepEqual(Array.from(data.quiz, question => question.options[question.answer]), [
    "Připravují narozeninovou večeři pro Janinu maminku.",
    "Rajčata a okurky.",
    "Maminka je má nejraději."
  ]);
});

test("shopping models are about 100 words and mark their question expressions accurately", () => {
  const folder = path.join(__dirname, "..", "2_nakupovani");
  const files = fs.readdirSync(folder).filter(file => /^[1-7]_.*\.html$/.test(file));
  const expected = {
    1: ["Kam", "kde", "Kolik", "co", "Jak", "Kdy", "kým", "Kudy", "Proč"],
    2: ["Kdy", "kam", "Co", "kolik", "Jaká", "odkud", "Kolik", "Které", "Kolik", "čím"],
    3: ["Kde", "kolik", "Jakou", "kdo", "Proč", "čím", "Co", "Kam"],
    4: ["Jaký", "kde", "Proč", "jak", "Co", "co", "Kolik", "komu"],
    5: ["Kde", "proč", "Kdy", "jak", "Co", "co", "Jak", "komu"],
    6: ["Kde", "kdy", "Co", "jaké", "Jak", "komu", "Kdy", "co"],
    7: ["Kde", "proč", "kde", "Co", "jak", "Kam", "kolik", "Který", "komu"]
  };
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const marker = source.slice(source.indexOf("  const markTargets ="), source.indexOf("  const addHideControl ="));
  assert.equal(files.length, 7);
  for (const file of files) {
    const html = fs.readFileSync(path.join(folder, file), "utf8");
    const data = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
    const count = data.model.split(/\s+/).length;
    assert.ok(count >= 90 && count <= 110, `${file}: ${count} words`);
    assert.ok(data.marked.length >= 8, file);
    const words = [...data.model.matchAll(/[A-Za-zÀ-ž0-9]+(?:[’'-][A-Za-zÀ-ž0-9]+)*/g)]
      .map(match => ({ textContent: match[0], dataset: {} }));
    vm.runInNewContext(`${marker}\nmarkTargets(words, phrases);`, {
      words, phrases: data.marked, norm: text => text.toLocaleLowerCase("cs-CZ")
    });
    assert.deepEqual(words.filter(word => word.dataset.correct).map(word => word.textContent), expected[file[0]], file);
  }
});

test("daily menu sorting has clear answer keys and a matching six-course editor", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "5_stravovani", "3_denni_menu.html"), "utf8");
  const menuLesson = vm.runInNewContext(`(${html.match(/window\.B1_LESSON_DATA = (\{[\s\S]*?\n\});/)[1]})`);
  const { sort, menu } = menuLesson.practice;
  assert.equal(menuLesson.practice.examples.menus.length, 3);
  assert.ok(sort.items.length >= 30);
  assert.equal(sort.categories.length, 6);
  assert.equal(menu.sections.length, 6);
  assert.deepEqual(Array.from(menu.sections, section => section.id), Array.from(sort.categories, category => category.id));
  assert.equal(new Set(sort.items.map(item => item[0])).size, sort.items.length);
  for (const [dish, category] of sort.items) {
    assert.ok(sort.categories.some(item => item.id === category), dish);
  }
  assert.equal(menuLesson.homework.promptBubblesMarkUsed, true);
});

test("menu editor saves, restores and includes its contents in the homework submission", () => {
  const source = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const controller = source.slice(source.indexOf("  const mountMenuBuilder ="), source.indexOf("  const mountStructured ="));
  const submitStart = source.indexOf("    const homeworkSubmission =");
  const submit = source.slice(submitStart, source.indexOf("    setupHomeworkCorrection(get(\"mailStructuredHomework\")", submitStart));
  const menu = { sections: [{ id: "soup", label: "Polévka" }, { id: "dessert", label: "Dezert" }] };
  const fields = ["name", "soup:dish", "soup:price", "dessert:dish", "dessert:price"]
    .map(name => ({ dataset: { menuField: name }, value: "" }));
  const status = {}, preview = {}, saved = new Map(), listeners = {}, nextListeners = {};
  const next = { addEventListener: (event, fn) => { nextListeners[event] = fn; } };
  const root = { querySelectorAll: () => fields, addEventListener: (event, fn) => { listeners[event] = fn; } };
  const app = { querySelector: selector => ({ "#structuredMenuBuilder": root, "#structuredMenuStatus": status, "#structuredMenuPreview": preview, "#structuredMenuHomework": next })[selector] };
  const context = {
    menu, app, cfg: { homeworkKey: "homework" }, NOTES_KEY: "notes",
    localStorage: { getItem: key => saved.get(key) || null, setItem: (key, value) => saved.set(key, value) },
    esc: value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
    window: { switchTab: tab => { context.tab = tab; } },
    data: { homework: {} },
    getPassageTestReport: () => "", homeworkWithWordCount: () => "Dnes nabízíme česnečku."
  };
  const report = vm.runInNewContext(`${controller}\nmountMenuBuilder(menu, app);`, context);
  assert.match(preview.textContent, /Nejdřív si sestav menu/);
  fields[0].value = "U oběda";
  fields[1].value = "česnečka";
  fields[2].value = "65 Kč";
  listeners.input();
  assert.match(preview.innerHTML, /Polévka/);
  assert.match(preview.innerHTML, /česnečka/);
  assert.match(preview.innerHTML, /65 Kč/);
  nextListeners.click();
  assert.equal(context.tab, "tab-homework");
  assert.match(report(), /Dezert: —/);
  context.getMenuReport = report;
  const submission = vm.runInNewContext(`${submit}\nhomeworkSubmission();`, context);
  assert.match(submission, /DENNÍ MENU – U oběda/);
  assert.match(submission, /DOMÁCÍ ÚKOL\nDnes nabízíme česnečku\./);
  fields.forEach(field => { field.value = ""; });
  vm.runInNewContext("mountMenuBuilder(menu, app);", context);
  assert.equal(fields[1].value, "česnečka");
  assert.equal(fields[2].value, "65 Kč");
  fields[1].value = "<b>polévka</b>";
  listeners.input();
  assert.match(preview.innerHTML, /&lt;b&gt;polévka&lt;\/b&gt;/);
  assert.doesNotMatch(preview.innerHTML, /<b>polévka<\/b>/);

  context.cfg.homeworkKey = "profile";
  context.menu = {
    sections: [{ id: "soup", label: "Kde pracuje?" }],
    reportTitle: "PROFIL POVOLÁNÍ", previewTitle: "Můj profil povolání",
    emptyPreview: "Nejdřív si připrav profil.", savedMessage: "Profil se ukládá."
  };
  fields.forEach(field => { field.value = ""; });
  const profileReport = vm.runInNewContext("mountMenuBuilder(menu, app);", context);
  assert.equal(preview.textContent, "Nejdřív si připrav profil.");
  fields[0].value = "Lékařka";
  fields[1].value = "V nemocnici";
  listeners.input();
  assert.equal(status.textContent, "Profil se ukládá.");
  assert.match(profileReport(), /PROFIL POVOLÁNÍ – Lékařka\nKde pracuje\?: V nemocnici/);
  context.getMenuReport = profileReport;
  assert.match(vm.runInNewContext("homeworkSubmission();", context), /PROFIL POVOLÁNÍ – Lékařka[\s\S]*DOMÁCÍ ÚKOL/);
  fields.forEach(field => { field.value = ""; });
  vm.runInNewContext("mountMenuBuilder(menu, app);", context);
  assert.equal(fields[0].value, "Lékařka");
  assert.equal(fields[1].value, "V nemocnici");
});

function travelRoleplayHarness(saved = new Map(), storage = {}) {
  const html = fs.readFileSync(path.join(__dirname, "..", "4_cestovani", "3_Role_play_Cesta_do_zahranici.html"), "utf8");
  const source = html.slice(html.indexOf("    const ROLEPLAY_KEY ="), html.indexOf("    function syncTeacherNotes("));
  const elements = {};
  function element(tag = "div") {
    const node = {
      tag, value: "", textContent: "", children: [], listeners: {},
      append(...children) { this.children.push(...children); },
      appendChild(child) { this.children.push(child); },
      replaceChildren() { this.children = []; },
      addEventListener(name, fn) { this.listeners[name] = fn; },
      focus() {}
    };
    Object.defineProperty(node, "id", { set(value) { elements[value] = node; } });
    return node;
  }
  for (const id of ["rpType", "rpDest", "roleplayStatus", "roleplayOutput", "roleplayProgress",
    "roleplayChooser", "roleplayNext", "roleplayReset", "roleplaySendControls", "roleplayHomeworkRequirement",
    "roleplayPreviousPractice", "roleplayPreviousPracticeText",
    "roleplayPreviousHomework", "roleplayPreviousText", "roleplayRestoreHomework", "studentSubmission",
    "homeworkSaveStatus", "startRolePlay", "tab-homework"]) {
    elements[id] = element();
  }
  const context = {
    document: { getElementById: id => elements[id], createElement: element },
    localStorage: {
      getItem: key => storage.failGet ? (() => { throw Error("unavailable"); })() : saved.get(key) || null,
      setItem: (key, value) => { if (storage.failSet) throw Error("unavailable"); saved.set(key, value); }
    },
    window: { switchTab: tab => { context.tab = tab; } },
    confirm: () => context.confirmed,
    confirmed: true,
    console: { error() {} }
  };
  vm.runInNewContext(`${source}\ninitRoleplay();`, context);
  const findButton = text => {
    const find = node => node.tag === "button" && node.textContent === text ? node : node.children.map(find).find(Boolean);
    return find(elements.roleplayOutput);
  };
  const start = type => {
    elements.rpType.value = type;
    elements.rpDest.value = "Vídeň";
    elements.startRolePlay.listeners.click();
  };
  const reply = text => {
    const input = elements.roleplayReply;
    input.value = text;
    input.listeners.input();
    findButton("Odeslat odpověď").listeners.click();
  };
  const beforeSend = () => {
    const event = { detail: { status: {} }, prevented: false, preventDefault() { this.prevented = true; } };
    elements["tab-homework"].listeners["b1:homework-before-send"](event);
    return event;
  };
  return { context, elements, findButton, start, reply, beforeSend };
}

test("travel role play accepts four different situations without prefilling homework", () => {
  const types = ["ticket_purchase", "transfer_info", "airport_checkin", "airport_security", "lost_property"];
  for (const type of types) {
    const h = travelRoleplayHarness();
    h.start(type);
    h.reply("Moje první odpověď <test>.");
    h.reply("Moje druhá odpověď.");
    h.reply("Moje třetí odpověď.");
    assert.equal(h.elements.studentSubmission.value, "");
    assert.equal(h.beforeSend().prevented, true);
    assert.equal(h.elements.roleplaySendControls.hidden, true);
    assert.ok(!h.elements.rpType.children.some(option => option.value === type));
    assert.equal(h.elements.roleplayOutput.children.length, 1);
    assert.equal(h.findButton("Přenést rozhovor do domácího úkolu"), undefined);
  }
  const h = travelRoleplayHarness();
  for (const [index, type] of types.slice(0, 4).entries()) {
    h.start(type);
    for (let turn = 0; turn < 3; turn++) h.reply(`${type} ${turn}`);
    assert.equal(h.elements.roleplayOutput.children.length, index + 1);
    assert.equal(h.elements.studentSubmission.value, "");
    assert.equal(h.beforeSend().prevented, index < 3);
    assert.equal(h.elements.roleplaySendControls.hidden, index < 3);
    if (index === 0) {
      h.start(type);
      assert.match(h.elements.roleplayStatus.textContent, /novou situaci/);
      assert.match(h.elements.roleplayProgress.textContent, /1 ze 4/);
    }
  }
  assert.equal(h.elements.roleplayChooser.hidden, true);
  assert.equal(h.elements.roleplayNext.hidden, false);
  h.elements.roleplayNext.listeners.click();
  assert.equal(h.context.tab, "tab-homework");
  assert.equal(h.elements.studentSubmission.value, "");
});

test("travel role play restores conversation and independent homework drafts", () => {
  const saved = new Map();
  let h = travelRoleplayHarness(saved);
  h.start("lost_property");
  h.reply("");
  assert.match(h.elements.roleplayStatus.textContent, /Nejdřív napiš odpověď/);
  h.reply("Ztratil se mi kufr.");
  h.elements.roleplayReply.value = "Rozpracovaná odpověď";
  h.elements.roleplayReply.listeners.input();
  h = travelRoleplayHarness(saved);
  assert.equal(h.elements.roleplayReply.value, "Rozpracovaná odpověď");
  h.reply("Je červený.");
  h.reply("Viděla jsem ho u vchodu.");
  h.elements.studentSubmission.value = "Můj původní text.";
  h.elements.studentSubmission.listeners.input();
  assert.equal(h.elements.studentSubmission.value, "Můj původní text.");
  h = travelRoleplayHarness(saved);
  assert.equal(h.elements.studentSubmission.value, "Můj původní text.");
  assert.match(h.elements.roleplayProgress.textContent, /1 ze 4/);
  assert.equal(h.beforeSend().prevented, true);
  h.elements.roleplayReset.listeners.click();
  assert.equal(h.elements.studentSubmission.value, "Můj původní text.");
  assert.match(h.elements.roleplayProgress.textContent, /0 ze 4/);
  assert.equal(h.beforeSend().prevented, true);
  h = travelRoleplayHarness(saved);
  assert.equal(h.elements.studentSubmission.value, "Můj původní text.");
  assert.match(h.elements.roleplayProgress.textContent, /0 ze 4/);
});

test("travel role play archives previous practice without counting or prefilling it", () => {
  const old = {
    type: "lost_property", destination: "Vídeň",
    answers: ["První odpověď", "Druhá odpověď", "Třetí odpověď"], draft: "", transferred: "old"
  };
  const saved = new Map([
    ["b1:travel:3:conversation", JSON.stringify(old)],
    ["b1:travel:3:conversation-homework", "Dříve přenesený rozhovor."]
  ]);
  const h = travelRoleplayHarness(saved);
  assert.match(h.elements.roleplayProgress.textContent, /0 ze 4/);
  assert.equal(h.elements.roleplayOutput.children.length, 0);
  assert.equal(h.elements.roleplayPreviousPractice.hidden, false);
  assert.match(h.elements.roleplayPreviousPracticeText.textContent, /První odpověď/);
  assert.equal(saved.get("b1:travel:3:conversation"), JSON.stringify(old));
  assert.equal(h.elements.studentSubmission.value, "");
  assert.equal(h.elements.roleplayPreviousHomework.hidden, false);
  assert.equal(h.elements.roleplayPreviousText.textContent, "Dříve přenesený rozhovor.");
  assert.equal(h.beforeSend().prevented, true);
  h.elements.studentSubmission.value = "Nový vlastní text";
  h.context.confirmed = false;
  h.elements.roleplayRestoreHomework.listeners.click();
  assert.equal(h.elements.studentSubmission.value, "Nový vlastní text");
  h.context.confirmed = true;
  h.elements.roleplayRestoreHomework.listeners.click();
  assert.equal(h.elements.studentSubmission.value, "Dříve přenesený rozhovor.");
});

test("travel role play starts fresh with previously saved multi-dialogue progress", () => {
  const previous = {
    completed: [{
      type: "ticket_purchase", destination: "Londýn",
      answers: ["Dobrý den, chtěl(a) bych jet do Londýna.", "Prosím zpáteční jízdenku a místenku blízko okna.", "Mohu zaplatit kartou?"],
      draft: ""
    }],
    active: { type: "lost_property", destination: "Vídeň", answers: [], draft: "Rozepsaná odpověď" }
  };
  const saved = new Map([["b1:travel:3:conversation", JSON.stringify(previous)]]);
  let h = travelRoleplayHarness(saved);
  assert.match(h.elements.roleplayProgress.textContent, /0 ze 4/);
  assert.equal(h.elements.roleplayOutput.children.length, 0);
  assert.equal(h.beforeSend().prevented, true);
  assert.match(h.elements.roleplayPreviousPracticeText.textContent, /Rozepsaná odpověď/);
  h.start("ticket_purchase");
  assert.equal(h.elements.roleplayReply.value, "");
  h.reply("Moje nová odpověď.");
  h = travelRoleplayHarness(saved);
  assert.equal(h.elements.roleplayReply.value, "");
  assert.match(h.elements.roleplayProgress.textContent, /0 ze 4/);
  assert.equal(saved.get("b1:travel:3:conversation"), JSON.stringify(previous));
});

test("travel role play reports storage failures without overwriting unread drafts", () => {
  const h = travelRoleplayHarness(new Map(), { failGet: true });
  assert.match(h.elements.roleplayStatus.textContent, /nepodařilo načíst/);
  assert.match(h.elements.homeworkSaveStatus.textContent, /nepodařilo načíst/);
  h.start("airport_checkin");
  assert.match(h.elements.roleplayStatus.textContent, /neukládají/);
  const unavailable = travelRoleplayHarness(new Map(), { failSet: true });
  unavailable.start("airport_checkin");
  assert.match(unavailable.elements.roleplayStatus.textContent, /nepodařilo uložit/);
  unavailable.elements.studentSubmission.listeners.input();
  assert.match(unavailable.elements.homeworkSaveStatus.textContent, /nepodařilo uložit/);
});

test("travel homework does not use a credit or open email until four dialogues are complete", async () => {
  const h = travelRoleplayHarness();
  const types = ["ticket_purchase", "transfer_info", "airport_checkin", "airport_security"];
  const complete = type => {
    h.start(type);
    for (let turn = 0; turn < 3; turn++) h.reply(`Odpověď ${turn}`);
  };
  complete(types[0]);
  h.elements.studentSubmission.value = "Můj vlastní rozhovor.";
  const core = fs.readFileSync(path.join(__dirname, "b1-core.js"), "utf8");
  const setup = core.slice(core.indexOf("  const setupHomeworkCorrection ="), core.indexOf("  let familyPassageTest ="));
  const element = () => ({ classList: { add() {} }, setAttribute() {}, insertAdjacentElement() {} });
  let click, transactions = 0, sent = 0;
  const button = { ...element(), addEventListener(type, handler) { click = handler; } };
  const user = { uid: "student" };
  const auth = { currentUser: user, onAuthStateChanged(handler) { handler(user); } };
  const ref = {
    on(type, handler) { handler({ val: () => 2 }); return handler; },
    async transaction(update) {
      transactions++;
      return { committed: true, snapshot: { val: () => update(2) } };
    }
  };
  const firebase = { auth: () => auth, database: () => ({ ref: () => ref }) };
  const status = {};
  const context = {
    button, status, document: { createElement: element }, window: { firebase }, firebase,
    HOMEWORK_EMAIL: "teacher@example.test", sendHomework: async () => { sent++; },
    getText: () => h.elements.studentSubmission.value,
    canSend: () => {
      const event = { detail: { status }, prevented: false, preventDefault() { this.prevented = true; } };
      h.elements["tab-homework"].listeners["b1:homework-before-send"](event);
      return !event.prevented;
    },
    console
  };
  vm.runInNewContext(`${setup}\nsetupHomeworkCorrection(button, getText, status, "", canSend);`, context);
  await click();
  assert.equal(transactions, 0);
  assert.equal(sent, 0);
  assert.match(status.textContent, /čtyři různé rozhovory/);
  for (const type of types.slice(1)) complete(type);
  await click();
  assert.equal(transactions, 1);
  assert.equal(sent, 1);
});

test("travel experience reading questions are editable beside the articles and keep their answer keys when shuffled", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "4_cestovani", "4_Zazitek_z_cesty.html"), "utf8");
  const quiz = id => JSON.parse(html.match(new RegExp(`<script id="${id}" type="application/json">([\\s\\S]*?)</script>`))[1]);
  const questions = [quiz("quiz1Data"), quiz("quiz2Data")];
  assert.ok(html.indexOf('id="quiz1Data"') < html.indexOf('id="story2Container"'));
  assert.ok(html.indexOf('id="quiz2Data"') > html.indexOf('id="story2Container"'));
  assert.match(questions[0][1].q, /Kde se nacházela půjčovna kol/);
  const answers = questions.map(items => items.map(item => item.opts[item.ans]));
  assert.deepEqual(answers, [
    ["Pasu", "Vedle hotelu", "Bratr Lukáše"],
    ["{{Zapomněl|Zapomněla}} číslo letenky", "Na ploše vedle letadla", "Prohlídka památek"]
  ]);
  assert.match(html, /kolo v půjčovně <strong[^>]*>kol<\/strong> vedle <strong[^>]*>hotelu<\/strong>/);

  const source = html.slice(html.indexOf("    function renderQuizzes()"), html.indexOf("    function checkQuiz1Answer("));
  for (const male of [true, false]) {
    const containers = { quiz1Container: {}, quiz2Container: {} };
    const context = {
      QUIZ1_DATA: questions[0], QUIZ2_DATA: questions[1],
      document: { getElementById: id => containers[id] },
      B1Gender: { t: text => text.replace(/\{\{([^|]+)\|([^}]+)\}\}/g, (_, m, f) => male ? m : f) },
      Math: Object.assign(Object.create(Math), { random: () => 0 })
    };
    const rendered = vm.runInNewContext(`let renderedQuiz1Data = [], renderedQuiz2Data = [];\n${source}\nrenderQuizzes(); [renderedQuiz1Data, renderedQuiz2Data];`, context);
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < questions[i].length; j++) {
        assert.ok(containers[`quiz${i + 1}Container`].innerHTML.includes(questions[i][j].q));
        assert.equal(rendered[i][j].opts[rendered[i][j].ans], context.B1Gender.t(answers[i][j]));
      }
    }
  }
});

test("travel experience homework mounts the shared essay editor and submission controls", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "4_cestovani", "4_Zazitek_z_cesty.html"), "utf8");
  const configSource = html.match(/const ESSAY_HOMEWORK = (\{[\s\S]*?\n    \});/);
  const homework = vm.runInNewContext(`(${configSource[1]})`);
  const practice = html.slice(html.indexOf('<section id="tab-exC"'), html.indexOf("</section>", html.indexOf('<section id="tab-exC"')));
  const section = html.slice(html.indexOf('<section id="tab-homework"'), html.indexOf("</section>", html.indexOf('<section id="tab-homework"')));
  assert.ok(practice.includes('id="structuredEssayBuilder"'));
  assert.ok(!section.includes('id="structuredEssayBuilder"'));
  for (const id of ["structuredEssayReview", "structuredHomeworkStatus", "mailStructuredHomework", "copyStructuredHomework"]) {
    assert.ok(section.includes(`id="${id}"`), id);
  }
  const init = html.slice(html.indexOf("    window.onload = () => {"), html.indexOf("    };\n  </script>", html.indexOf("    window.onload = () => {")) + 6);
  let mounted;
  const document = { querySelectorAll: () => [] };
  const context = {
    window: {}, document, ESSAY_HOMEWORK: homework,
    renderVocab() {}, renderStory1() {}, renderStory2() {}, renderQuizzes() {}, renderExerciseB() {}, updateHomeworkPack() {},
    B1Gender: { onChange() {} },
    B1Lesson: { mountExA() {}, mountEssay: (config, root, options) => { mounted = { config, root, options }; } },
    B1LessonReview: { mountLegacyTravel() {} },
    B1Grammar: {}, localStorage: { getItem: () => null },
    VOCAB_DATA: [], EXA: [], SCENARIOS_EX_B: [], QUIZ1_DATA: [], QUIZ2_DATA: [],
    reviewModels: [], reviewGrammar: "", reviewPractice: "", startRolePlaySession() {}, renderStepByStepDialogue() {}
  };
  vm.runInNewContext(`${init}\nwindow.onload();`, context);
  assert.equal(mounted.config, homework);
  assert.equal(mounted.root, document);
  assert.equal(mounted.options.continueToHomework, true);
  assert.equal(homework.wordCount, "80–120");
  assert.equal(homework.sections.length, 4);
  assert.match(homework.prompt, /pět výrazů ve 2\. pádě/);
});

test("travel experience retains the lesson notes and vocabulary summary alongside the essay", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "4_cestovani", "4_Zazitek_z_cesty.html"), "utf8");
  const source = html.slice(html.indexOf("    function syncTeacherNotes("), html.indexOf("    async function copyHomeworkToClipboard("));
  const saved = new Map(), field = {}, first = { value: "Opravit předložku." }, second = {};
  const context = {
    VOCAB_DATA: [{ cz: "půjčovna kol", gen: "z půjčovny kol" }],
    localStorage: { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) },
    document: { querySelectorAll: () => [first, second], getElementById: () => field },
    first
  };
  vm.runInNewContext(`${source}\nsyncTeacherNotes(first);`, context);
  assert.equal(second.value, first.value);
  assert.match(field.value, /Opravit předložku/);
  assert.match(field.value, /půjčovna kol → z půjčovny kol/);
});
