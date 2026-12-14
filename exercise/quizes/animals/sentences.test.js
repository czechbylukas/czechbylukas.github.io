const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('animal review examples match the generated templates and accepted forms', () => {
    const context = { exerciseImageUrl: value => value };
    context.window = context;
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../vocabulary/nouns.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'combinations.js'), 'utf8'), context);
    const animal = context.ANIMAL_DATABASE.levels[1].animals.find(item => item.id === 'pes');
    const entries = context.ANIMAL_SENTENCE_DATABASE.entries.filter(entry => entry.animalId === animal.id);
    assert.equal(entries.length, context.ANIMAL_DATABASE.verbTemplates.length * 2);
    assert.equal(new Set(context.ANIMAL_SENTENCE_DATABASE.entries.map(entry => entry.id)).size,
        context.ANIMAL_SENTENCE_DATABASE.entries.length);
    for (const entry of entries) {
        assert.deepEqual(Array.from(entry.examples),
            Array.from(entry.answers, answer => entry.sentence.replace('[___]', answer)));
    }
});
