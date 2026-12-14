const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const reviewPath = path.join(__dirname, '../../../lessons/B1/Grammar/shared/review.js');
const source = fs.readFileSync(reviewPath, 'utf8').replace(/^export /gm, '');

test('shared approvals export separately, preserve other words and invalidate on changes', () => {
    const context = {};
    vm.createContext(context);
    vm.runInContext(source, context);
    const result = vm.runInContext(`(() => {
        const key = "SHARED_VOCABULARY_DATABASE.entries[voda | water]";
        const item = { key, content: JSON.stringify({ czech: "voda", image: "water", forms: ["vody"] }) };
        const sentence = { key: "TOPIC_SENTENCE_DATABASE.entries[1:voda]", content: "sentence" };
        const approved = { [key]: fingerprint(key, item.content), [sentence.key]: fingerprint(sentence.key, sentence.content) };
        session = {
            items: [item, sentence],
            states: computeStates([item, sentence], approved),
            sharedReview: {
                prefix: "SHARED_VOCABULARY_DATABASE.entries[",
                approved: { "SHARED_VOCABULARY_DATABASE.entries[other]": "old" },
                variable: "SHARED_VOCABULARY_APPROVALS"
            },
            format: "js", variable: "TOPIC_REVIEW_APPROVALS.food_restaurant"
        };
        const code = buildCode();
        const nextTopic = computeStates([item], approved).get(key).done;
        const changed = computeStates([{ ...item, content: item.content + "changed" }], approved).get(key).done;
        const sentenceChanged = computeStates([{ ...sentence, content: "other sentence" }], approved).get(sentence.key).done;
        return { code, nextTopic, changed, sentenceChanged };
    })()`, context);
    assert.match(result.code, /window\.SHARED_VOCABULARY_APPROVALS =/);
    assert.match(result.code, /SHARED_VOCABULARY_DATABASE\.entries\[other\]/);
    assert.match(result.code, /window\.TOPIC_REVIEW_APPROVALS\.food_restaurant =/);
    assert.equal(result.nextTopic, true);
    assert.equal(result.changed, false);
    assert.equal(result.sentenceChanged, false);
});
