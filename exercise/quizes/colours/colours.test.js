const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function setup() {
    const elements = new Map();
    const scores = [];
    const document = {
        getElementById(id) {
            if (!elements.has(id)) elements.set(id, {
                textContent: '',
                classList: { add() {}, remove() {}, toggle() {}, contains() { return true; } },
                addEventListener() {},
                querySelectorAll() { return []; }
            });
            return elements.get(id);
        }
    };
    const QuizUI = {
        createScore: () => ({ record: value => scores.push(value) }),
        renderLevelCards() {},
        updateModeButtons() {},
        showFeedback() {},
        showNextButton() {},
        normalizeAnswer: text => text.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('cs')
    };
    const context = { document, QuizUI, addEventListener() {} };
    context.window = context;
    vm.createContext(context);
    for (const name of ['../quiz_rules.js', '../vocabulary/adjectives.js', 'combinations.js', 'colours.js']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname, name), 'utf8'), context, { filename: name });
    }
    return { context, scores };
}

test('colour declension uses the requested case and gender', () => {
    const { context } = setup();
    const forms = vm.runInContext(`(() => {
        const colour = COLOUR_DATABASE.levels[1].colours[0];
        return colourCases.map(row => row.examples.map(([suffix]) => colourForm(colour, suffix)));
    })()`, context);
    assert.deepEqual(JSON.parse(JSON.stringify(forms)), [
        ['bílý', 'bílá', 'bílé', 'bílé'],
        ['bílého', 'bílé', 'bílého', 'bílých'],
        ['bílému', 'bílé', 'bílému', 'bílým'],
        ['bílý', 'bílou', 'bílé', 'bílé'],
        ['bílém', 'bílé', 'bílém', 'bílých'],
        ['bílým', 'bílou', 'bílým', 'bílými']
    ]);
});

test('review examples use the same case and gender forms as the quiz', () => {
    const { context } = setup();
    const result = vm.runInContext(`(() => {
        const colour = COLOUR_DATABASE.levels[1].colours[0];
        return COLOUR_SENTENCE_DATABASE.entries.filter(entry => entry.colourId === colour.id);
    })()`, context);
    assert.equal(result.length, 24);
    assert.ok(result.some(entry => entry.examples[0] === 'vidím bílou tašku'));
    assert.ok(result.some(entry => entry.examples[0] === 's bílými domy'));
});

test('typing requires the exact inflected form and records only one answer', () => {
    const { context, scores } = setup();
    vm.runInContext(`
        appGameMode = 'grammar';
        currentQuestion = { colour: COLOUR_DATABASE.levels[1].colours[0], answer: 'bílou', template: 'vidím [___] tašku' };
        checkColourAnswer('bílého');
        checkColourAnswer('bílou');
    `, context);
    assert.deepEqual(scores, [false]);

    const correct = setup();
    vm.runInContext(`
        appGameMode = 'grammar';
        currentQuestion = { colour: COLOUR_DATABASE.levels[1].colours[0], answer: 'bílou', template: 'vidím [___] tašku' };
        checkColourAnswer(' BÍLOU ');
    `, correct.context);
    assert.deepEqual(correct.scores, [true]);
});
