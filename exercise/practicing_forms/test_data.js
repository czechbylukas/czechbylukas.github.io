'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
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

{
    const report = fs.readFileSync(path.join(__dirname, '../../reports/index.html'), 'utf8');
    const start = report.indexOf('    function normalizePracticeAnswer(value) {');
    const end = report.indexOf('    function renderGrammarPracticeAnswers(', start);
    assert.ok(start !== -1 && end !== -1, 'Missing report feedback functions');
    const feedback = vm.runInNewContext(report.slice(start, end) +
        '\n({ isPracticeAnswerCorrect, practiceAutoFeedback })');
    const data = buildPracticeExercises(original);

    for (const id of ['case-6-3', 'case-6-17', 'case-6-74', 'case-6-78', 'case-6-84', 'case-6-85', 'case-6-88']) {
        const exercise = item(data, 'case-6-singular', id);
        for (const answer of [exercise.answer].concat(exercise.alternativeAnswers)) {
            assert.equal(feedback.isPracticeAnswerCorrect(exercise, answer), true);
            assert.doesNotMatch(feedback.practiceAutoFeedback(exercise, answer), /preferred/i);
        }
    }

    const tenant = item(data, 'case-6-singular', 'case-6-44');
    assert.equal(feedback.isPracticeAnswerCorrect(tenant, 'nájemníku'), true);
    assert.equal(feedback.practiceAutoFeedback(tenant, ' NÁJEMNÍKU '),
        'Both forms are correct. Nájemníkovi is preferred!');
    assert.equal(feedback.practiceAutoFeedback(tenant, 'nájemníkovi'), '');
    assert.equal(feedback.practiceAutoFeedback(tenant, 'nájemníka'), '');

    const rental = item(data, 'case-6-singular', 'case-6-54');
    assert.match(feedback.practiceAutoFeedback(rental, 'podnájemu'), /Movable "e"/);
}

{
    const report = fs.readFileSync(path.join(__dirname, '../../reports/index.html'), 'utf8');
    const start = report.indexOf('    function normalizePracticeAnswer(value) {');
    const end = report.indexOf('    function renderGrammarPracticeAnswers(', start);
    const feedback = vm.runInNewContext(report.slice(start, end) + '\n({ practiceDefaultFeedback, practiceDraftComment })');
    const data = buildPracticeExercises(original);
    for (const [id, answer, expected] of [
        ['case-6-2', 'adresě', /After "s"/],
        ['case-6-11', 'důmě', /dům → domě/],
        ['case-6-15', 'garáž', /kost/],
        ['case-6-91', 'terasě', /After "s"/],
        ['case-6-74', 'sklepu', /Both forms are correct/],
        ['case-6-2', 'adrese', /^Correct\.$/],
        ['case-6-2', 'wrong', /Check the correct form: adrese/],
    ]) {
        assert.match(feedback.practiceDefaultFeedback(item(data, 'case-6-singular', id), answer, false), expected);
    }
    assert.equal(feedback.practiceDefaultFeedback(item(data, 'case-6-singular', 'case-6-2'), '', false), '');
    assert.equal(feedback.practiceDefaultFeedback({ answer: '-' }, 'Name', true), 'Awaiting teacher review.');

    const address = item(data, 'case-6-singular', 'case-6-2');
    const draft = {
        comments: { [address.id]: 'Teacher comment' },
        answerValues: { [address.id]: 'adresě' },
        commentEdits: { [address.id]: true }
    };
    assert.equal(feedback.practiceDraftComment(draft, address, 'adrese', false).text, 'Teacher comment');
    draft.comments[address.id] = feedback.practiceDefaultFeedback(address, 'adresě', false);
    draft.commentEdits[address.id] = false;
    assert.equal(feedback.practiceDraftComment(draft, address, 'adrese', false).text, 'Correct.');
    delete draft.commentEdits[address.id];
    assert.equal(feedback.practiceDraftComment(draft, address, 'adrese', false).text, 'Correct.');
    draft.comments[address.id] = 'Older teacher comment';
    assert.equal(feedback.practiceDraftComment(draft, address, 'adrese', false).text, 'Older teacher comment');
}

{
    const report = fs.readFileSync(path.join(__dirname, '../../reports/index.html'), 'utf8');
    const start = report.indexOf('    function normalizePracticeAnswer(value) {');
    const end = report.indexOf('    function renderGrammarPracticeAnswers(', start);
    const feedback = vm.runInNewContext(report.slice(start, end) +
        '\n({ isPracticeAnswerCorrect, practiceDefaultFeedback, practiceDraftComment })');
    const data = buildPracticeExercises(original);
    for (const [id, missing, uncontracted] of [
        ['past-tense-2-s', 'Jmenoval se', 'jmenoval jsi se'],
        ['past-tense-2-j', 'Jmenovala se', 'jmenovala jsi se']
    ]) {
        const exercise = item(data, 'past-tense', id);
        for (const value of [missing, uncontracted]) {
            assert.equal(feedback.isPracticeAnswerCorrect(exercise, value), false);
            assert.match(feedback.practiceDefaultFeedback(exercise, value, false), /jsi \+ se is shortened to ses/);
        }
        assert.equal(feedback.practiceDefaultFeedback(exercise, exercise.answer, false), 'Correct.');
        assert.match(feedback.practiceDefaultFeedback(exercise, 'unrelated error', false), /^Check the correct form:/);
        const draft = { comments: { [id]: 'Check the correct form: ' + exercise.answer + '.' },
            answerValues: { [id]: missing }, commentEdits: { [id]: false } };
        assert.match(feedback.practiceDraftComment(draft, exercise, missing, false).text, /jsi \+ se/);
        delete draft.commentEdits[id];
        assert.match(feedback.practiceDraftComment(draft, exercise, missing, false).text, /jsi \+ se/);
        draft.comments[id] = 'Custom teacher feedback';
        assert.equal(feedback.practiceDraftComment(draft, exercise, missing, false).text, 'Custom teacher feedback');
    }
    const sis = { id: 'past-tense-example', answer: 'koupil sis' };
    for (const value of ['koupil si', 'koupil jsi si']) {
        assert.match(feedback.practiceDefaultFeedback(sis, value, false), /jsi \+ si is shortened to sis/);
    }
    assert.equal(feedback.practiceDefaultFeedback({ id: 'present-tense-example', answer: 'koupil sis' },
        'koupil si', false), 'Check the correct form: koupil sis.');
}

{
    const report = fs.readFileSync(path.join(__dirname, '../../reports/index.html'), 'utf8');
    const start = report.indexOf('    function grammarPracticeDraftKey(');
    const end = report.indexOf('    function saveGrammarPracticeDraft(', start);
    let stored = JSON.stringify({ comments: { blank: '', written: 'Keep this' } });
    const getDraft = vm.runInNewContext(report.slice(start, end) + '\ngetGrammarPracticeDraft', {
        localStorage: { getItem: () => stored },
        console
    });
    let draft = getDraft('student', 'test', {}, null);
    assert.equal(draft.comments.blank, undefined);
    assert.equal(draft.comments.written, 'Keep this');
    stored = JSON.stringify({ version: 3, comments: { blank: '' }, generalFeedback: 'Edited' });
    draft = getDraft('student', 'test', {}, null);
    assert.equal(draft.comments.blank, '');
    assert.equal(draft.generalFeedback, 'Edited');
}

console.log('Practice data tests passed.');
