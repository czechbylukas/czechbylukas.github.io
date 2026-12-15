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
    lesson
  };
  assert.throws(() => vm.runInNewContext(`${renderer}\nmountStructured(lesson);`, context), error => error === stopAfterMarkup);
  assert.doesNotMatch(app.innerHTML, /checkStructuredExBProgress|Zkontrolovat postup/);
  assert.doesNotMatch(app.innerHTML, /id="resetStructuredExB"/);
  assert.doesNotMatch(source, /get\("resetStructuredExB"\)/);
  assert.doesNotMatch(app.innerHTML, /id="checkStructuredQuiz"/);
  assert.match(app.innerHTML, /id="resetStructuredQuiz"/);
  assert.match(source, /genderText\(item\[3\]\)/);
  assert.ok(app.innerHTML.includes(lesson.modelInstructions));

  context.cfg.topic = "Stravování";
  context.lesson = { ...lesson, modelInstructions: undefined, markLabel: undefined };
  assert.throws(() => vm.runInNewContext("mountStructured(lesson);", context), error => error === stopAfterMarkup);
  const instruction = "Čti nahlas. Označ tvary ve 4. pádě. Potom odpověz na otázky ke čtení.";
  assert.ok(app.innerHTML.includes(instruction));
  assert.match(app.innerHTML, /instructions&quot;:&quot;Čti nahlas\. Označ tvary ve 4\. pádě/);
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
    getPassageTestReport: () => "", homeworkText: () => "Dnes nabízíme česnečku."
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
});
