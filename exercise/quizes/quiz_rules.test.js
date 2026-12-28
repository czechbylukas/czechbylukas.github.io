const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function rules() {
    const context = {};
    context.window = context;
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'quiz_rules.js'), 'utf8'), context);
    return context;
}

test('four distinct options include the target even with one, two or three selected words', () => {
    const { QuizRules } = rules();
    for (const count of [1, 2, 3]) {
        const selected = ['pes', 'kočka', 'kůň'].slice(0, count);
        const result = QuizRules.options(['pes', 'PES'], selected, ['pes', 'kočka', 'kůň', 'kráva', 'ovce']);
        assert.equal(result.length, 4);
        assert.equal(new Set(result.map(word => word.toLowerCase())).size, 4);
        assert.ok(result.includes('pes'));
    }
    assert.throws(() => QuizRules.options(['pes'], ['pes', 'kočka']), /four quiz options/);
});

test('selection uses earlier vocabulary on exactly 40 percent of probability range', () => {
    const context = rules();
    const current = [{ id: 'current' }];
    const earlier = [{ id: 'earlier' }];
    let earlierCount = 0;
    for (let i = 0; i < 100; i++) {
        vm.runInContext(`Math.random = () => ${i / 100}`, context);
        if (context.QuizRules.pick(current, earlier, 'current').id === 'earlier') earlierCount++;
    }
    assert.equal(earlierCount, 40);
    assert.equal(context.QuizRules.pick(current, []).id, 'current');
    assert.equal(context.QuizRules.pick([], earlier).id, 'earlier');
    assert.throws(() => context.QuizRules.pick([], []), /No selected vocabulary/);
});

test('distractors exclude every accepted variant and prefer the supplied vocabulary', () => {
    const { QuizRules } = rules();
    const options = QuizRules.options(['píšu', 'píši'], ['píši', 'píšeš', 'píše', 'píšeme'], ['spím']);
    assert.equal(options.length, 4);
    assert.ok(!options.includes('píši') && !options.includes('spím'));
});

test('earlier vocabulary is eligible even when every checkbox is unchecked', () => {
    const { QuizRules } = rules();
    for (let target = 2; target <= 6; target++) {
        for (let earlier = 1; earlier < target; earlier++) {
            assert.equal(QuizRules.eligible(earlier, target, () => {
                throw new Error('Earlier vocabulary must not consult selections.');
            }), true);
        }
        assert.equal(QuizRules.eligible(target, target, () => false), false);
        assert.equal(QuizRules.eligible(target, target, () => true), true);
        assert.equal(QuizRules.eligible(target + 1, target, () => true), false);
    }
    assert.equal(QuizRules.eligible(1, 1, () => false), false);
});
