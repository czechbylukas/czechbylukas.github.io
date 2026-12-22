(() => {
  const KEY = "b1:work:1:roleplays";

  const mount = (config, rootId) => {
    const app = document.getElementById(rootId);
    if (!app || !config || !Number.isInteger(config.required) || config.required < 1 ||
        !Array.isArray(config.scenarios) || config.scenarios.length < config.required ||
        new Set(config.scenarios.map(scenario => scenario.id)).size !== config.scenarios.length ||
        config.scenarios.some(scenario => !scenario.id || !scenario.title || !scenario.closing ||
          !Array.isArray(scenario.turns) || !scenario.turns.length ||
          scenario.turns.some(turn => !turn.question || !turn.task || !turn.hint))) {
      throw new Error("Rozhovory se nepodařilo načíst: neplatné zadání.");
    }

    const practice = app.querySelector("#tab-practice");
    const homework = app.querySelector("#tab-homework");
    const oldNext = app.querySelector("#structuredMenuHomework");
    const sendHomework = app.querySelector("#mailStructuredHomework");
    const requirement = app.querySelector("#structuredRoleplayRequirement");
    if (!practice || !homework || !oldNext || !sendHomework || !requirement) throw new Error("Rozhovory se nepodařilo připojit k lekci.");
    oldNext.hidden = true;

    const node = (tag, text, className) => {
      const element = document.createElement(tag);
      if (text) element.textContent = text;
      if (className) element.className = className;
      return element;
    };
    const section = node("section", "", "glass-card space-y-4 rounded-2xl p-5");
    const title = node("h3", "4. Rozhovory o práci", "text-xl font-bold text-sky-200");
    const instructions = node("p", "Vyber si situaci a napiš vlastní odpovědi. Dokonči čtyři různé rozhovory. Po každém si vyber další.", "text-slate-300");
    const explanation = node("p", "Otázky jsou předem připravené. Simulace tvým odpovědím nerozumí a nekontroluje je.", "text-sm text-slate-400");
    const progress = node("p", "", "font-semibold text-sky-200");
    const status = node("p", "Rozhovory se ukládají jen v tomto prohlížeči.", "text-sm text-slate-400");
    status.setAttribute("aria-live", "polite");
    const output = node("div", "", "space-y-4");
    const next = node("button", "Pokračovat na domácí úkol →", "rounded-lg bg-sky-700 px-4 py-2 font-bold text-white hover:bg-sky-600");
    next.type = "button";
    next.addEventListener("click", () => window.switchTab("tab-homework"));
    const reset = node("button", "Začít rozhovory znovu", "ml-2 rounded-lg bg-slate-800 px-4 py-2");
    reset.type = "button";
    reset.addEventListener("click", () => {
      if (!confirm("Začít všechny rozhovory znovu? Dosavadní odpovědi se smažou. Profil a domácí úkol zůstanou zachované.")) return;
      state = { completed: [], active: null };
      save();
      render();
    });
    section.append(title, instructions, explanation, progress, status, output, next, reset);
    practice.appendChild(section);

    const byId = id => config.scenarios.find(scenario => scenario.id === id);
    let state = { completed: [], active: null };
    let loadFailed = false;
    const validAnswers = (answers, scenario, finished) => Array.isArray(answers) &&
      (finished ? answers.length === scenario.turns.length : answers.length < scenario.turns.length) &&
      answers.every(answer => typeof answer === "string" && answer.trim());
    try {
      const saved = localStorage.getItem(KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (!parsed || !Array.isArray(parsed.completed) ||
            parsed.completed.some(item => !item || !byId(item.id) || !validAnswers(item.answers, byId(item.id), true)) ||
            new Set(parsed.completed.map(item => item.id)).size !== parsed.completed.length ||
            (parsed.active !== null && (!parsed.active || !byId(parsed.active.id) ||
              parsed.completed.some(item => item.id === parsed.active.id) ||
              !validAnswers(parsed.active.answers, byId(parsed.active.id), false) ||
              typeof parsed.active.draft !== "string"))) throw new Error("Neplatná uložená data rozhovorů.");
        state = parsed;
      }
    } catch (error) {
      loadFailed = true;
      status.textContent = "Uložené rozhovory se nepodařilo načíst. Nové odpovědi se neuloží; před zavřením stránky si je zkopíruj.";
      status.className = "text-sm text-red-300";
      console.error("Uložené rozhovory se nepodařilo načíst.", error);
    }
    const save = () => {
      if (loadFailed) {
        status.textContent = "Rozhovory se neukládají, protože se nepodařilo načíst uložená data. Před zavřením stránky si je zkopíruj.";
        status.className = "text-sm text-red-300";
        return;
      }
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
        status.textContent = "Rozhovory se automaticky ukládají jen v tomto prohlížeči.";
        status.className = "text-sm text-slate-400";
      } catch (error) {
        status.textContent = "Rozhovory se nepodařilo uložit. Před zavřením stránky si je zkopíruj.";
        status.className = "text-sm text-red-300";
        console.error("Rozhovory se nepodařilo uložit.", error);
      }
    };
    const message = (parent, speaker, text, student) => {
      const card = node("div", "", `rounded-xl border p-4 ${student ? "border-sky-800 bg-sky-950/30" : "border-indigo-800 bg-indigo-950/30"}`);
      card.append(node("strong", speaker, student ? "text-sky-300" : "text-indigo-300"),
        node("p", text, "mt-1 whitespace-pre-wrap text-slate-100"));
      parent.appendChild(card);
    };
    const renderConversation = (conversation, complete) => {
      const scenario = byId(conversation.id);
      const block = node("section", "", "space-y-3 rounded-xl border border-slate-700 p-4");
      block.appendChild(node("h4", scenario.title, "font-bold text-sky-200"));
      scenario.turns.forEach((turn, index) => {
        if (index > conversation.answers.length) return;
        message(block, "Tazatel", turn.question, false);
        if (index < conversation.answers.length) message(block, "Ty", conversation.answers[index], true);
      });
      if (complete) {
        message(block, "Tazatel", scenario.closing, false);
      } else {
        const turn = scenario.turns[conversation.answers.length];
        const label = node("label", `${conversation.answers.length + 1}/${scenario.turns.length}: ${turn.task}`, "block font-bold");
        label.htmlFor = "workRoleplayReply";
        const hint = node("details", "", "text-sm text-slate-300");
        hint.append(node("summary", "Nápověda", "cursor-pointer text-sky-300"), node("p", turn.hint, "mt-2"));
        const input = node("textarea", "", "w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-slate-100");
        input.id = "workRoleplayReply";
        input.rows = 3;
        input.placeholder = "Napiš vlastní odpověď…";
        input.value = conversation.draft;
        input.addEventListener("input", () => { conversation.draft = input.value; save(); });
        const send = node("button", "Odeslat odpověď", "rounded-lg bg-indigo-700 px-4 py-2 font-bold");
        send.type = "button";
        send.addEventListener("click", () => {
          const answer = input.value.trim();
          if (!answer) {
            status.textContent = "Nejdřív napiš odpověď.";
            status.className = "text-sm text-amber-300";
            input.focus();
            return;
          }
          conversation.answers.push(answer);
          conversation.draft = "";
          if (conversation.answers.length === scenario.turns.length) {
            state.completed.push({ id: conversation.id, answers: conversation.answers });
            state.active = null;
          }
          save();
          render();
          const reply = app.querySelector("#workRoleplayReply");
          if (reply) reply.focus();
        });
        const cancel = node("button", "Zrušit rozepsaný rozhovor", "ml-2 rounded-lg bg-slate-800 px-4 py-2");
        cancel.type = "button";
        cancel.addEventListener("click", () => {
          if ((conversation.answers.length || conversation.draft.trim()) &&
              !confirm("Zrušit rozepsaný rozhovor? Jeho odpovědi se smažou.")) return;
          state.active = null;
          save();
          render();
        });
        block.append(label, hint, input, send, cancel);
      }
      output.appendChild(block);
    };
    function render() {
      output.replaceChildren();
      progress.textContent = state.completed.length > config.required
        ? `Dokončeno ${state.completed.length} rozhovorů.`
        : `Dokončeno ${state.completed.length} ze ${config.required} rozhovorů.`;
      next.hidden = state.completed.length < config.required;
      reset.hidden = !state.completed.length && !state.active;
      sendHomework.hidden = state.completed.length < config.required;
      requirement.hidden = state.completed.length >= config.required;
      requirement.textContent = `Pro odeslání domácího úkolu dokonči ${config.required} rozhovory na kartě 4. ${progress.textContent}`;
      state.completed.forEach(conversation => renderConversation(conversation, true));
      if (state.active) {
        renderConversation(state.active, false);
        return;
      }
      if (state.completed.length >= config.required) {
        output.appendChild(node("p", "Rozhovory jsou dokončené. Pokračuj na domácí úkol.", "text-emerald-300"));
        return;
      }
      const remaining = config.scenarios.filter(scenario => !state.completed.some(item => item.id === scenario.id));
      if (!remaining.length) {
        output.appendChild(node("p", "Všechny rozhovory jsou dokončené.", "text-emerald-300"));
        return;
      }
      const label = node("label", "Vyber další situaci", "block font-bold");
      label.htmlFor = "workRoleplayChoice";
      const select = node("select", "", "w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-slate-100");
      select.id = "workRoleplayChoice";
      const placeholder = node("option", "Vyber situaci…");
      placeholder.value = "";
      select.appendChild(placeholder);
      remaining.forEach(scenario => {
        const option = node("option", scenario.title);
        option.value = scenario.id;
        select.appendChild(option);
      });
      const start = node("button", "Začít rozhovor", "rounded-lg bg-indigo-700 px-4 py-2 font-bold");
      start.type = "button";
      start.addEventListener("click", () => {
        if (!remaining.some(scenario => scenario.id === select.value)) {
          status.textContent = "Nejdřív vyber situaci.";
          status.className = "text-sm text-amber-300";
          select.focus();
          return;
        }
        state.active = { id: select.value, answers: [], draft: "" };
        save();
        render();
        const reply = app.querySelector("#workRoleplayReply");
        if (reply) reply.focus();
      });
      output.append(label, select, start);
    }
    homework.addEventListener("b1:homework-before-send", event => {
      event.detail.checked = true;
      if (state.completed.length >= config.required) return;
      event.preventDefault();
      const warning = `Nejdřív dokonči ${config.required} různé rozhovory na kartě 4.`;
      event.detail.status.textContent = warning;
      event.detail.status.className = "text-sm text-red-300";
      status.textContent = warning;
      status.className = "text-sm text-amber-300";
      window.switchTab("tab-practice");
    });
    render();
  };
  window.B1WorkRoleplay = { mount };
})();
