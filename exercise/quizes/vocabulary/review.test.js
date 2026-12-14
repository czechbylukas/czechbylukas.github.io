const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function setup() {
    const context = { exerciseImageUrl: value => value };
    context.window = context;
    vm.createContext(context);
    for (const file of ['verbs.js', 'nouns.js', 'adjectives.js', 'pronouns.js', 'review.js']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context);
    }
    return context;
}

test('verb images are shared but each tense requires its own approval', () => {
    const { VocabularyReview: review } = setup();
    const past = review.verbEntries('SPÁT', 'past');
    const present = review.verbEntries('spát', 'present');
    const future = review.verbEntries('spát', 'future');
    assert.equal(JSON.stringify(past[0]), JSON.stringify(present[0]));
    assert.equal(JSON.stringify(present[0]), JSON.stringify(future[0]));
    assert.deepEqual(Array.from(past, entry => entry.id), ['verb:spát:image', 'verb:spát:past']);
    assert.deepEqual(Array.from(present, entry => entry.id), ['verb:spát:image', 'verb:spát:present']);
    assert.deepEqual(Array.from(future, entry => entry.id), ['verb:spát:image', 'verb:spát:future']);
    const thematic = review.verbEntries('spát');
    for (const entry of [...past, ...present, ...future]) {
        assert.equal(JSON.stringify(thematic.find(item => item.id === entry.id)), JSON.stringify(entry));
    }
});

test('shared records support every quiz verb without merging aspect pairs', () => {
    const context = setup();
    const { VocabularyReview: review, CZECH_VERB_DATA: data } = context;
    for (const [order, tense] of [['pastOrder', 'past'], ['presentOrder', 'present'], ['perfectiveOrder', 'future']]) {
        for (const id of data[order]) {
            const entries = review.verbEntries(id, tense);
            assert.equal(entries.length, 2, id);
            assert.ok(entries[0].image, id);
        }
    }
    assert.notEqual(review.verbEntries('vysvětlit', 'future')[0].id,
        review.verbEntries('vysvětlovat', 'future')[0].id);
});

test('duplicate shared records are deduplicated and conflicting content fails', () => {
    const context = setup();
    const { VocabularyReview: review } = context;
    const entries = review.verbEntries('pracovat', 'past');
    review.register([...entries, ...entries]);
    assert.equal(context.SHARED_VOCABULARY_DATABASE.entries.length, 2);
    assert.throws(() => review.register([...entries, { ...entries[0], image: 'changed' }]), /Conflicting/);
    assert.throws(() => review.verbEntries('missing'), /Unknown shared verb/);
});

test('animal records include alternative forms but exclude quiz levels and selections', () => {
    const { VocabularyReview: review, CZECH_NOUN_DATA: data } = setup();
    const dog = data.get('pes');
    const records = review.animalEntries(dog);
    assert.equal(records[1].alternatives.singular.loc[0], 'psu');
    const changedSelection = { ...dog, approved: !dog.approved, level: 99 };
    assert.equal(JSON.stringify(records), JSON.stringify(review.animalEntries(changedSelection)));
});

test('shared pronoun forms are independent of question-word sentences and pictures', () => {
    const { VocabularyReview: review } = setup();
    const first = review.questionEntries({ id: 's-kym', czech: 's kým', english: 'with whom', image: 'first', sentenceTemplate: 'old' });
    const second = review.questionEntries({ id: 'pro-koho', czech: 'pro koho', english: 'for whom', image: 'second', sentenceTemplate: 'new' });
    assert.equal(JSON.stringify(first[1]), JSON.stringify(second[1]));
    assert.notEqual(first[0].id, second[0].id);
    assert.ok(!JSON.stringify(first).includes('sentenceTemplate'));
});

test('shared colour reviews contain canonical forms but not example sentences', () => {
    const { VocabularyReview: review } = setup();
    const entries = review.colourEntries({ id: 'bily', czech: 'bílý', english: 'white', hex: '#fff' });
    assert.deepEqual(Array.from(entries[1].forms[1].forms), ['bílého', 'bílé', 'bílého', 'bílých']);
    assert.ok(!JSON.stringify(entries).includes('dům'));
});

test('all canonical verbs expose past and future without inventing a present for perfectives', () => {
    const { CZECH_VERB_DATA: data } = setup();
    for (const [id, entry] of Object.entries(data.entries)) {
        assert.ok(entry.past?.forms.SG.F, `${id}: missing past`);
        assert.equal(data.conjugation(id, 'future', entry.present ? 'imperfective' : 'perfective').length, 6);
        if (entry.present) assert.equal(data.conjugation(id, 'present', 'imperfective').length, 6);
        else assert.throws(() => data.conjugation(id, 'present', 'perfective'), /Unknown conjugation/);
    }
});
