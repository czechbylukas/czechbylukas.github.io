(() => {
    const topic = document.body.dataset.topic;
    const content = window.TOPIC_CONTENT;
    if (!content || content.id !== topic || !content.title || !content.image || !Array.isArray(content.levels)) {
        throw new Error(`Missing or invalid quiz content for ${topic}.`);
    }
    const seen = new Set();
    const metadata = new Map();
    const sharedEntries = [];
    const levels = {};
    content.levels.forEach((rows, index) => {
        if (!Array.isArray(rows) || rows.length < 4) throw new Error(`Not enough words for ${topic} level ${index + 1}.`);
        levels[index + 1] = {
            words: rows.map(([wordKey, sentence, rawAnswers]) => {
                const shared = window.CZECH_TOPIC_WORDS[wordKey];
                if (!shared) throw new Error(`Unknown shared word: ${topic} / ${wordKey}`);
                const { czech, english } = shared;
                const id = czech.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                    .toLocaleLowerCase('cs').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                let answers;
                if (rawAnswers && typeof rawAnswers === 'object' && !Array.isArray(rawAnswers)) {
                    if (!shared.verb || rawAnswers.tense !== 'present'
                        || !Number.isInteger(rawAnswers.person) || rawAnswers.person < 0 || rawAnswers.person > 5) {
                        throw new Error(`Invalid shared form reference: ${topic} / ${czech}`);
                    }
                    const forms = window.CZECH_VERB_DATA.conjugation(shared.verb, rawAnswers.tense, 'imperfective')[rawAnswers.person];
                    if (rawAnswers.variants !== undefined) {
                        if (!Array.isArray(rawAnswers.variants) || !rawAnswers.variants.length ||
                            rawAnswers.variants.some(index => !Number.isInteger(index) || !forms[index])) {
                            throw new Error(`Invalid shared form variants: ${topic} / ${czech}`);
                        }
                        answers = rawAnswers.variants.map(index => forms[index]);
                    } else {
                        answers = forms;
                    }
                } else {
                    answers = Array.isArray(rawAnswers) ? rawAnswers : [rawAnswers];
                }
                if (!id || seen.has(id) || !english || typeof sentence !== 'string'
                    || sentence.split('[___]').length !== 2 || !answers.length
                    || answers.some(answer => typeof answer !== 'string' || !answer)) {
                    throw new Error(`Invalid or duplicate quiz entry: ${topic} / ${czech}.`);
                }
                seen.add(id);
                const photoVerb = shared.imageVerb || shared.verb;
                const verb = photoVerb && window.CZECH_VERB_DATA.entries[photoVerb]?.past;
                if (photoVerb && !verb) throw new Error(`Unknown shared photo: ${photoVerb}`);
                if (shared.verb && (verb.infinitive.toLocaleLowerCase('cs') !== czech.toLocaleLowerCase('cs')
                    || verb.translation.toLocaleLowerCase('en') !== english.toLocaleLowerCase('en'))) {
                    throw new Error(`Shared verb meaning does not match: ${topic} / ${czech}`);
                }
                metadata.set(id, shared);
                const word = { id, czech, english, sentence, answers,
                    image: window.exerciseImageUrl(shared.image || verb?.image ||
                        window.VocabularyIllustrations.thematic(shared)) };
                if (shared.noun) {
                    const noun = window.CZECH_NOUN_DATA.thematic[shared.noun];
                    if (!noun || shared.noun !== czech || (!noun.singular && !noun.plural) ||
                        [noun.singular, noun.plural].some(forms => forms !== null &&
                            (!Array.isArray(forms) || forms.length !== 7 ||
                                forms.some(form => typeof form !== 'string' || !form.trim())))) {
                        throw new Error(`Unknown or invalid shared noun: ${topic} / ${czech}`);
                    }
                    word.sharedForms = noun;
                }
                if (shared.verb) {
                    word.sharedForms = {
                        past: verb.forms,
                        reflexive: verb.reflexive
                    };
                    const entry = window.CZECH_VERB_DATA.entries[shared.verb];
                    if (entry.present) {
                        word.sharedForms.present = window.CZECH_VERB_DATA.conjugation(shared.verb, 'present', 'imperfective');
                        word.sharedForms.future = window.CZECH_VERB_DATA.conjugation(shared.verb, 'future', 'imperfective');
                    }
                    if (entry.perfective) {
                        word.sharedForms.perfectiveFuture = window.CZECH_VERB_DATA.conjugation(shared.verb, 'future', 'perfective');
                    }
                }
                const sharedWord = { id: wordKey, czech, english,
                    image: word.image };
                if (word.sharedForms) sharedWord.forms = word.sharedForms;
                if (shared.verb) sharedEntries.push(...window.VocabularyReview.verbEntries(shared.verb));
                else sharedEntries.push(sharedWord);
                return word;
            })
        };
    });
    if (Object.keys(levels).length !== 6) throw new Error(`Expected six levels for ${topic}.`);
    window.TOPIC_WORD_METADATA = metadata;
    window.VocabularyReview.register(sharedEntries);
    window.TOPIC_DATABASE = { levels };
    window.TOPIC_SENTENCE_DATABASE = {
        entries: Object.entries(levels).flatMap(([level, data]) => data.words.map(word => ({
            id: `${level}:${word.id}`,
            wordId: word.id,
            level: Number(level),
            label: word.czech,
            sentence: word.sentence,
            answers: word.answers,
            examples: word.answers.map(answer => word.sentence.replace('[___]',
                word.sentence.startsWith('[___]') ? answer.charAt(0).toLocaleUpperCase('cs') + answer.slice(1) : answer))
        })))
    };
})();
