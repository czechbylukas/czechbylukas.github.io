const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const ids = [
    'numbers', 'food_restaurant', 'household', 'work', 'hobbies', 'travel_hotel',
    'health', 'shopping', 'authorities', 'education', 'weather', 'society_politics',
    'family', 'daily_routine', 'time_dates', 'transport', 'housing', 'nature'
];

function load(topic) {
    const context = {
        document: { body: { dataset: { topic } } },
        exerciseImageUrl: value => value
    };
    context.window = context;
    vm.createContext(context);
    for (const file of [path.join(root, 'vocabulary', 'nouns.js'),
        path.join(root, 'vocabulary', 'noun_declensions.js'), path.join(root, 'vocabulary', 'verbs.js'),
        path.join(root, 'vocabulary', 'review.js'), path.join(root, 'vocabulary', 'numerals.js'),
        path.join(root, 'vocabulary', 'adverbs.js'), path.join(root, 'vocabulary', 'thematic.js'),
        path.join(root, 'vocabulary', 'illustrations.js'),
        path.join(root, topic, 'combinations.js'), path.join(__dirname, 'loader.js')]) {
        vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
    }
    return context;
}

test('all topics have valid, uniquely identified content at all six levels', () => {
    for (const topic of ids) {
        const { TOPIC_DATABASE, TOPIC_CONTENT } = load(topic);
        assert.equal(TOPIC_CONTENT.id, topic);
        assert.equal(Object.keys(TOPIC_DATABASE.levels).length, 6);
        const words = Object.values(TOPIC_DATABASE.levels).flatMap(level => level.words);
        assert.equal(new Set(words.map(word => word.id)).size, words.length, topic);
        for (const word of words) {
            assert.ok(word.english.trim(), `${topic}: missing translation for ${word.id}`);
            assert.ok(word.image, `${topic}: missing image for ${word.id}`);
            assert.equal(word.sentence.split('[___]').length, 2, `${topic}: ${word.id}`);
            assert.ok(word.answers.every(answer => typeof answer === 'string' && answer.trim()), `${topic}: ${word.id}`);
        }
    }
});

test('sentence answers preserve inflections and accepted alternatives', () => {
    const food = load('food_restaurant').TOPIC_DATABASE.levels[1].words;
    assert.deepEqual(Array.from(food.find(word => word.czech === 'voda').answers), ['vody']);
    const family = load('family').TOPIC_DATABASE.levels[4].words;
    assert.deepEqual(Array.from(family.find(word => word.czech === 'mezigenerační vztah').answers),
        ['mezigeneračním vztahu', 'mezigeneračních vztazích']);
});

test('sentence review entries match each quiz sentence and its accepted answers', () => {
    for (const topic of ids) {
        const { TOPIC_DATABASE, TOPIC_SENTENCE_DATABASE } = load(topic);
        const words = Object.values(TOPIC_DATABASE.levels).flatMap(level => level.words);
        assert.equal(TOPIC_SENTENCE_DATABASE.entries.length, words.length, topic);
        for (const entry of TOPIC_SENTENCE_DATABASE.entries) {
            const word = TOPIC_DATABASE.levels[entry.level].words.find(item => item.id === entry.wordId);
            assert.equal(entry.sentence, word.sentence);
            assert.deepEqual(Array.from(entry.answers), Array.from(word.answers));
            assert.equal(entry.examples.length, word.answers.length);
        }
    }
});

test('thematic words use shared verb images and keep sentence reviews separate', () => {
    const context = load('daily_routine');
    const word = context.TOPIC_DATABASE.levels[1].words.find(item => item.czech === 'spát');
    const sentence = JSON.stringify(context.TOPIC_SENTENCE_DATABASE);
    assert.equal(word.image, context.CZECH_VERB_DATA.entries['spát'].past.image);
    context.CZECH_VERB_DATA.entries['spát'].past.image = 'updated-photo';
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'loader.js'), 'utf8'), context);
    assert.equal(context.TOPIC_DATABASE.levels[1].words.find(item => item.czech === 'spát').image, 'updated-photo');
    assert.equal(JSON.stringify(context.TOPIC_SENTENCE_DATABASE), sentence);
});

test('thematic sentences use the referenced shared verb forms', () => {
    const context = load('daily_routine');
    let word = context.TOPIC_DATABASE.levels[1].words.find(item => item.czech === 'pracovat');
    assert.deepEqual(Array.from(word.answers), ['pracuji', 'pracuju']);
    context.CZECH_VERB_DATA.entries.pracovat.present[2] =
        context.CZECH_VERB_DATA.entries.pracovat.present[2].replace('pracuju/pracuji', 'TEST1/TEST2');
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'loader.js'), 'utf8'), context);
    word = context.TOPIC_DATABASE.levels[1].words.find(item => item.czech === 'pracovat');
    assert.deepEqual(Array.from(word.answers), ['TEST2', 'TEST1']);
    assert.deepEqual(Array.from(context.TOPIC_SENTENCE_DATABASE.entries.find(item => item.wordId === word.id).answers),
        ['TEST2', 'TEST1']);
});

test('changing another shared verb form updates the word review but not the sentence review', () => {
    const context = load('daily_routine');
    const wordBefore = JSON.stringify(context.TOPIC_DATABASE.levels[1].words.find(item => item.czech === 'spát'));
    const sentenceBefore = JSON.stringify(context.TOPIC_SENTENCE_DATABASE);
    context.CZECH_VERB_DATA.entries['spát'].past.forms.SG.F = 'changed';
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'loader.js'), 'utf8'), context);
    const wordAfter = JSON.stringify(context.TOPIC_DATABASE.levels[1].words.find(item => item.czech === 'spát'));
    assert.notEqual(wordBefore, wordAfter);
    assert.equal(sentenceBefore, JSON.stringify(context.TOPIC_SENTENCE_DATABASE));
});

test('shared words retain the same review content across topics and invalidate when forms change', () => {
    const food = load('food_restaurant');
    const nature = load('nature');
    const review = context => context.SHARED_VOCABULARY_DATABASE.entries.find(entry => entry.czech === 'voda');
    assert.equal(JSON.stringify(review(food)), JSON.stringify(review(nature)));
    const before = JSON.stringify(review(food));
    const sentenceBefore = JSON.stringify(food.TOPIC_SENTENCE_DATABASE);
    food.CZECH_NOUN_DATA.thematic.voda.singular[1] = 'test';
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'loader.js'), 'utf8'), food);
    assert.notEqual(JSON.stringify(review(food)), before);
    assert.equal(JSON.stringify(food.TOPIC_SENTENCE_DATABASE), sentenceBefore);
});

test('shared noun forms include all cases without changing sentence answers', () => {
    const food = load('food_restaurant');
    const words = food.TOPIC_DATABASE.levels[1].words;
    const water = words.find(word => word.czech === 'voda');
    assert.deepEqual(Array.from(water.sharedForms.singular),
        ['voda', 'vody', 'vodě', 'vodu', 'vodo', 'vodě', 'vodou']);
    assert.deepEqual(Array.from(water.sharedForms.plural),
        ['vody', 'vod', 'vodám', 'vody', 'vody', 'vodách', 'vodami']);
    assert.deepEqual(Array.from(water.answers), ['vody']);
});

test('complete shared noun forms are reused across topics, including nominative and vocative', () => {
    const travel = load('travel_hotel');
    const housing = load('housing');
    const getRoom = context => context.SHARED_VOCABULARY_DATABASE.entries.find(entry => entry.czech === 'pokoj');
    assert.equal(JSON.stringify(getRoom(travel)), JSON.stringify(getRoom(housing)));
    const room = getRoom(housing).forms;
    assert.deepEqual(Array.from(room.singular), ['pokoj', 'pokoje', 'pokoji', 'pokoj', 'pokoji', 'pokoji', 'pokojem']);
    assert.deepEqual(Array.from(room.plural), ['pokoje', 'pokojů', 'pokojům', 'pokoje', 'pokoje', 'pokojích', 'pokoji']);
});

test('every thematic noun has all seven applicable cases and is linked to the shared table', () => {
    const seen = new Set();
    for (const topic of ids) {
        const context = load(topic);
        for (const [id, word] of Object.entries(context.CZECH_NOUN_DATA.words)) {
            const noun = context.CZECH_NOUN_DATA.thematic[word.noun];
            assert.ok(noun, id);
            assert.ok(noun.singular || noun.plural, id);
            for (const forms of [noun.singular, noun.plural]) {
                if (forms === null) {
                    assert.ok(noun.note, `${id}: unavailable number must be explained`);
                    continue;
                }
                assert.equal(forms.length, 7, id);
                assert.ok(forms.every(form => typeof form === 'string' && form.trim() && !/undefined|—/.test(form)), id);
            }
            const nominatives = [noun.singular?.[0], noun.plural?.[0]].filter(Boolean).flatMap(form => form.split(' / '));
            assert.ok(nominatives.includes(word.czech), `${id}: wrong noun/phrase agreement`);
        }
        for (const word of Object.values(context.TOPIC_DATABASE.levels).flatMap(level => level.words)) {
            const shared = context.CZECH_NOUN_DATA.words[`${word.czech} | ${word.english.toLocaleLowerCase('en')}`];
            if (!shared) continue;
            seen.add(shared.czech + ' | ' + shared.english);
            assert.equal(word.sharedForms, context.CZECH_NOUN_DATA.thematic[shared.noun]);
            assert.equal(word.sharedForms.partialDeclension, undefined);
            const approvedWord = context.SHARED_VOCABULARY_DATABASE.entries.find(entry =>
                entry.czech === word.czech && entry.english === word.english);
            assert.equal(approvedWord.forms, word.sharedForms, 'New forms must participate in review invalidation');
        }
    }
    assert.equal(seen.size, 478);
});

test('noun tables preserve irregular stems, body-part plurals, vocatives and borrowed nouns', () => {
    const { thematic } = load('health').CZECH_NOUN_DATA;
    assert.deepEqual(Array.from(thematic.ruka.plural),
        ['ruce', 'rukou', 'rukám', 'ruce', 'ruce', 'rukou / rukách', 'rukama']);
    assert.deepEqual(Array.from(thematic['dítě'].plural),
        ['děti', 'dětí', 'dětem', 'děti', 'děti', 'dětech', 'dětmi']);
    assert.equal(thematic['člověk'].singular[4], 'člověče');
    assert.equal(thematic['lidé'], thematic['člověk']);
    assert.equal(thematic['lidé'].plural[6], 'lidmi');
    assert.equal(thematic['otec'].singular[4], 'otče');
    assert.equal(thematic['dědeček'].plural[5], 'dědečcích');
    assert.equal(thematic['déšť'].singular[6], 'deštěm');
    assert.equal(thematic['sníh'].plural[5], 'snězích');
    assert.equal(thematic['dvojnásobek'].plural[5], 'dvojnásobcích');
    assert.deepEqual(Array.from(thematic.stipendium.plural),
        ['stipendia', 'stipendií', 'stipendiím', 'stipendia', 'stipendia', 'stipendiích', 'stipendii']);
    assert.equal(thematic.datum.singular[1], 'data');
    assert.equal(thematic['spánková deprivace'].singular[1], 'spánkové deprivace');
});

test('noun phrases agree in case and number while governed complements stay fixed', () => {
    const nouns = load('work').CZECH_NOUN_DATA.thematic;
    assert.deepEqual(Array.from(nouns['pracovní smlouva'].singular),
        ['pracovní smlouva', 'pracovní smlouvy', 'pracovní smlouvě', 'pracovní smlouvu',
            'pracovní smlouvo', 'pracovní smlouvě', 'pracovní smlouvou']);
    assert.equal(nouns['desetinné číslo'].plural[6], 'desetinnými čísly');
    assert.equal(nouns['pracovní a osobní život'].singular[1], 'pracovního a osobního života');
    assert.equal(nouns['integrovaný dopravní systém'].plural[5], 'integrovaných dopravních systémech');
    assert.equal(nouns['organoleptické vlastnosti'].singular[0], 'organoleptická vlastnost');
    assert.equal(nouns['provozní náklady'].plural[6], 'provozními náklady');
    assert.equal(nouns['péče o dítě'].singular[6], 'péčí o dítě');
    assert.equal(nouns['bezpečnost silničního provozu'].singular[2], 'bezpečnosti silničního provozu');
    assert.equal(nouns['storno podmínky'].plural[1], 'storno podmínek');
    assert.equal(nouns['odstoupení od smlouvy'].plural[2], 'odstoupením od smlouvy');
});

test('plural-only and singular-only meanings do not invent an unavailable number', () => {
    const nouns = load('shopping').CZECH_NOUN_DATA.thematic;
    for (const word of ['dveře', 'peníze', 'volby', 'zprávy', 'srážky']) {
        assert.equal(nouns[word].singular, null, word);
        assert.equal(nouns[word].plural.length, 7, word);
        assert.match(nouns[word].note, /jednotné|množné/);
    }
    assert.equal(nouns['peníze'].plural[6], 'penězi');
    assert.equal(nouns['dveře'].plural[6], 'dveřmi');
    assert.equal(nouns['boty'].singular[0], 'bota', 'A plural headword is not automatically plural-only');
    assert.equal(nouns['rodiče'].singular[0], 'rodič');
    assert.equal(nouns['zboží'].plural, null);
    assert.equal(nouns['náhradní rodinná péče'].plural, null);
});

test('all existing noun sentence answers remain valid without changing quiz grading', () => {
    for (const topic of ids) {
        const context = load(topic);
        for (const [id, , rawAnswers] of context.TOPIC_CONTENT.levels.flat()) {
            const shared = context.CZECH_NOUN_DATA.words[id];
            if (!shared) continue;
            const noun = context.CZECH_NOUN_DATA.thematic[shared.noun];
            const forms = [...noun.singular || [], ...noun.plural || []].flatMap(form => form.split(' / '));
            const answers = Array.isArray(rawAnswers) ? rawAnswers : [rawAnswers];
            for (const answer of answers) assert.ok(forms.includes(answer), `${topic}: ${id}: ${answer}`);
        }
    }
});

test('missing and malformed noun paradigms fail explicitly instead of hiding missing content', () => {
    const context = load('food_restaurant');
    const loader = fs.readFileSync(path.join(__dirname, 'loader.js'), 'utf8');
    context.CZECH_NOUN_DATA.thematic.voda.singular.pop();
    assert.throws(() => vm.runInContext(loader, context), /Unknown or invalid shared noun/);
    context.CZECH_NOUN_DATA.words['unknown | unknown'] = { czech: 'unknown', english: 'unknown' };
    const declensions = fs.readFileSync(path.join(root, 'vocabulary', 'noun_declensions.js'), 'utf8');
    assert.throws(() => vm.runInContext(declensions, context), /Missing thematic noun declension/);
});

test('hobby photos distinguish common activities and missing shared words fail explicitly', () => {
    const context = load('hobbies');
    const words = context.TOPIC_DATABASE.levels[1].words;
    assert.equal(new Set(words.map(word => word.image)).size, words.length);
    context.TOPIC_CONTENT.levels[0][0][0] = 'missing-word';
    assert.throws(() => vm.runInContext(fs.readFileSync(path.join(__dirname, 'loader.js'), 'utf8'), context),
        /Unknown shared word/);
});

test('food photos are word-specific and the same word reuses its picture in another topic', () => {
    const food = load('food_restaurant').TOPIC_DATABASE.levels[1].words;
    assert.equal(new Set(food.map(word => word.image)).size, food.length);
    const water = food.find(word => word.czech === 'voda').image;
    const nature = load('nature').TOPIC_DATABASE.levels[1].words;
    assert.equal(nature.find(word => word.czech === 'voda').image, water);
});

test('nature level one uses a separate picture for each word', () => {
    const words = load('nature').TOPIC_DATABASE.levels[1].words;
    assert.equal(new Set(words.map(word => word.image)).size, words.length);
});

test('every word uses a specific visual, shared senses reuse it and homonyms remain distinct', () => {
    const pictures = new Map();
    for (const topic of ids) {
        const context = load(topic);
        for (const level of Object.values(context.TOPIC_DATABASE.levels)) {
            for (const word of level.words) {
                assert.notEqual(word.image, context.TOPIC_CONTENT.image, `${topic}: ${word.czech}`);
                if (word.image.startsWith('data:')) {
                    const svg = decodeURIComponent(word.image.split(',')[1]);
                    assert.match(svg, /<svg /);
                    assert.ok(svg.includes(word.english.replace(/&/g, '&amp;')), `${topic}: ${word.czech}`);
                }
                const sense = `${word.czech} | ${word.english}`;
                if (pictures.has(sense)) assert.equal(word.image, pictures.get(sense), sense);
                pictures.set(sense, word.image);
            }
        }
    }
    assert.equal(pictures.size, 529);
    assert.notEqual(pictures.get('příloha | attachment'), pictures.get('příloha | side dish'));
    assert.notEqual(pictures.get('sprcha | shower'), pictures.get('přeháňka | shower'));
});

test('every thematic verb has shared past, present and future forms and separate review records', () => {
    const context = load('daily_routine');
    const entries = context.SHARED_VOCABULARY_DATABASE.entries;
    for (const [id, word] of Object.entries(context.CZECH_VERB_DATA.words)) {
        assert.ok(word.verb, id);
        for (const tense of ['past', 'present', 'future']) {
            const review = entries.find(entry => entry.id === `verb:${word.verb}:${tense}`);
            assert.ok(review?.forms, `${id}: ${tense}`);
        }
        assert.ok(!entries.some(entry => entry.id === id), 'No redundant whole-verb approval');
    }
});

test('invalid topic data fails instead of producing an empty quiz', () => {
    const context = {
        document: { body: { dataset: { topic: 'bad' } } },
        TOPIC_CONTENT: { id: 'bad', title: 'Bad', image: 'image', levels: [[]] },
        exerciseImageUrl: value => value
    };
    context.window = context;
    vm.createContext(context);
    assert.throws(() => vm.runInContext(fs.readFileSync(path.join(__dirname, 'loader.js'), 'utf8'), context), /Not enough words/);
});
