// Shared logic for B1 grammar topic pages.
// A topic page sets <body data-topic="..."> (the id from topics.js) and imports initTopicPage().
import { topics } from "./topics.js";
import { sentences } from "./sentences.js";
import { startMultipleChoice, startFillGap } from "./games.js";

export function loadLayout() {
    fetch("/sidebar/sidebar.html")
        .then(res => res.text())
        .then(html => { document.getElementById("sidebar-placeholder").innerHTML = html; });

    fetch("/footer.html")
        .then(res => res.text())
        .then(html => { document.getElementById("footer-placeholder").innerHTML = html; });
}

// Inline hover hints (<span class="tr-text" onmouseover="showT('...')">) used by lesson text.
export function installTranslationHints() {
    window.showT = (text) => {
        const bridge = document.getElementById("translation-bridge");
        bridge.innerText = text;
        bridge.classList.add("visible");
    };
    window.hideT = () => document.getElementById("translation-bridge").classList.remove("visible");
}

// Builds game questions for one topic from the master sentence database.
// Distractors never include another topic's correct answer for the same sentence.
export function buildQuestions(topicId) {
    return sentences
        .filter(s => s.answers[topicId])
        .map(s => {
            const correct = s.answers[topicId];
            const otherAnswers = Object.entries(s.answers)
                .filter(([key]) => key !== topicId)
                .flatMap(([, values]) => values);
            const distractors = s.forms.filter(f => !correct.includes(f) && !otherAnswers.includes(f));

            return {
                text: s.text,
                infinitiv: s.hint,
                answers: correct,
                forms: [correct[0], ...distractors].slice(0, 4)
            };
        });
}

// Match game: click a left card, then its right partner.
export function startPairsGame(pairs) {
    const container = document.getElementById("game");
    if (!pairs || pairs.length === 0) {
        container.innerHTML = "<p>Pro toto téma zatím nejsou dvojice.</p>";
        return;
    }

    const shuffle = list => [...list].sort(() => Math.random() - 0.5);
    const leftItems = shuffle(pairs.map((p, i) => ({ id: i, text: p.left })));
    const rightItems = shuffle(pairs.map((p, i) => ({ id: i, text: p.right })));

    container.innerHTML = `
        <h3>Spojte dvojice</h3>
        <div class="match-grid">
            <div class="match-col" id="match-left"></div>
            <div class="match-col" id="match-right"></div>
        </div>
        <p id="result" style="margin-top:20px; font-weight:bold;"></p>
    `;

    const leftCol = document.getElementById("match-left");
    const rightCol = document.getElementById("match-right");
    const result = document.getElementById("result");
    let selected = null;

    function makeBox(item) {
        const div = document.createElement("div");
        div.className = "match-box";
        div.textContent = item.text;
        div.dataset.id = item.id;
        div.dataset.matched = "false";
        return div;
    }

    leftItems.forEach(item => {
        const box = makeBox(item);
        box.onclick = () => pick(box, "left");
        leftCol.appendChild(box);
    });
    rightItems.forEach(item => {
        const box = makeBox(item);
        box.onclick = () => pick(box, "right");
        rightCol.appendChild(box);
    });

    function pick(box, side) {
        if (box.dataset.matched === "true") return;
        if (!selected) {
            selected = { box, side };
            box.classList.add("selected");
            return;
        }
        if (selected.box === box) {
            box.classList.remove("selected");
            selected = null;
            return;
        }
        if (selected.side === side) {
            selected.box.classList.remove("selected");
            selected = { box, side };
            box.classList.add("selected");
            return;
        }
        check(selected.box, box);
        selected = null;
    }

    function check(first, second) {
        first.classList.remove("selected");
        const correct = first.dataset.id === second.dataset.id;
        if (correct) {
            [first, second].forEach(el => {
                el.dataset.matched = "true";
                el.classList.add("matched");
            });
            if (document.querySelectorAll('.match-box[data-matched="false"]').length === 0) {
                result.textContent = "🎉 Vše správně spojeno!";
            }
        } else {
            [first, second].forEach(el => el.classList.add("wrong"));
            setTimeout(() => [first, second].forEach(el => el.classList.remove("wrong")), 800);
        }
    }
}

export function initTopicPage() {
    const topicId = document.body.dataset.topic;
    const topic = topics.find(t => t.id === topicId);
    const state = { questions: buildQuestions(topicId), data: [] };

    loadLayout();
    installTranslationHints();

    const gameSection = document.getElementById("game-section");

    function launch(startGame) {
        gameSection.style.display = "block";
        document.getElementById("game").innerHTML = "";
        startGame();
        gameSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    document.getElementById("btn-match").onclick = () => launch(() => startPairsGame(topic.pairs));
    document.getElementById("btn-mc").onclick = () => launch(() => startMultipleChoice(state));
    document.getElementById("btn-fill").onclick = () => launch(() => startFillGap(state));
}
