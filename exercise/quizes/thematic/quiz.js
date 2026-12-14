const topicId = document.body.dataset.topic;
const selectionType = `topic_${topicId}`;
const levelNames = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const workspace = document.getElementById('inputWorkspace');
const feedback = document.getElementById('feedbackBox');
const nextButton = document.getElementById('nextBtn');
const score = QuizUI.createScore(document.getElementById('scoreCounter'));
let selectedLevel = 1;
let exerciseModeLevel = 1;
let successStreak = 0;
let errorStreak = 0;
let appGameMode = 'vocab';
let currentQuestion = null;
let isAnswered = false;

function speakCzech(text, event) {
    QuizUI.speakCzech(text, event);
}

function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const index = Math.floor(Math.random() * (i + 1));
        [result[i], result[index]] = [result[index], result[i]];
    }
    return result;
}

function wordsThroughLevel(level) {
    return Object.entries(window.TOPIC_DATABASE.levels)
        .filter(([number]) => Number(number) <= level)
        .flatMap(([, data]) => data.words);
}

function knownWordsThroughLevel(level) {
    return wordsThroughLevel(level).filter(word => window.isPracticeWordKnown(selectionType, word.id, false));
}

function selectStartingLevel(level, isMistakeRecall = false) {
    selectedLevel = level;
    document.getElementById('levelSelectStep').classList.add('hidden');
    document.getElementById('demoVocabStep').classList.remove('hidden');
    document.getElementById('mistakeWarningBanner').classList.toggle('hidden', !isMistakeRecall);
    const info = QuizUI.levelNames[level];
    document.getElementById('demoTitle').textContent = `${info.icon} ${levelNames[level - 1]} – ${info.name}`;
    renderCards();
}

function renderCards() {
    const grid = document.getElementById('demoCardsGrid');
    grid.replaceChildren();
    window.TOPIC_DATABASE.levels[selectedLevel].words.forEach(word => {
        const shared = window.TOPIC_WORD_METADATA.get(word.id);
        const reviewId = shared.verb ? `verb:${shared.verb}:image` : `${shared.czech} | ${shared.english.toLocaleLowerCase('en')}`;
        const card = QuizUI.createWordCard({
            type: selectionType, id: word.id, word: word.czech, translation: word.english,
            image: word.image, defaultKnown: false,
            reviewKey: `SHARED_VOCABULARY_DATABASE.entries[${reviewId}]`,
            onOpen: () => openWordDetails(word), onChange: updateStartPracticeButton
        });
        card.querySelector('img').alt = imageDescription(word);
        grid.appendChild(card);
    });
    QuizUI.sortKnownCards(grid);
    updateStartPracticeButton();
    window.refreshQuizReview?.();
}

function imageDescription(word) {
    return word.image.startsWith('https://')
        ? `Ilustrační fotografie: ${word.czech}`
        : `Piktogram nebo diagram: ${word.english}`;
}

function updateStartPracticeButton() {
    const hasWords = window.isPracticeSelectionsReady() && knownWordsThroughLevel(selectedLevel).length > 0;
    QuizUI.updateStartButton(hasWords, 'Vyberte alespoň jedno slovo');
}

function fillSentence(word, answer) {
    const value = word.sentence.startsWith('[___]')
        ? answer.charAt(0).toLocaleUpperCase('cs') + answer.slice(1)
        : answer;
    return word.sentence.replace('[___]', value);
}

function renderSharedForms(word) {
    const container = document.getElementById('modalWordForms');
    container.replaceChildren();
    const shared = window.TOPIC_WORD_METADATA.get(word.id);
    if (shared.noun) {
        const noun = window.CZECH_NOUN_DATA.thematic[shared.noun];
        const heading = document.createElement('h3');
        heading.className = 'text-sm font-bold text-amber-300 mt-3 mb-2';
        heading.textContent = 'Skloňování';
        const table = document.createElement('table');
        table.className = 'text-sm text-slate-200 w-full';
        const header = document.createElement('tr');
        ['Pád', 'Jednotné číslo', 'Množné číslo'].forEach(text => {
            const cell = document.createElement('th');
            cell.textContent = text;
            header.appendChild(cell);
        });
        table.appendChild(header);
        ['Nominativ', 'Genitiv', 'Dativ', 'Akuzativ', 'Vokativ', 'Lokál', 'Instrumentál'].forEach((name, index) => {
            const row = document.createElement('tr');
            [`${index + 1}. ${name}`, noun.singular === null ? '—' : noun.singular[index],
                noun.plural === null ? '—' : noun.plural[index]].forEach(text => {
                const cell = document.createElement('td');
                cell.className = 'p-1 border-t border-slate-700';
                cell.textContent = text;
                row.appendChild(cell);
            });
            table.appendChild(row);
        });
        container.append(heading, table);
        if (noun.note) {
            const note = document.createElement('p');
            note.className = 'text-xs text-slate-400 mt-2';
            note.textContent = noun.note;
            container.appendChild(note);
        }
        return;
    }
    if (!shared.verb) {
        const note = document.createElement('p');
        note.className = 'text-sm text-slate-400 mt-3';
        note.textContent = Object.values(window.CZECH_ADVERB_DATA.words).includes(shared)
            ? 'Příslovce – toto užití se neskloňuje.'
            : 'Úplná tabulka tvarů zatím chybí. Schválení překladu a obrázku neschvaluje chybějící tvary.';
        container.appendChild(note);
        return;
    }
    const data = window.CZECH_VERB_DATA;
    const entry = data.entries[shared.verb];

    function addSection(title, groups) {
        const heading = document.createElement('h3');
        heading.className = 'text-sm font-bold text-amber-300 mt-3 mb-2';
        heading.textContent = title;
        const columns = document.createElement('div');
        columns.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-200';
        groups.forEach(rows => {
            const column = document.createElement('div');
            column.className = 'space-y-2';
            rows.forEach(([label, text]) => {
                const row = document.createElement('div');
                const description = document.createElement('span');
                description.textContent = `${label}: ${text} `;
                const audio = document.createElement('button');
                audio.type = 'button';
                audio.textContent = '🔊';
                audio.setAttribute('aria-label', `Přehrát ${text}`);
                audio.addEventListener('click', event => QuizUI.speakCzech(text, event));
                row.append(description, audio);
                column.appendChild(row);
            });
            columns.appendChild(column);
        });
        container.append(heading, columns);
    }

    const past = entry.past;
    const pastRows = data.pastSubjects.map(subject => [
        `${subject.symbol} ${subject.label}`,
        [subject.pronoun, data.pastClitics(subject.aux, past.reflexive),
            past.forms[subject.number][subject.gender]].filter(Boolean).join(' ')
    ]);
    addSection('Minulý čas', [pastRows.slice(0, 7), pastRows.slice(7)]);

    const subjects = ['Já', 'Ty', 'On / ona / ono', 'My', 'Vy', 'Oni / ony / ona'];
    const reflexive = shared.verb.endsWith(' se') ? 'se' : '';
    for (const [tense, title] of [['present', 'Přítomný čas'], ['future', 'Budoucí čas']]) {
        if (!entry.present) continue;
        const rows = data.conjugation(shared.verb, tense, 'imperfective').map((forms, index) => [
            subjects[index],
            forms.map(form => [subjects[index], reflexive, form].filter(Boolean).join(' ')).join(' / ')
        ]);
        addSection(title, [rows.slice(0, 3), rows.slice(3)]);
    }
    if (entry.perfective) {
        const rows = data.conjugation(shared.verb, 'future', 'perfective').map((forms, index) => [
            subjects[index],
            forms.map(form => [subjects[index], reflexive, form].filter(Boolean).join(' ')).join(' / ')
        ]);
        addSection('Budoucí čas (dokonavý)', [rows.slice(0, 3), rows.slice(3)]);
    }
}

function openWordDetails(word) {
    document.getElementById('modalWordTitle').textContent = word.czech;
    document.getElementById('modalWordTranslation').textContent = word.english;
    const image = document.getElementById('modalWordImage');
    image.src = word.image;
    image.alt = imageDescription(word);
    const entries = window.TOPIC_SENTENCE_DATABASE.entries.filter(entry =>
        entry.level === selectedLevel && entry.wordId === word.id);
    renderSharedForms(word);
    QuizSentenceReview.render(document.getElementById('modalSentenceReview'), entries, 'TOPIC_SENTENCE_DATABASE');
    const shared = window.TOPIC_WORD_METADATA.get(word.id);
    if (shared.verb) {
        window.VocabularyReview.render(document.getElementById('modalSentenceReview'),
            window.VocabularyReview.verbEntries(shared.verb));
        document.getElementById('wordDetailsModal').showModal();
        return;
    }
    const section = document.createElement('fieldset');
    section.className = 'border border-slate-700 rounded-lg p-2 mt-4 text-sm text-slate-200';
    const sharedEntry = window.SHARED_VOCABULARY_DATABASE.entries.find(entry =>
        entry.czech === word.czech && entry.english === word.english);
    if (!sharedEntry) throw new Error(`Missing shared review item: ${word.czech}`);
    section.dataset.reviewKey = `SHARED_VOCABULARY_DATABASE.entries[${sharedEntry.id}]`;
    const label = document.createElement('legend');
    label.textContent = 'Sdílené slovíčko';
    const description = document.createElement('p');
    description.textContent = [
        'Sdílený překlad',
        'obrázek nebo ilustrace',
        word.sharedForms ? 'dostupné tvary' : 'tvary chybí'
    ].join(' · ');
    section.append(label, description);
    document.getElementById('modalSentenceReview').prepend(section);
    window.refreshQuizReview?.();
    document.getElementById('wordDetailsModal').showModal();
}

function setAppGameMode(mode) {
    appGameMode = mode;
    QuizUI.updateModeButtons(mode);
}

function showLevelSelection() {
    document.getElementById('gameScreen').classList.add('hidden');
    document.getElementById('demoModal').classList.remove('hidden');
    QuizUI.resetLevelSelection();
}

function startPractice() {
    if (!window.isPracticeSelectionsReady() || !knownWordsThroughLevel(selectedLevel).length) return;
    score.reset();
    successStreak = 0;
    errorStreak = 0;
    exerciseModeLevel = 1;
    currentQuestion = null;
    document.getElementById('demoModal').classList.add('hidden');
    document.getElementById('gameScreen').classList.remove('hidden');
    loadNextQuestion();
}

function pickWord() {
    const selected = knownWordsThroughLevel(selectedLevel);
    if (!selected.length) throw new Error(`No selected words for ${topicId}.`);
    const candidates = selected.length > 1 ? selected.filter(word => word.id !== currentQuestion?.word.id) : selected;
    const currentIds = new Set(window.TOPIC_DATABASE.levels[selectedLevel].words.map(word => word.id));
    const current = candidates.filter(word => currentIds.has(word.id));
    const earlier = candidates.filter(word => !currentIds.has(word.id));
    const pool = current.length && earlier.length ? (Math.random() < 0.5 ? current : earlier) : candidates;
    return pool[Math.floor(Math.random() * pool.length)];
}

function loadNextQuestion() {
    isAnswered = false;
    const word = pickWord();
    const answers = appGameMode === 'grammar' ? word.answers : [word.czech];
    currentQuestion = { word, answers };
    const accepted = new Set(answers.map(QuizUI.normalizeAnswer));
    const candidates = appGameMode === 'grammar'
        ? [word.czech, ...wordsThroughLevel(selectedLevel).flatMap(item => item.answers)]
        : wordsThroughLevel(selectedLevel).map(item => item.czech);
    const distractors = [...new Set(candidates)].filter(item => !accepted.has(QuizUI.normalizeAnswer(item)));
    if (!distractors.length) throw new Error(`Not enough answer choices for ${topicId} / ${word.id}.`);
    const options = shuffle([answers[0], ...shuffle(distractors).slice(0, 3)]);
    const incorrect = options.find(option => !accepted.has(QuizUI.normalizeAnswer(option)));

    QuizUI.resetFeedback(feedback, nextButton);
    workspace.replaceChildren();
    document.getElementById('levelName').textContent = `${levelNames[selectedLevel - 1]} · ${window.TOPIC_CONTENT.title} · ${appGameMode === 'grammar' ? 'Věty' : 'Slovíčka'} ${exerciseModeLevel}/4`;
    document.getElementById('streakCounter').textContent = `🔥 Série: ${successStreak}/5`;
    const image = document.getElementById('wordImage');
    image.src = word.image;
    image.alt = imageDescription(word);
    document.getElementById('questionInstruction').textContent = appGameMode === 'grammar' ? 'Doplňte správný tvar:' : 'Jak se řekne česky?';
    document.getElementById('englishPrompt').textContent = word.english;
    const hint = document.getElementById('stageHint');
    hint.textContent = appGameMode === 'grammar' ? word.czech : '';
    const panel = document.getElementById('sentencePanel');
    const display = document.getElementById('sentenceDisplay');
    panel.classList.toggle('hidden', appGameMode !== 'grammar' && exerciseModeLevel !== 3);
    display.textContent = appGameMode === 'grammar' ? word.sentence.replace('[___]', '___') : '';

    if (exerciseModeLevel === 1) {
        QuizUI.renderChoices(workspace, options, checkAnswer);
    } else if (exerciseModeLevel === 2) {
        const correct = Math.random() < 0.5;
        const shown = correct ? answers[0] : incorrect;
        if (appGameMode === 'grammar') display.textContent = fillSentence(word, shown);
        else hint.textContent = `Je správně: ${shown}?`;
        QuizUI.renderTrueFalse(workspace, value => handleAnswer(value === correct));
    } else if (exerciseModeLevel === 3) {
        const shown = appGameMode === 'grammar' ? fillSentence(word, incorrect) : incorrect;
        QuizUI.renderCorrection(workspace, shown, options, checkAnswer,
            appGameMode === 'grammar' ? 'Oprav chybu ve větě:' : 'Oprav chybný překlad:');
    } else {
        const { wrapper, input } = QuizUI.createTypingControls('Napište česky…', 'Zkontrolovat', true);
        input.autocomplete = 'off';
        input.setAttribute('aria-label', 'Odpověď česky');
        wrapper.addEventListener('submit', event => {
            event.preventDefault();
            const value = QuizUI.normalizeAnswer(input.value);
            if (appGameMode === 'grammar' && value === QuizUI.normalizeAnswer(word.czech) && !accepted.has(value)) {
                QuizUI.showFormRetry(input, 'Správné slovo, ale špatný tvar. Zkuste to znovu.');
                return;
            }
            checkAnswer(input.value);
        });
        workspace.appendChild(wrapper);
        input.focus();
    }
}

function checkAnswer(answer) {
    if (isAnswered || !answer.trim()) return;
    const normalized = QuizUI.normalizeAnswer(answer);
    handleAnswer(currentQuestion.answers.some(form => QuizUI.normalizeAnswer(form) === normalized));
}

function handleAnswer(correct) {
    if (isAnswered) return;
    isAnswered = true;
    score.record(correct);
    if (correct) {
        successStreak++;
        errorStreak = 0;
        if (successStreak >= 5) {
            successStreak = 0;
            exerciseModeLevel = Math.min(exerciseModeLevel + 1, 4);
        }
    } else {
        successStreak = 0;
        errorStreak++;
        if (exerciseModeLevel > 1) exerciseModeLevel--;
        else if (errorStreak >= 2) {
            errorStreak = 0;
            document.getElementById('gameScreen').classList.add('hidden');
            document.getElementById('demoModal').classList.remove('hidden');
            selectStartingLevel(selectedLevel, true);
        }
    }
    const explanation = appGameMode === 'grammar'
        ? currentQuestion.answers.map(answer => fillSentence(currentQuestion.word, answer)).join(' / ')
        : currentQuestion.answers[0];
    QuizUI.showFeedback(feedback, correct, `✖ Špatně. Správná odpověď: ${explanation}`);
    document.getElementById('streakCounter').textContent = `🔥 Série: ${successStreak}/5`;
    workspace.querySelectorAll('button, input').forEach(control => {
        control.disabled = true;
        control.classList.add('opacity-60');
    });
    QuizUI.showNextButton(nextButton, document.getElementById('demoModal').classList.contains('hidden'));
}

document.getElementById('pageHeading').textContent = `Procvičování: ${window.TOPIC_CONTENT.title}`;
document.getElementById('modeGrammarBtn').textContent = '🧠 Doplňování vět (Pokročilá)';
document.querySelector('footer span').firstChild.textContent = 'Ilustrační foto tématu z ';
document.getElementById('modeVocabBtn').addEventListener('click', () => setAppGameMode('vocab'));
document.getElementById('modeGrammarBtn').addEventListener('click', () => setAppGameMode('grammar'));
document.getElementById('backBtn').addEventListener('click', QuizUI.resetLevelSelection);
document.getElementById('startPracticeButton').addEventListener('click', startPractice);
document.getElementById('homeBtn').addEventListener('click', showLevelSelection);
document.getElementById('nextBtn').addEventListener('click', loadNextQuestion);
document.getElementById('closeDetailsBtn').addEventListener('click', () => document.getElementById('wordDetailsModal').close());
window.addEventListener('practiceSelectionsChanged', () => {
    document.getElementById('gameScreen').classList.add('hidden');
    document.getElementById('demoModal').classList.remove('hidden');
    if (!document.getElementById('demoVocabStep').classList.contains('hidden')) renderCards();
});
QuizUI.renderLevelCards(Object.keys(window.TOPIC_DATABASE.levels).map(Number), 'Žádné dostupné úrovně.', selectStartingLevel);
setAppGameMode(appGameMode);
window.topicQuizReady = true;
