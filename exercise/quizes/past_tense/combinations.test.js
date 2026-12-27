const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('feminine and mixed plural subjects produce correct past-tense questions', () => {
    const context = {
        exerciseImageUrl: value => value,
        isPracticeWordKnown: (type, infinitive) => infinitive === 'PSÁT'
    };
    context.window = context;
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../quiz_rules.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../vocabulary/verbs.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'combinations.js'), 'utf8'), context);

    const subjects = context.CZECH_GRAMMAR_DB.subjects;
    for (const [label, expected] of [
        ['Ony (Ženy)', 'psaly'],
        ['Smíšená skupina (My)', 'jsme psali'],
        ['Smíšená skupina (Vy)', 'jste psali'],
        ['Smíšená skupina (Oni)', 'psali']
    ]) {
        const subject = subjects.find(item => item.label === label);
        assert.ok(subject, label);
        assert.equal(subject.number, 'PL');
        context.CZECH_GRAMMAR_DB.subjects = [subject];
        const question = context.generateCombinationQuestion(1, false);
        assert.ok(question.fullCorrectSentence.includes(expected), question.fullCorrectSentence);
    }
});

test('sentence review entries cover only each verb’s compatible phrases', () => {
    const context = { exerciseImageUrl: value => value };
    context.window = context;
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../vocabulary/verbs.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'combinations.js'), 'utf8'), context);

    const entries = context.PAST_SENTENCE_DATABASE.entries;
    const doing = entries.filter(entry => entry.verb === 'DĚLAT');
    assert.deepEqual(Array.from(doing, entry => entry.target), ['úkol', 'projekt', 'prezentaci', 'cvičení']);
    const resting = entries.filter(entry => entry.verb === 'ODPOČÍVAT');
    assert.ok(resting.some(entry => entry.category === 'sleepPlaces' && entry.target === 'v posteli'));
    assert.ok(resting.some(entry => entry.category === 'relaxPlaces' && entry.target === 'v parku'));
    assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length);
});
