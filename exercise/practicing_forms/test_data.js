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

{
    const data = buildPracticeExercises(original);
    const locativeForms = [
        ['nájemník', 'case-6-44', 'nájemníkovi', 'nájemníku'],
        ['sklep', 'case-6-74', 'sklepě', 'sklepu'],
        ['strop', 'case-6-84', 'stropě', 'stropu'],
        ['stůl', 'case-6-85', 'stole', 'stolu'],
        ['světlo', 'case-6-88', 'světlu', 'světle'],
        ['spolubydlící', 'case-6-78', 'spolubydlícím', 'spolubydlící'],
    ];
    for (const [base, id, answer, alternative] of locativeForms) {
        const exercise = item(data, 'case-6-singular', id);
        assert.equal(exercise.base, base);
        assert.equal(exercise.answer, answer);
        assert.deepEqual(exercise.alternativeAnswers, [alternative]);
        assert.equal(exercise.preferredAnswer, base === 'nájemník' ? answer : undefined);

        const adjectiveExercise = item(data, 'case-6-adjective-singular', id);
        assert.ok(adjectiveExercise.forms.every(function (form) {
            return form.alternativeAnswers.includes(form.answer.replace(answer, alternative));
        }));
        assert.ok(adjectiveExercise.forms.every(function (form) {
            return base === 'nájemník'
                ? form.preferredAnswer === form.answer
                : form.preferredAnswer === undefined;
        }));
    }

    for (const [base, id] of [
        ['nájem', 'case-6-41'],
        ['podnájem', 'case-6-54'],
        ['pronájem', 'case-6-67'],
    ]) {
        const exercise = item(data, 'case-6-singular', id);
        assert.equal(exercise.base, base);
        assert.equal(exercise.feedbackRule, 'movable-e');
    }

    assert.equal(item(data, 'case-6-singular', 'case-6-91').answer, 'terase');

    for (const [testId, id, answer] of [
        ['case-3-singular', 'case-3-7', 'básníkovi'],
        ['case-3-singular', 'case-3-18', 'čtenářovi'],
        ['case-6-singular', 'case-6-35', 'majitelovi'],
    ]) {
        const exercise = item(data, testId, id);
        assert.equal(exercise.preferredAnswer, answer);
        const adjectiveTestId = testId.replace('-singular', '-adjective-singular');
        const adjectiveExercise = item(data, adjectiveTestId, id);
        assert.ok(adjectiveExercise.forms.every(function (form) {
            return form.preferredAnswer === form.answer;
        }));
    }
}

console.log('Practice data tests passed.');
