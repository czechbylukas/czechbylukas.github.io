const colourCases = window.CZECH_ADJECTIVE_DATA.cases;
const colourGenders = window.CZECH_ADJECTIVE_DATA.genders;
const colourSuffixes = [...new Set(colourCases.flatMap(row => row.examples.map(example => example[0])))];
const colourWorkspace = document.getElementById('inputWorkspace');
const colourFeedback = document.getElementById('feedbackBox');
const colourNext = document.getElementById('nextBtn');
const colourScore = QuizUI.createScore(document.getElementById('scoreCounter'));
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

function colourForm(colour, suffix) {
    return window.CZECH_ADJECTIVE_DATA.form(colour, suffix);
}

window.COLOUR_SENTENCE_DATABASE = {
    entries: Object.values(window.COLOUR_DATABASE.levels).flatMap(level => level.colours.flatMap(colour =>
        colourCases.flatMap((row, caseIndex) => row.examples.map(([suffix, template], gender) => ({
            id: `${colour.id}:${caseIndex}:${gender}`,
            colourId: colour.id,
            label: `${row.name} · ${colourGenders[gender]}`,
            template,
            answer: colourForm(colour, suffix),
            examples: [template.replace('[___]', colourForm(colour, suffix))]
        })))
    ))
};

function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const index = Math.floor(Math.random() * (i + 1));
        [result[i], result[index]] = [result[index], result[i]];
    }
    return result;
}

function coloursThroughLevel(level) {
    return Object.entries(window.COLOUR_DATABASE.levels)
        .filter(([number]) => Number(number) <= level)
        .flatMap(([, data]) => data.colours);
}

function knownColoursThroughLevel(level) {
    return coloursThroughLevel(level).filter(colour => window.isPracticeWordKnown('colour', colour.id, false));
}

function selectStartingLevel(level, isMistakeRecall = false) {
    selectedLevel = level;
    const data = window.COLOUR_DATABASE.levels[level];
    document.getElementById('levelSelectStep').classList.add('hidden');
    document.getElementById('demoVocabStep').classList.remove('hidden');
    document.getElementById('mistakeWarningBanner').classList.toggle('hidden', !isMistakeRecall);
    document.getElementById('demoTitle').textContent = `${data.icon} ${data.name}`;
    renderColourCards();
}

function renderColourCards() {
    const grid = document.getElementById('demoCardsGrid');
    grid.replaceChildren();
    window.COLOUR_DATABASE.levels[selectedLevel].colours.forEach(colour => {
        grid.appendChild(QuizUI.createWordCard({
            type: 'colour', id: colour.id, word: colour.czech, translation: colour.english,
            image: window.colourSwatch(colour), defaultKnown: false,
            reviewKey: `SHARED_VOCABULARY_DATABASE.entries[adjective:${colour.id}:image]`,
            onOpen: () => openColourDetails(colour), onChange: updateStartPracticeButton
        }));
    });
    QuizUI.sortKnownCards(grid);
    updateStartPracticeButton();
    window.refreshQuizReview?.();
}

function updateStartPracticeButton() {
    const hasWords = window.isPracticeSelectionsReady() && knownColoursThroughLevel(selectedLevel).length > 0;
    QuizUI.updateStartButton(hasWords, 'Vyberte alespoň jednu barvu');
}

function openColourDetails(colour) {
    document.getElementById('modalColourTitle').textContent = colour.czech;
    document.getElementById('modalColourTranslation').textContent = colour.english;
    const image = document.getElementById('modalColourImage');
    image.src = window.colourSwatch(colour);
    image.alt = colour.czech;
    const container = document.getElementById('modalColourForms');
    const table = document.createElement('table');
    table.className = 'w-full text-xs sm:text-sm text-left text-slate-300';
    const header = document.createElement('tr');
    ['Pád', 'Mužský neživ.', 'Ženský', 'Střední', 'Množné (muž. neživ.)'].forEach(text => {
        const cell = document.createElement('th');
        cell.className = 'p-2 text-slate-400';
        cell.textContent = text;
        header.appendChild(cell);
    });
    table.appendChild(header);
    colourCases.forEach(row => {
        const tr = document.createElement('tr');
        [row.name, ...row.examples.map(([suffix]) => colourForm(colour, suffix))].forEach(text => {
            const cell = document.createElement('td');
            cell.className = 'p-2 border-t border-slate-700';
            cell.textContent = text;
            tr.appendChild(cell);
        });
        table.appendChild(tr);
    });
    container.replaceChildren(table);
    QuizSentenceReview.render(
        document.getElementById('modalSentenceReview'),
        window.COLOUR_SENTENCE_DATABASE.entries.filter(entry => entry.colourId === colour.id),
        'COLOUR_SENTENCE_DATABASE'
    );
    VocabularyReview.render(document.getElementById('modalSentenceReview'),
        VocabularyReview.colourEntries(colour));
    document.getElementById('colourDetailsModal').showModal();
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
    if (!window.isPracticeSelectionsReady() || !knownColoursThroughLevel(selectedLevel).length) return;
    colourScore.reset();
    successStreak = 0;
    errorStreak = 0;
    exerciseModeLevel = 1;
    currentQuestion = null;
    document.getElementById('demoModal').classList.add('hidden');
    document.getElementById('gameScreen').classList.remove('hidden');
    loadNextQuestion();
}

function pickColour() {
    const selected = knownColoursThroughLevel(selectedLevel);
    if (!selected.length) throw new Error('No selected colours are available.');
    const candidates = selected.length > 1 ? selected.filter(colour => colour.id !== currentQuestion?.colour.id) : selected;
    const currentIds = new Set(window.COLOUR_DATABASE.levels[selectedLevel].colours.map(colour => colour.id));
    const current = candidates.filter(colour => currentIds.has(colour.id));
    const earlier = candidates.filter(colour => !currentIds.has(colour.id));
    const pool = current.length && earlier.length ? (Math.random() < 0.5 ? current : earlier) : candidates;
    return pool[Math.floor(Math.random() * pool.length)];
}

function loadNextQuestion() {
    isAnswered = false;
    const colour = pickColour();
    const row = colourCases[Math.floor(Math.random() * colourCases.length)];
    const gender = Math.floor(Math.random() * colourGenders.length);
    const [suffix, template] = row.examples[gender];
    const answer = appGameMode === 'grammar' ? colourForm(colour, suffix) : colour.czech;
    currentQuestion = { colour, row, gender, template, answer };
    const distractors = appGameMode === 'grammar'
        ? colourSuffixes.map(ending => colourForm(colour, ending))
        : coloursThroughLevel(selectedLevel).map(item => item.czech);
    const options = shuffle([answer, ...shuffle([...new Set(distractors)].filter(item => item !== answer)).slice(0, 3)]);
    const incorrect = options.find(option => option !== answer);
    if (!incorrect) throw new Error('Not enough colour answers to create this exercise.');

    QuizUI.resetFeedback(colourFeedback, colourNext);
    colourWorkspace.replaceChildren();
    const level = window.COLOUR_DATABASE.levels[selectedLevel];
    document.getElementById('levelName').textContent = `${level.name} · ${appGameMode === 'grammar' ? 'Skloňování' : 'Slovíčka'} ${exerciseModeLevel}/4`;
    document.getElementById('streakCounter').textContent = `🔥 Série: ${successStreak}/5`;
    const image = document.getElementById('colourImage');
    image.src = window.colourSwatch(colour);
    image.alt = colour.english;
    document.getElementById('questionInstruction').textContent = appGameMode === 'grammar' ? 'Doplňte správný tvar barvy:' : 'Jak se řekne česky?';
    document.getElementById('englishPrompt').textContent = colour.english;
    const hint = document.getElementById('stageHint');
    hint.textContent = appGameMode === 'grammar' ? `${row.name} · ${colourGenders[gender]}` : '';
    const sentencePanel = document.getElementById('sentencePanel');
    const sentence = document.getElementById('sentenceDisplay');
    sentencePanel.classList.toggle('hidden', appGameMode !== 'grammar' && exerciseModeLevel !== 3);
    sentence.textContent = appGameMode === 'grammar' ? template.replace('[___]', '___') : '';

    if (exerciseModeLevel === 1) {
        QuizUI.renderChoices(colourWorkspace, options, checkColourAnswer);
    } else if (exerciseModeLevel === 2) {
        const correct = Math.random() < 0.5;
        const shown = correct ? answer : incorrect;
        if (appGameMode === 'grammar') sentence.textContent = template.replace('[___]', shown);
        else hint.textContent = `Je správně: ${shown}?`;
        QuizUI.renderTrueFalse(colourWorkspace, value => handleColourAnswer(value === correct));
    } else if (exerciseModeLevel === 3) {
        const shown = appGameMode === 'grammar' ? template.replace('[___]', incorrect) : incorrect;
        QuizUI.renderCorrection(colourWorkspace, shown, options, checkColourAnswer,
            appGameMode === 'grammar' ? 'Oprav chybu ve spojení:' : 'Oprav chybný překlad:');
    } else {
        const { wrapper, input } = QuizUI.createTypingControls('Napište česky…', 'Zkontrolovat', true);
        input.autocomplete = 'off';
        input.setAttribute('aria-label', 'Barva česky');
        wrapper.addEventListener('submit', event => {
            event.preventDefault();
            if (appGameMode === 'grammar' && QuizUI.normalizeAnswer(input.value) === QuizUI.normalizeAnswer(colour.czech)
                && QuizUI.normalizeAnswer(colour.czech) !== QuizUI.normalizeAnswer(answer)) {
                QuizUI.showFormRetry(input, 'Správná barva, ale špatný tvar. Zkuste to znovu.');
                return;
            }
            checkColourAnswer(input.value);
        });
        colourWorkspace.appendChild(wrapper);
        input.focus();
    }
}

function checkColourAnswer(answer) {
    if (isAnswered || !answer.trim()) return;
    handleColourAnswer(QuizUI.normalizeAnswer(answer) === QuizUI.normalizeAnswer(currentQuestion.answer));
}

function handleColourAnswer(correct) {
    if (isAnswered) return;
    isAnswered = true;
    colourScore.record(correct);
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
        ? currentQuestion.template.replace('[___]', currentQuestion.answer)
        : currentQuestion.answer;
    QuizUI.showFeedback(colourFeedback, correct, `✖ Špatně. Správná odpověď: ${explanation}`);
    document.getElementById('streakCounter').textContent = `🔥 Série: ${successStreak}/5`;
    colourWorkspace.querySelectorAll('button, input').forEach(control => {
        control.disabled = true;
        control.classList.add('opacity-60');
    });
    QuizUI.showNextButton(colourNext, document.getElementById('demoModal').classList.contains('hidden'));
}

document.getElementById('modeVocabBtn').addEventListener('click', () => setAppGameMode('vocab'));
document.getElementById('modeGrammarBtn').addEventListener('click', () => setAppGameMode('grammar'));
document.getElementById('backBtn').addEventListener('click', QuizUI.resetLevelSelection);
document.getElementById('startPracticeButton').addEventListener('click', startPractice);
document.getElementById('homeBtn').addEventListener('click', showLevelSelection);
document.getElementById('nextBtn').addEventListener('click', loadNextQuestion);
document.getElementById('closeDetailsBtn').addEventListener('click', () => document.getElementById('colourDetailsModal').close());
window.addEventListener('practiceSelectionsChanged', () => {
    document.getElementById('gameScreen').classList.add('hidden');
    document.getElementById('demoModal').classList.remove('hidden');
    if (!document.getElementById('demoVocabStep').classList.contains('hidden')) renderColourCards();
});
QuizUI.renderLevelCards(Object.keys(window.COLOUR_DATABASE.levels).map(Number), 'Žádné dostupné úrovně.', selectStartingLevel);
setAppGameMode(appGameMode);
