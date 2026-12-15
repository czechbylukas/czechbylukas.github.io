const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('question-word review examples use the actual word and sentence', () => {
    const context = { exerciseImageUrl: value => value };
    context.window = context;
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../vocabulary/illustrations.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../vocabulary/questions.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'combinations.js'), 'utf8'), context);
    const questions = Object.values(context.QUESTION_DATABASE.levels).flatMap(level => level.questions);
    const entries = context.QUESTION_SENTENCE_DATABASE.entries;
    assert.equal(entries.length, questions.length);
    assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length);
    const kdy = entries.find(entry => entry.questionId === 'kdy');
    assert.equal(kdy.examples[0], 'Kdy začíná kurz? Zítra.');
    assert.equal(kdy.sentence, questions.find(question => question.id === 'kdy').sentenceTemplate);
    assert.equal(entries.find(entry => entry.questionId === 'ktery').examples[0],
        'Který z těchto vlaků jede do Brna? Ten vlevo.');
    assert.equal(entries.find(entry => entry.questionId === 'jaky').examples[0],
        'Jaký film chceš vidět? Dobrodružný.');
    assert.equal(new Set(questions.map(question => question.image)).size, questions.length);
    assert.ok(questions.every(question => question.image.startsWith('data:image/svg+xml')));
    const illustration = decodeURIComponent(questions.find(question => question.id === 'kdy').image);
    assert.ok(illustration.includes('<title>when</title>'), 'Accessible title is retained');
    assert.doesNotMatch(illustration, /<text[^>]*>when<\/text>/);
    assert.doesNotMatch(illustration, /CONCEPT ILLUSTRATION/);
    assert.ok(illustration.includes('scale(1.3)'), 'Question-word diagrams remain legible when displayed as thumbnails');
    const sharedIllustration = context.VocabularyIllustrations.thematic({ english: 'room', czech: 'pokoj' });
    assert.ok(!decodeURIComponent(sharedIllustration).includes('scale(1.3)'),
        'Question-image scaling does not change thematic illustrations');
    const canonical = Object.values(context.CZECH_QUESTION_DATA.levels).flatMap(level => level.questions);
    assert.ok(canonical.every(question => !question.sentenceTemplate), 'Sentence context stays in its quiz');
});

test('question stages show readable translations and sentence corrections in both modes', () => {
    const elements = new Map();
    const element = id => {
        if (!elements.has(id)) elements.set(id, {
            textContent: '', classList: {
                hidden: false,
                toggle(name, value) { this[name] = value; },
                add() {}, remove() {}
            },
            replaceChildren(...children) {
                this.children = children;
                this.textContent = children.map(child => child.textContent).join(' ');
            },
            appendChild() {}
        });
        return elements.get(id);
    };
    const ui = {
        createScore: () => ({ reset() {}, record() {} }),
        renderLevelCards() {}, updateModeButtons() {}, resetFeedback() {},
        normalizeAnswer: value => value.trim().toLocaleLowerCase('cs'),
        renderChoices: (_, options) => { ui.options = options; },
        renderTrueFalse: (_, callback) => { ui.trueFalse = callback; },
        renderCorrection: (_, sentence, options) => {
            element('sentenceDisplay').textContent = sentence;
            ui.options = options;
        },
        createTypingControls: () => ({
            wrapper: { addEventListener() {} },
            input: { setAttribute() {}, focus() {} }
        })
    };
    const context = {
        exerciseImageUrl: value => value,
        document: { getElementById: element },
        QuizUI: ui,
        console,
        addEventListener() {},
        isPracticeWordKnown: () => true
    };
    context.document.createElement = () => ({ textContent: '', className: '' });
    context.window = context;
    vm.createContext(context);
    for (const file of ['../vocabulary/illustrations.js', '../vocabulary/questions.js', '../vocabulary/pronouns.js', 'combinations.js']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context);
    }
    const html = fs.readFileSync(path.join(__dirname, 'questions.html'), 'utf8');
    const script = html.match(/<script>\s*(let selectedLevel = 1;[\s\S]*?)<\/script>/);
    assert.ok(script, 'Question quiz script exists');
    vm.runInContext(script[1], context);
    vm.runInContext('pickQuestion = () => window.testQuestion; handleAnswer = value => { window.result = value; };', context);

    const ktery = context.QUESTION_DATABASE.levels[1].questions.find(question => question.id === 'ktery');
    const jaky = context.QUESTION_DATABASE.levels[1].questions.find(question => question.id === 'jaky');
    assert.match(context.questionUsageHint(ktery), /choose one from a set/i);
    assert.match(context.questionUsageHint(jaky), /type or qualities/i);
    for (const word of [ktery, jaky]) {
        assert.doesNotMatch(context.questionUsageHint(word), /který|jaký/i,
            'Meaning hints must not reveal either answer');
    }
    for (const [levelNumber, levelData] of Object.entries(context.QUESTION_DATABASE.levels)) {
      for (const question of levelData.questions) {
        vm.runInContext(`selectedLevel = ${levelNumber}`, context);
        context.testQuestion = question;
        for (const mode of ['vocab', 'grammar']) {
            vm.runInContext(`appGameMode = '${mode}'; exerciseModeLevel = 1; loadNextQuestion();`, context);
            assert.equal(element('questionContext').classList.correction, false);
            assert.equal(element('questionInstruction').classList.hidden, false);
            assert.equal(element('stageHint').textContent, context.questionUsageHint(question),
                `${question.id}: stage 1 shows the meaning cue`);
            assert.ok(element('englishPrompt').className.includes('sm:text-3xl'),
                'Stage 1 restores the large vocabulary prompt');
            vm.runInContext(`appGameMode = '${mode}'; exerciseModeLevel = 2; loadNextQuestion();`, context);
            assert.ok(element('levelName').textContent.includes('2/4'));
            assert.ok(element('levelName').textContent.includes(
                mode === 'vocab' ? 'Kontrola překladu' : 'Kontrola věty'));
            assert.equal(element('stageHint').textContent, [
                `ANGLICKY: ${question.english}`,
                context.questionUsageHint(question)
            ].filter(Boolean).join('\n'));
            assert.ok(element('englishPrompt').textContent, `${question.id}: Czech phrase is prominent`);
            assert.notEqual(element('englishPrompt').textContent, question.english);
            const isCorrect = element('englishPrompt').textContent === question.czech;
            ui.trueFalse(isCorrect);
            assert.equal(context.result, true, `${question.id}: stage 2 grades the shown phrase`);
            assert.equal(element('questionImage').classList.hidden, false, 'Stage 2 keeps its visual prompt');
            assert.ok(element('questionImage').alt.includes(question.english));
            assert.equal(element('stageHint').textContent, [
                `ANGLICKY: ${question.english}`,
                context.questionUsageHint(question)
            ].filter(Boolean).join('\n'));
            const availableWords = Object.entries(context.QUESTION_DATABASE.levels)
                .filter(([level]) => Number(level) <= Number(levelNumber))
                .flatMap(([, data]) => data.questions.map(word => word.czech));
            assert.ok(context.makeOptions(question).every(option => availableWords.includes(option)),
                'Distractors stay within the selected and earlier levels');
            if (mode === 'grammar') {
                assert.equal(element('sentencePanel').classList.hidden, false);
                assert.ok(element('sentenceDisplay').textContent.toLocaleLowerCase('cs').includes(
                    element('englishPrompt').textContent.toLocaleLowerCase('cs')));
            }

            vm.runInContext('exerciseModeLevel = 3; loadNextQuestion();', context);
            assert.equal(element('questionContext').classList.correction, true);
            assert.equal(element('questionInstruction').classList.hidden, true);
            assert.ok(element('levelName').textContent.includes('Oprava otázky 3/4'));
            assert.equal(element('sentencePanel').classList.hidden, false);
            assert.equal(element('englishPrompt').textContent, `Nápověda · anglicky: ${question.english}`);
            assert.ok(element('englishPrompt').className.includes('text-sm'),
                'Stage 3 uses a compact English hint');
            assert.ok(element('sentenceDisplay').textContent.includes('?'), `${question.id}: full sentence`);
            assert.ok(element('sentenceDisplay').textContent.includes('Otázka:'), `${question.id}: question is clearly labeled`);
            assert.ok(element('sentenceDisplay').textContent.includes('Odpověď:'), `${question.id}: answer is clearly separated`);
            assert.equal(element('questionImage').classList.hidden, false, 'Stage 3 keeps its visual prompt');
            assert.equal(element('stageHint').textContent, context.questionUsageHint(question));
            assert.notEqual(element('sentenceDisplay').textContent, question.sentenceTemplate.replace(
                '[___]', question.czech.charAt(0).toLocaleUpperCase('cs') + question.czech.slice(1)));
            assert.ok(ui.options.includes(question.czech), `${question.id}: correction is selectable`);
            if (question.id === 'ktery' || question.id === 'jaky') {
                vm.runInContext('exerciseModeLevel = 4; loadNextQuestion();', context);
                assert.equal(element('stageHint').textContent, context.questionUsageHint(question));
            }
        }
      }
    }
    const cim = context.QUESTION_DATABASE.levels[2].questions.find(question => question.id === 'cim');
    vm.runInContext('selectedLevel = 2', context);
    const options = context.makeOptions(cim);
    assert.ok(!options.includes('s čím'), 'Overlapping translations are not presented as distractors');
});
