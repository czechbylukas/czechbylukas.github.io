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
    for (const file of [path.join(root, topic, 'combinations.js'), path.join(__dirname, 'loader.js')]) {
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
