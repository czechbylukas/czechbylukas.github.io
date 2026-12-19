'use strict';

const assert = require('node:assert/strict');
const buildPracticeExercises = require('./data.js');
const original = require('./data/exercises.json');

function item(data, testId, id) {
    const test = data.tests.find(function (entry) { return entry.id === testId; });
    const result = test.items.find(function (entry) { return entry.id === id; });
    assert.ok(result, 'Missing ' + testId + '/' + id);
    return result;
}

{
    const source = structuredClone(original);
    source.words.car = source.words.auto;
    delete source.words.auto;
    source.words.car.cases['case-2'].singular.answer = 'changed';
    const data = buildPracticeExercises(source);
    for (const stage of ['singular', 'plural', 'adjective-singular', 'adjective-plural']) {
        assert.equal(item(data, 'case-2-' + stage, 'case-2-2').base, 'car');
    }
    assert.equal(item(data, 'case-2-singular', 'case-2-2').answer, 'changed');
    assert.equal(item(data, 'case-2-adjective-singular', 'case-2-2').forms[0].answer, 'mladého changed');
    assert.equal(item(data, 'case-2-plural', 'case-2-2').answer, 'aut');
}

{
    const source = structuredClone(original);
    source.words.store = source.words.obchod;
    delete source.words.obchod;
    const data = buildPracticeExercises(source);
    assert.equal(item(data, 'case-7-singular', 'case-7-33').base, 'store');
    assert.equal(item(data, 'shopping-questions', 'shopping-02').base, 'store');
}

{
    const source = structuredClone(original);
    source.words.student.cases['case-7'].singular.answer = 'autem';
    const data = buildPracticeExercises(source);
    assert.equal(item(data, 'case-7-singular', 'case-7-68').prep, 's');
    assert.equal(item(data, 'case-7-plural', 'case-7-68').prep, 'se');
    assert.equal(item(data, 'case-7-adjective-singular', 'case-7-68').prep, 's');
    assert.deepEqual(item(data, 'case-2-adjective-singular', 'case-2-36').forms[0].alternativeAnswers, ['mladé lodi']);
}

{
    const source = structuredClone(original);
    const tense = source.words['jmenovat se'].tenses['past-tense'];
    const shared = tense.forms.find(function (form) { return form.answer === 'jmenovali jsme se'; });
    shared.answer = 'shared answer';
    const data = buildPracticeExercises(source);
    assert.equal(item(data, 'past-tense', 'past-tense-2-my-muzi').answer, 'shared answer');
    assert.equal(item(data, 'past-tense', 'past-tense-2-my-smisena').answer, 'shared answer');
}

{
    const source = structuredClone(original);
    source.words.auto.cases['case-2'].singular.adjectiveSet = 'missing';
    assert.throws(function () { buildPracticeExercises(source); }, /Missing adjective set/);
}

console.log('Practice data tests passed.');
