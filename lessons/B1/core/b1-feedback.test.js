const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "b1-feedback.js"), "utf8");

function lessonHarness(initialValue = null, holdRead = false, currentUser = null) {
  let authChange;
  let stored = initialValue;
  let failWrite = false;
  let releaseRead;
  let listener;
  const radios = [1, 2, 3, 4, 5].map(value => ({ value: String(value), checked: false }));
  const filled = new Set();
  const comment = { value: "", setCustomValidity() {}, addEventListener() {}, focus() {} };
  const button = { disabled: false };
  const status = { textContent: "" };
  const form = {
    reset() { radios.forEach(radio => { radio.checked = false; }); comment.value = ""; },
    querySelector(selector) {
      if (selector.includes(":checked")) return radios.find(radio => radio.checked) || null;
      return radios.find(radio => selector.includes(`value="${radio.value}"`)) || null;
    },
    addEventListener(event, callback) { this[event] = callback; }
  };
  const section = {
    setAttribute() {},
    querySelector(selector) {
      return {
        form, textarea: comment, 'button[type="submit"]': button, '[role="status"]': status,
        ".b1-rating-panel": {}, "#b1-feedback-count": {},
        ".b1-rating-close": { addEventListener() {} }
      }[selector];
    },
    querySelectorAll() {
      return radios.map(radio => ({
        classList: { toggle(name, active) { if (active) filled.add(radio.value); else filled.delete(radio.value); } },
        querySelector: () => radio
      }));
    }
  };
  const database = () => ({
    ref(path) {
      return {
        on(event, callback) {
          listener = callback;
          const read = async () => {
            if (holdRead) await new Promise(resolve => { releaseRead = resolve; });
            callback({ val: () => stored });
          };
          read();
        },
        off() {},
        async set(value) {
          if (failWrite) throw new Error("permission denied");
          stored = { path, ...value };
        }
      };
    }
  });
  database.ServerValue = { TIMESTAMP: 123 };
  const firebase = {
    apps: [{}],
    auth: () => ({ currentUser, onAuthStateChanged(callback) { authChange = callback; } }),
    database
  };
  const window = {
    location: { href: "https://example.test/lessons/B1/12_zdravi/3_u_leka%C5%99e.html" },
    firebase
  };
  const document = {
    querySelector: selector => {
      assert.equal(selector, ".teacher-live-notes-dock");
      return { prepend(value) { assert.equal(value, section); } };
    },
    body: { classList: { add() {} } },
    createElement: () => section
  };
  vm.runInNewContext(source, { window, document, firebase, URL, console: { error() {} } });
  window.B1Feedback.mountLesson();
  return {
    feedback: window.B1Feedback, radios, filled, comment, button, status, form,
    login: user => authChange(user),
    saved: () => stored,
    receive: value => { stored = value; listener({ val: () => stored }); },
    failWrites: () => { failWrite = true; },
    releaseRead: () => releaseRead()
  };
}

test("lesson keys are stable for encoded URLs and safe for Firebase", () => {
  const h = lessonHarness();
  const plain = h.feedback.lessonKey("https://example.test/lessons/B1/12_zdravi/3_u_lekaře.html");
  const encoded = h.feedback.lessonKey("https://example.test/lessons/B1/12_zdravi/3_u_leka%C5%99e.html?x=1");
  assert.equal(plain, encoded);
  assert.doesNotMatch(plain, /[.#$[\]/]/);
  assert.equal(h.feedback.lessonKey("https://example.test/lessons/B1/B1_List_of_lessons.html"), null);
});

test("an already signed-in student immediately sees the saved filled stars", () => {
  const h = lessonHarness({ rating: 4, comment: "Uložená zpětná vazba" }, false, { uid: "student" });
  assert.deepEqual([...h.filled], ["1", "2", "3", "4"]);
  assert.equal(h.radios[3].checked, true);
  assert.match(h.status.textContent, /Lekce je dokončená/);
  h.login({ uid: "student" });
  assert.deepEqual([...h.filled], ["1", "2", "3", "4"]);
  h.receive({ rating: 2, comment: "Aktualizovaná zpětná vazba" });
  assert.deepEqual([...h.filled], ["1", "2"]);
});

test("students can edit a saved rating and failures are not reported as success", async () => {
  const h = lessonHarness({ rating: 2, comment: "Původní komentář" });
  h.login({ uid: "student", displayName: "Jana", email: "jana@example.test" });
  await new Promise(setImmediate);
  assert.equal(h.radios[1].checked, true);
  assert.equal(h.comment.value, "Původní komentář");
  h.radios[1].checked = false;
  h.radios[0].checked = true;
  h.comment.value = "Nový komentář";
  await h.form.submit({ preventDefault() {} });
  assert.equal(h.saved().rating, 1);
  assert.equal(h.saved().comment, "Nový komentář");
  assert.match(h.saved().path, /^users\/student\/b1_lesson_feedback\//);
  assert.match(h.status.textContent, /Děkujeme/);
  h.failWrites();
  await h.form.submit({ preventDefault() {} });
  assert.match(h.status.textContent, /nepodařilo uložit/);
  assert.equal(h.button.disabled, false);
  h.login(null);
  assert.equal(h.button.disabled, true);
  assert.equal(h.comment.value, "");
});

test("a delayed read does not restore another account's feedback after logout", async () => {
  const h = lessonHarness({ rating: 1, comment: "Soukromý komentář" }, true);
  h.login({ uid: "student", email: "student@example.test" });
  h.login(null);
  h.releaseRead();
  await new Promise(setImmediate);
  assert.equal(h.button.disabled, true);
  assert.equal(h.comment.value, "");
  assert.match(h.status.textContent, /přihlas/);
});

test("saving requires a valid star rating and ten non-whitespace characters", async () => {
  const h = lessonHarness();
  h.login({ uid: "student", email: "student@example.test" });
  await new Promise(setImmediate);
  h.radios[4].checked = true;
  h.comment.value = "12345 6789   ";
  await h.form.submit({ preventDefault() {} });
  assert.equal(h.saved(), null);
  assert.match(h.status.textContent, /alespoň 10/);
  h.comment.value = "12345 67890";
  await h.form.submit({ preventDefault() {} });
  assert.equal(h.saved().rating, 5);
  h.radios[4].value = "6";
  await h.form.submit({ preventDefault() {} });
  assert.match(h.status.textContent, /Vyber 1–5/);
});

test("the separate teacher dashboard excludes and restores ratings without changing feedback", async () => {
  const node = () => ({
    children: [], textContent: "", hidden: true,
    appendChild(child) { this.children.push(child); },
    replaceChildren() { this.children = []; },
    addEventListener(event, callback) { this[event] = callback; }
  });
  const elements = {
    "b1-feedback-dashboard": node(), "b1-dashboard-status": node(),
    "b1-dashboard-results": node(), "b1-dashboard-group": node()
  };
  elements["b1-dashboard-group"].value = "lesson";
  let authChange, listener;
  let currentUser = null;
  let failWrite = false;
  let confirmDelete = false;
  let reads = 0;
  const key = "1_rodina_a_osobni_zivot%2F1_Moje_rodina%2Ehtml";
  const entry = { rating: 4, comment: "Velmi dobrá lekce", name: "Student" };
  const users = { student: { b1_lesson_feedback: { [key]: entry }, b1_feedback_exclusions: {} } };
  const firebase = {
    apps: [{}],
    auth: () => ({ currentUser, onAuthStateChanged(callback) { authChange = callback; } }),
    database: () => ({
      ref(path) {
        return {
          on(event, callback) { assert.equal(path, "users"); reads++; listener = callback; callback({ val: () => users }); },
          off() {},
          async set(value) {
            assert.equal(path, `users/student/b1_feedback_exclusions/${key}`);
            if (failWrite) throw new Error("permission denied");
            users.student.b1_feedback_exclusions[key] = value;
            listener({ val: () => users });
          },
          async update(value) {
            assert.equal(path, "users/student");
            assert.deepEqual(Object.keys(value).sort(), [`b1_feedback_exclusions/${key}`, `b1_lesson_feedback/${key}`].sort());
            assert.ok(Object.values(value).every(item => item === null));
            if (failWrite) throw new Error("permission denied");
            delete users.student.b1_lesson_feedback[key];
            delete users.student.b1_feedback_exclusions[key];
            listener({ val: () => users });
          }
        };
      }
    })
  };
  const window = { location: { href: "https://example.test/lessons/B1/ratings.html" }, firebase, confirm: () => confirmDelete };
  const context = {
    window, firebase, URL, console: { error() {} },
    document: { getElementById: id => elements[id], createElement: node },
    fetch: async () => ({ ok: true, text: async () => "" }),
    DOMParser: class {
      parseFromString() {
        return { querySelectorAll: () => [
          ["1_Moje_rodina.html", "Moje rodina"],
          ["2_Osobni_zivot.html", "Osobní život"],
          ["10_Osobni_udaje_a_formular.html", "Osobní údaje a formulář"]
        ].map(([href, title]) => ({
          getAttribute: () => `1_rodina_a_osobni_zivot/${href}`,
          querySelector: () => ({ textContent: title })
        })) };
      }
    }
  };
  vm.runInNewContext(source, context);
  window.B1Feedback.mountDashboard();
  authChange({ uid: "student", email: "student@example.test" });
  assert.equal(reads, 0);
  assert.equal(elements["b1-feedback-dashboard"].hidden, true);
  currentUser = { uid: "teacher", email: "lukas@hackczech.com" };
  authChange(currentUser);
  await new Promise(setImmediate);
  const rows = () => elements["b1-dashboard-results"].children[0].children[0].children[1].children;
  const toggle = () => rows()[1].children[4].children[0];
  const remove = () => rows()[1].children[4].children[1];
  assert.equal(elements["b1-feedback-dashboard"].hidden, false);
  assert.match(elements["b1-dashboard-status"].textContent, /hodnocení: 1/);
  assert.match(rows()[0].children[0].textContent, /Okruh 1 · Lekce 1: Moje rodina/);
  elements["b1-dashboard-group"].value = "student";
  elements["b1-dashboard-group"].change();
  assert.match(rows()[1].children[0].textContent, /Okruh 1 · Lekce 1: Moje rodina/);
  await toggle().click();
  assert.equal(users.student.b1_feedback_exclusions[key], true);
  assert.match(elements["b1-dashboard-status"].textContent, /hodnocení: 0\. Vyřazená: 1/);
  assert.equal(toggle().textContent, "Znovu započítat");
  assert.equal(users.student.b1_lesson_feedback[key], entry);
  await toggle().click();
  assert.equal(users.student.b1_feedback_exclusions[key], false);
  assert.match(elements["b1-dashboard-status"].textContent, /hodnocení: 1/);
  failWrite = true;
  await toggle().click();
  assert.match(elements["b1-dashboard-status"].textContent, /nepodařilo uložit/);
  assert.equal(users.student.b1_feedback_exclusions[key], false);
  elements["b1-dashboard-group"].value = "lesson";
  users.student.b1_lesson_feedback["1_rodina_a_osobni_zivot%2F2_Osobni_zivot%2Ehtml"] = { rating: 2 };
  users.student.b1_lesson_feedback["1_rodina_a_osobni_zivot%2F10_Osobni_udaje_a_formular%2Ehtml"] = { rating: 5 };
  listener({ val: () => users });
  assert.deepEqual(rows().filter(row => row.className === "b1-ratings-group").map(row => row.children[0].textContent.match(/Lekce (\d+):/)[1]), ["1", "2", "10"]);
  await remove().click();
  assert.equal(users.student.b1_lesson_feedback[key], entry, "Cancelled deletion keeps feedback");
  confirmDelete = true;
  await remove().click();
  assert.match(elements["b1-dashboard-status"].textContent, /nepodařilo smazat/);
  assert.equal(users.student.b1_lesson_feedback[key], entry, "Failed deletion keeps feedback");
  failWrite = false;
  await remove().click();
  assert.equal(users.student.b1_lesson_feedback[key], undefined);
  assert.equal(users.student.b1_feedback_exclusions[key], undefined);
  assert.equal(Object.keys(users.student.b1_lesson_feedback).length, 2);
  currentUser = null;
  authChange(null);
  assert.equal(elements["b1-feedback-dashboard"].hidden, true);
  assert.equal(elements["b1-dashboard-results"].children.length, 0);
});

test("the overview shows only a teacher link and keeps excluded lessons completed", () => {
  let authChange;
  const paths = [];
  const status = {};
  const link = { hidden: true };
  const card = {
    href: "https://example.test/lessons/B1/1_rodina_a_osobni_zivot/1_Moje_rodina.html",
    classList: { add() { card.completed = true; }, remove() { card.completed = false; } },
    closest: () => ({ dataset: { topicPanel: "1" } }),
    querySelector: selector => selector === "h4" ? { textContent: "Moje rodina" } : null,
    appendChild() {}
  };
  const firebase = {
    apps: [{}], auth: () => ({ onAuthStateChanged(callback) { authChange = callback; } }),
    database: () => ({
      ref(path) {
        paths.push(path);
        return {
          off() {},
          on(event, callback) {
            callback({ val: () => ({ "1_rodina_a_osobni_zivot%2F1_Moje_rodina%2Ehtml": { rating: 3 } }) });
          }
        };
      }
    })
  };
  const window = { location: { href: "https://example.test/lessons/B1/B1_List_of_lessons.html" }, firebase };
  vm.runInNewContext(source, {
    window, firebase, URL, console: { error() {} },
    document: {
      getElementById: id => id === "b1-progress-status" ? status : link,
      querySelectorAll: selector => selector === "[data-open-topic]" ? [] : [card],
      createElement: () => ({})
    }
  });
  window.B1Feedback.mountOverview();
  authChange({ uid: "student", email: "student@example.test" });
  assert.equal(link.hidden, true);
  assert.equal(card.completed, true);
  authChange({ uid: "teacher", email: "lukas@hackczech.com" });
  assert.equal(link.hidden, false);
  assert.ok(paths.every(path => path !== "users"), "Overview must not fetch the teacher dashboard");
  authChange(null);
  assert.equal(link.hidden, true);
  assert.equal(card.completed, false);
});

test("a topic turns green only when all its listed lessons have saved ratings", () => {
  const element = dataset => {
    const classes = new Set();
    const children = [];
    return {
      dataset, classes, children,
      classList: {
        add: name => classes.add(name), remove: name => classes.delete(name),
        toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); }
      },
      querySelector: selector => children.find(child => selector === `.${child.className}`) || null,
      appendChild(child) { children.push(child); child.remove = () => children.splice(children.indexOf(child), 1); }
    };
  };
  const topic = element({ openTopic: "1" });
  const emptyTopic = element({ openTopic: "2" });
  const cards = [1, 2].map(number => ({
    ...element({}),
    href: `https://example.test/lessons/B1/1_topic/${number}_lesson.html`,
    closest: () => ({ dataset: { topicPanel: "1" } })
  }));
  let authChange, receive;
  const firebase = {
    apps: [{}],
    auth: () => ({ onAuthStateChanged(callback) { authChange = callback; } }),
    database: () => ({ ref: () => ({ off() {}, on(event, callback) { receive = data => callback({ val: () => data }); } }) })
  };
  const window = { location: { href: "https://example.test/lessons/B1/B1_List_of_lessons.html" }, firebase };
  vm.runInNewContext(source, {
    window, firebase, URL, console: { error() {} },
    document: {
      getElementById: () => ({}),
      querySelectorAll: selector => selector === "[data-open-topic]" ? [topic, emptyTopic] : cards,
      createElement: () => ({})
    }
  });
  window.B1Feedback.mountOverview();
  authChange({ uid: "student" });
  const first = "1_topic%2F1_lesson%2Ehtml", second = "1_topic%2F2_lesson%2Ehtml";
  receive({ [first]: { rating: 5 }, [second]: { rating: 0 } });
  assert.equal(topic.classes.has("b1-topic-completed"), false);
  assert.match(topic.children[0].textContent, /1\/2/);
  receive({ [first]: { rating: 5 }, [second]: { rating: 1 } });
  assert.equal(topic.classes.has("b1-topic-completed"), true);
  assert.match(topic.children[0].textContent, /2\/2/);
  assert.equal(emptyTopic.classes.has("b1-topic-completed"), false);
  receive({ [first]: { rating: 5 } });
  assert.equal(topic.classes.has("b1-topic-completed"), false);
  assert.match(topic.children[0].textContent, /1\/2/);
  authChange(null);
  assert.equal(topic.children.length, 0);
});
