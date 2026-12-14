const tense = document.body.dataset.tense;
const tenseLabel = tense === 'present' ? 'Přítomný čas' : 'Budoucí čas';
const selectionType = `${tense}_verb`;
const subjects = ['Já', 'Ty', 'On / ona / ono', 'My', 'Vy', 'Oni / ony / ona'];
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

function verbsThroughLevel(level) {
    return window.VERB_DATABASE.verbs.filter(verb => verb.level <= level);
}

function knownVerbsThroughLevel(level) {
    return verbsThroughLevel(level).filter(verb => window.isPracticeWordKnown(selectionType, verb.id, false));
}

function selectStartingLevel(level, isMistakeRecall = false) {
    selectedLevel = level;
    document.getElementById('levelSelectStep').classList.add('hidden');
    document.getElementById('demoVocabStep').classList.remove('hidden');
    document.getElementById('mistakeWarningBanner').classList.toggle('hidden', !isMistakeRecall);
    const info = QuizUI.levelNames[level];
    document.getElementById('demoTitle').textContent = `${info.icon} ${levelNames[level - 1]} – ${info.name}`;
    renderVerbCards();
}

function renderVerbCards() {
    const grid = document.getElementById('demoCardsGrid');
    grid.replaceChildren();
    window.VERB_DATABASE.verbs.filter(verb => verb.level === selectedLevel).forEach(verb => {
        grid.appendChild(QuizUI.createWordCard({
            type: selectionType, id: verb.id, word: verb.infinitive, translation: verb.english,
            image: verb.image, defaultKnown: false,
            reviewKey: `SHARED_VOCABULARY_DATABASE.entries[verb:${verb.infinitive.toLocaleLowerCase('cs')}:image]`,
            onOpen: () => openVerbDetails(verb), onChange: updateStartPracticeButton
        }));
    });
    QuizUI.sortKnownCards(grid);
    updateStartPracticeButton();
    window.refreshQuizReview?.();
}

function updateStartPracticeButton() {
    const hasWords = window.isPracticeSelectionsReady() && knownVerbsThroughLevel(selectedLevel).length > 0;
    QuizUI.updateStartButton(hasWords, 'Vyberte alespoň jedno sloveso');
}

function sentence(verb, subject, answer) {
    return [subjects[subject], verb.reflexive, answer].filter(Boolean).join(' ');
}

window.VERB_SENTENCE_DATABASE = {
    entries: window.VERB_DATABASE.verbs.flatMap(verb => verb.forms.map((forms, index) => ({
        id: `${verb.id}:${index}`,
        verbId: verb.id,
        label: subjects[index],
        answers: forms,
        examples: forms.map(form => sentence(verb, index, form))
    })))
};

function openVerbDetails(verb) {
    document.getElementById('modalWordTitle').textContent = verb.infinitive;
    document.getElementById('modalWordTranslation').textContent = verb.english;
    const image = document.getElementById('modalWordImage');
    image.src = verb.image;
    image.alt = verb.infinitive;
    const list = document.createElement('ul');
    list.className = 'text-sm text-slate-200 space-y-2';
    verb.forms.forEach((forms, index) => {
        const item = document.createElement('li');
        item.textContent = forms.map(form => sentence(verb, index, form)).join(' / ');
        list.appendChild(item);
    });
    document.getElementById('modalWordForms').replaceChildren(list);
    QuizSentenceReview.render(
        document.getElementById('modalSentenceReview'),
        window.VERB_SENTENCE_DATABASE.entries.filter(entry => entry.verbId === verb.id),
        'VERB_SENTENCE_DATABASE'
    );
    VocabularyReview.render(document.getElementById('modalSentenceReview'),
        VocabularyReview.verbEntries(verb.infinitive, tense));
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
    if (!window.isPracticeSelectionsReady() || !knownVerbsThroughLevel(selectedLevel).length) return;
    score.reset();
    successStreak = 0;
    errorStreak = 0;
    exerciseModeLevel = 1;
    currentQuestion = null;
    document.getElementById('demoModal').classList.add('hidden');
    document.getElementById('gameScreen').classList.remove('hidden');
    loadNextQuestion();
}

function pickVerb() {
    const selected = knownVerbsThroughLevel(selectedLevel);
    if (!selected.length) throw new Error('No selected verbs are available.');
    const candidates = selected.length > 1 ? selected.filter(verb => verb.id !== currentQuestion?.verb.id) : selected;
    const current = candidates.filter(verb => verb.level === selectedLevel);
    const earlier = candidates.filter(verb => verb.level < selectedLevel);
    const pool = current.length && earlier.length ? (Math.random() < 0.5 ? current : earlier) : candidates;
    return pool[Math.floor(Math.random() * pool.length)];
}

function loadNextQuestion() {
    isAnswered = false;
    const verb = pickVerb();
    const subject = Math.floor(Math.random() * subjects.length);
    const answers = appGameMode === 'grammar' ? verb.forms[subject] : [verb.infinitive];
    currentQuestion = { verb, subject, answers };
    const alternatives = appGameMode === 'grammar'
        ? verb.forms.flat()
        : verbsThroughLevel(selectedLevel).map(item => item.infinitive);
    const accepted = new Set(answers.map(QuizUI.normalizeAnswer));
    const distractors = [...new Set(alternatives)].filter(item => !accepted.has(QuizUI.normalizeAnswer(item)));
    if (!distractors.length) throw new Error('Not enough verb forms to create this exercise.');
    const options = shuffle([answers[0], ...shuffle(distractors).slice(0, 3)]);
    const incorrect = options.find(option => !accepted.has(QuizUI.normalizeAnswer(option)));

    QuizUI.resetFeedback(feedback, nextButton);
    workspace.replaceChildren();
    document.getElementById('levelName').textContent = `${levelNames[selectedLevel - 1]} · ${tenseLabel} · ${appGameMode === 'grammar' ? 'Časování' : 'Slovíčka'} ${exerciseModeLevel}/4`;
    document.getElementById('streakCounter').textContent = `🔥 Série: ${successStreak}/5`;
    const image = document.getElementById('wordImage');
    image.src = verb.image;
    image.alt = verb.english;
    const aspectHint = tense === 'future'
        ? ` (${verb.aspect === 'perfective' ? 'dokonavý' : 'nedokonavý'} význam)`
        : '';
    document.getElementById('questionInstruction').textContent = (appGameMode === 'grammar'
        ? 'Doplňte správný tvar slovesa'
        : 'Jak se řekne česky') + aspectHint + ':';
    document.getElementById('englishPrompt').textContent = verb.english;
    const hint = document.getElementById('stageHint');
    hint.textContent = appGameMode === 'grammar' ? verb.infinitive : '';
    const panel = document.getElementById('sentencePanel');
    const display = document.getElementById('sentenceDisplay');
    panel.classList.toggle('hidden', appGameMode !== 'grammar' && exerciseModeLevel !== 3);
    display.textContent = appGameMode === 'grammar' ? sentence(verb, subject, '___') : '';

    if (exerciseModeLevel === 1) {
        QuizUI.renderChoices(workspace, options, checkAnswer);
    } else if (exerciseModeLevel === 2) {
        const correct = Math.random() < 0.5;
        const shown = correct ? answers[0] : incorrect;
        if (appGameMode === 'grammar') display.textContent = sentence(verb, subject, shown);
        else hint.textContent = `Je správně: ${shown}?`;
        QuizUI.renderTrueFalse(workspace, value => handleAnswer(value === correct));
    } else if (exerciseModeLevel === 3) {
        const shown = appGameMode === 'grammar' ? sentence(verb, subject, incorrect) : incorrect;
        QuizUI.renderCorrection(workspace, shown, options, checkAnswer,
            appGameMode === 'grammar' ? 'Oprav chybu ve tvaru slovesa:' : 'Oprav chybný překlad:');
    } else {
        const { wrapper, input } = QuizUI.createTypingControls('Napište česky…', 'Zkontrolovat', true);
        input.autocomplete = 'off';
        input.setAttribute('aria-label', 'Sloveso česky');
        wrapper.addEventListener('submit', event => {
            event.preventDefault();
            const value = QuizUI.normalizeAnswer(input.value);
            if (appGameMode === 'grammar' && value === QuizUI.normalizeAnswer(verb.infinitive) && !accepted.has(value)) {
                QuizUI.showFormRetry(input, 'Správné sloveso, ale špatný tvar. Zkuste to znovu.');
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
        ? currentQuestion.answers.map(form => sentence(currentQuestion.verb, currentQuestion.subject, form)).join(' / ')
        : currentQuestion.answers[0];
    QuizUI.showFeedback(feedback, correct, `✖ Špatně. Správná odpověď: ${explanation}`);
    document.getElementById('streakCounter').textContent = `🔥 Série: ${successStreak}/5`;
    workspace.querySelectorAll('button, input').forEach(control => {
        control.disabled = true;
        control.classList.add('opacity-60');
    });
    QuizUI.showNextButton(nextButton, document.getElementById('demoModal').classList.contains('hidden'));
}

document.getElementById('pageHeading').textContent = `Procvičování sloves: ${tenseLabel.toLocaleLowerCase('cs')}`;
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
    if (!document.getElementById('demoVocabStep').classList.contains('hidden')) renderVerbCards();
});
const levels = Object.keys(QuizUI.levelNames).map(Number)
    .filter(level => window.VERB_DATABASE.verbs.some(verb => verb.level === level));
QuizUI.renderLevelCards(levels, 'Žádné dostupné úrovně.', selectStartingLevel);
setAppGameMode(appGameMode);
