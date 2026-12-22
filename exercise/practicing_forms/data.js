(function (root) {
    'use strict';

    function casePreposition(caseId, nextWord) {
        const word = nextWord.toLocaleLowerCase();
        switch (caseId) {
        case 'case-2': return 'bez';
        case 'case-3': return /^(?:[kg]|[sšzž][^aáeéěiíoóuúůyý])/.test(word) ? 'ke' : 'k';
        case 'case-4': return 'pro';
        case 'case-5': return '';
        case 'case-6': return 'o';
        case 'case-7': return /^[sšzž]/.test(word) ? 'se' : 's';
        default: throw new Error('Unknown case: ' + caseId);
        }
    }

    function buildPracticeExercises(data) {
        const tests = data.tests.map(function (test) {
            return Object.assign({}, test, { items: [] });
        });
        const byId = new Map(tests.map(function (test) { return [test.id, test]; }));

        function add(testId, item) {
            const test = byId.get(testId);
            if (!test) throw new Error('Unknown exercise: ' + testId);
            test.items.push(item);
        }

        Object.entries(data.words).forEach(function (wordEntry) {
            const base = wordEntry[0];
            const word = wordEntry[1];
            Object.entries(word.cases || {}).forEach(function (caseEntry) {
                const caseId = caseEntry[0];
                const entry = caseEntry[1];
                if (entry.names) {
                    add(caseId + '-vocative', {
                        id: entry.id, base: base, prep: '', answer: entry.names.answer
                    });
                    return;
                }
                ['singular', 'plural'].forEach(function (number) {
                    const form = entry[number];
                    if (!form) throw new Error('Missing ' + number + ' for ' + base + ' (' + caseId + ')');
                    const sets = data.adjectiveForms[caseId] && data.adjectiveForms[caseId][number];
                    const adjectives = sets && sets[form.adjectiveSet];
                    if (!adjectives) throw new Error('Missing adjective set for ' + base + ' (' + caseId + ', ' + number + ')');

                    const noun = Object.assign({}, form);
                    delete noun.adjectiveSet;
                    delete noun.adjectiveAlternatives;
                    add(caseId + '-' + number, Object.assign({
                        id: entry.id, base: base, pattern: entry.pattern,
                        prep: casePreposition(caseId, form.answer)
                    }, noun));

                    const forms = Object.entries(adjectives).map(function (adjectiveEntry) {
                        const adjective = adjectiveEntry[0];
                        const value = adjectiveEntry[1];
                        const result = {
                            id: entry.id + '-' + adjective,
                            adjective: adjective,
                            answer: value + ' ' + form.answer
                        };
                        if (form.preferredAnswer) {
                            result.preferredAnswer = value + ' ' + form.preferredAnswer;
                        }
                        if (form.alternativeAnswers && (form.feedbackRule === 'both-forms' ||
                                (form.adjectiveAlternatives && form.adjectiveAlternatives.indexOf(adjective) !== -1))) {
                            result.alternativeAnswers = form.alternativeAnswers.map(function (alternative) {
                                return value + ' ' + alternative;
                            });
                        }
                        return result;
                    });
                    if (!forms.length) throw new Error('Empty adjective set for ' + base + ' (' + caseId + ', ' + number + ')');
                    add(caseId + '-adjective-' + number, {
                        id: entry.id, base: base, pattern: entry.pattern,
                        prep: casePreposition(caseId, forms[0].answer),
                        forms: forms
                    });
                });
            });
            Object.entries(word.tenses || {}).forEach(function (tenseEntry) {
                const testId = tenseEntry[0];
                const entry = tenseEntry[1];
                const persons = entry.forms.flatMap(function (form) {
                    return form.persons.map(function (person) {
                        return { person: person, answer: form.answer };
                    });
                });
                persons.sort(function (a, b) { return a.person.order - b.person.order; });
                persons.forEach(function (record) {
                    const form = Object.assign({}, record.person);
                    delete form.order;
                    add(testId, Object.assign(form, {
                        id: entry.id + '-' + form.id, verb: base,
                        meaning: entry.meaning, aspect: entry.aspect, answer: record.answer
                    }));
                });
            });
            (word.shopping || []).forEach(function (item) {
                add('shopping-questions', Object.assign({}, item, { base: base }));
            });
        });

        tests.forEach(function (test) {
            test.items.sort(function (a, b) {
                const left = a.id.match(/^(?:case-\d+|past-tense|present-tense|future-tense|shopping)-(\d+)/);
                const right = b.id.match(/^(?:case-\d+|past-tense|present-tense|future-tense|shopping)-(\d+)/);
                if (!left || !right) throw new Error('Invalid exercise item ID: ' + (!left ? a.id : b.id));
                return Number(left[1]) - Number(right[1]);
            });
        });
        return { groups: data.groups, tests: tests };
    }

    if (typeof module !== 'undefined' && module.exports) module.exports = buildPracticeExercises;
    else root.buildPracticeExercises = buildPracticeExercises;
}(typeof window !== 'undefined' ? window : globalThis));
