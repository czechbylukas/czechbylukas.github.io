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
    assert.equal(new Set(questions.map(question => question.image)).size, questions.length);
    assert.ok(questions.every(question => question.image.startsWith('data:image/svg+xml')));
    const canonical = Object.values(context.CZECH_QUESTION_DATA.levels).flatMap(level => level.questions);
    assert.ok(canonical.every(question => !question.sentenceTemplate), 'Sentence context stays in its quiz');
});
