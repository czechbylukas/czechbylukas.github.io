const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function database(tense) {
    const context = {
        document: { body: { dataset: { tense } } },
        console
    };
    context.window = context;
    context.exerciseImageUrl = value => value;
    vm.createContext(context);
    for (const file of ['../vocabulary/verbs.js', '../past_tense/combinations.js', 'data.js']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
    }
    return context.VERB_DATABASE.verbs;
}

function forms(verbs, infinitive, person) {
    const verb = verbs.find(item => item.infinitive === infinitive);
    assert.ok(verb, `Missing ${infinitive}`);
    return Array.from(verb.forms[person]);
}

test('present conjugations retain valid alternatives', () => {
    const verbs = database('present');
    assert.deepEqual(forms(verbs, 'být', 0), ['jsem']);
    assert.deepEqual(forms(verbs, 'psát', 0), ['píšu', 'píši']);
    assert.deepEqual(forms(verbs, 'učit se', 2), ['učí']);
    assert.equal(verbs.some(verb => verb.infinitive === 'navštívit'), false);
});

test('future distinguishes imperfective, perfective and irregular forms', () => {
    const verbs = database('future');
    assert.deepEqual(forms(verbs, 'dělat', 0), ['budu dělat']);
    assert.deepEqual(forms(verbs, 'učit se', 1), ['budeš učit']);
    assert.deepEqual(forms(verbs, 'navštívit', 3), ['navštívíme']);
    assert.deepEqual(forms(verbs, 'jít', 0), ['půjdu']);
    assert.deepEqual(forms(verbs, 'být', 0), ['budu']);
    assert.deepEqual(forms(verbs, 'plavat', 0), ['budu plavat', 'poplavu']);
});

test('past, present and future quizzes use the same verb record', () => {
    const context = { exerciseImageUrl: value => value };
    context.window = context;
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../vocabulary/verbs.js'), 'utf8'), context);
    const entry = context.CZECH_VERB_DATA.entries['dělat'];
    assert.equal(entry.past.forms.SG.M, 'dělal');
    assert.deepEqual(Array.from(context.CZECH_VERB_DATA.conjugation('dělat', 'present', 'imperfective')[0]), ['dělám']);
    assert.deepEqual(Array.from(context.CZECH_VERB_DATA.conjugation('dělat', 'future', 'imperfective')[0]), ['budu dělat']);
    assert.throws(() => context.CZECH_VERB_DATA.conjugation('neexistuje', 'future', 'imperfective'), /Unknown conjugation/);
});

test('both quizzes have unique, reviewable items in every level', () => {
    for (const tense of ['present', 'future']) {
        const verbs = database(tense);
        assert.equal(new Set(verbs.map(verb => verb.id)).size, verbs.length);
        for (let level = 1; level <= 6; level++) {
            assert.ok(verbs.some(verb => verb.level === level), `${tense} has no level ${level}`);
        }
        for (const verb of verbs) {
            assert.equal(verb.forms.length, 6);
            assert.ok(verb.forms.every(answers => answers.length && answers.every(Boolean)));
            assert.ok(verb.image && verb.english);
        }
    }
});
