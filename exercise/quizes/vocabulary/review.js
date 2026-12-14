window.VocabularyReview = (() => {
    const database = 'SHARED_VOCABULARY_DATABASE';

    function verbEntries(infinitive, tense) {
        const id = infinitive.toLocaleLowerCase('cs');
        const data = window.CZECH_VERB_DATA;
        const entry = data.entries[id];
        if (!entry) throw new Error(`Unknown shared verb: ${infinitive}`);
        const row = entry.present || entry.perfective;
        const source = entry.past || data.entries[row?.[3]]?.past;
        const english = source?.translation || (id === 'být' ? 'to be' : null);
        const sharedWord = data.words[`${id} | ${english}`];
        const image = source?.image || (id === 'být' ? 'photo-1500648767791-00dcc994a43e' : null) ||
            (sharedWord ? window.VocabularyIllustrations.thematic(sharedWord) : null);
        if (!english || !image) throw new Error(`Missing shared verb meaning: ${infinitive}`);
        const prefix = `verb:${id}`;
        const entries = [{
            id: `${prefix}:image`, czech: id, english,
            label: 'Sdílený překlad a obrázek', image: window.exerciseImageUrl(image)
        }];
        const tenses = tense ? [tense] : ['past', 'present', 'future'];
        for (const current of tenses) {
            if (current === 'past' && entry.past) {
                entries.push({
                    id: `${prefix}:past`, czech: id, english, label: 'Sdílené tvary – minulý čas',
                    reflexive: entry.past.reflexive || '',
                    forms: entry.past.forms
                });
            } else if (current === 'present' && entry.present) {
                entries.push({
                    id: `${prefix}:present`, czech: id, english, label: 'Sdílené tvary – přítomný čas',
                    reflexive: id.endsWith(' se') ? 'se' : '',
                    forms: data.conjugation(id, 'present', 'imperfective')
                });
            } else if (current === 'future' && row) {
                entries.push({
                    id: `${prefix}:future`, czech: id, english, label: 'Sdílené tvary – budoucí čas',
                    reflexive: id.endsWith(' se') ? 'se' : '',
                    forms: data.conjugation(id, 'future', entry.present ? 'imperfective' : 'perfective')
                });
            } else if (!['past', 'present', 'future'].includes(current)) {
                throw new Error(`Unknown shared tense: ${current}`);
            }
        }
        return entries;
    }

    function animalEntries(animal) {
        return [{
            id: `noun:animal:${animal.id}:image`, czech: animal.nominative, english: animal.english,
            label: 'Sdílený překlad a obrázek', image: window.exerciseImageUrl(animal.image)
        }, {
            id: `noun:animal:${animal.id}:declension`, czech: animal.nominative, english: animal.english,
            label: 'Sdílené skloňování', gender: animal.gender, declension: animal.declension,
            alternatives: window.CZECH_NOUN_DATA.alternatives[animal.id] || {}
        }];
    }

    function questionEntries(word) {
        const entries = [{
            id: `question:${word.id}:image`, czech: word.czech, english: word.english,
            label: 'Sdílený překlad a ilustrace', image: word.image
        }];
        const base = window.CZECH_PRONOUN_DATA.base(word.czech);
        if (base) entries.push({
            id: `pronoun:${base}:declension`, czech: base, label: 'Sdílené skloňování zájmena',
            forms: window.CZECH_PRONOUN_DATA.declensions[base]
        });
        return entries;
    }

    function colourEntries(word) {
        return [{
            id: `adjective:${word.id}:image`, czech: word.czech, english: word.english,
            label: 'Sdílený překlad a barva', hex: word.hex
        }, {
            id: `adjective:${word.id}:declension`, czech: word.czech, english: word.english,
            label: 'Sdílené skloňování barvy',
            genders: window.CZECH_ADJECTIVE_DATA.genders,
            forms: window.CZECH_ADJECTIVE_DATA.cases.map(row => ({
                case: row.name,
                forms: row.examples.map(([suffix]) => window.CZECH_ADJECTIVE_DATA.form(word, suffix))
            }))
        }];
    }

    function register(entries) {
        const unique = new Map();
        for (const entry of entries) {
            const previous = unique.get(entry.id);
            if (previous && JSON.stringify(previous) !== JSON.stringify(entry)) {
                throw new Error(`Conflicting shared review entry: ${entry.id}`);
            }
            unique.set(entry.id, entry);
        }
        window[database] = { entries: [...unique.values()] };
    }

    function render(container, entries) {
        container.querySelectorAll('[data-shared-vocabulary-review]').forEach(node => node.remove());
        const block = document.createElement('section');
        block.dataset.sharedVocabularyReview = '';
        for (const entry of entries) {
            if (!window[database].entries.some(item => item.id === entry.id)) {
                throw new Error(`Unregistered shared review entry: ${entry.id}`);
            }
            const field = document.createElement('fieldset');
            field.className = 'border border-slate-700 rounded-lg p-2 mb-2 text-sm text-slate-200';
            field.dataset.reviewKey = `${database}.entries[${entry.id}]`;
            const legend = document.createElement('legend');
            legend.className = 'text-slate-400 text-xs';
            legend.textContent = entry.label;
            const description = document.createElement('p');
            description.textContent = `${entry.czech} · ${entry.english}`;
            field.append(legend, description);
            block.appendChild(field);
        }
        container.prepend(block);
        window.refreshQuizReview?.();
    }

    function options(page) {
        if (!['animals', 'past', 'present', 'future', 'questions', 'colours'].includes(page)) {
            throw new Error(`Unknown vocabulary review page: ${page}`);
        }
        return {
            approved: { ...window.REVIEW_APPROVALS, ...window.VOCABULARY_PAGE_APPROVALS[page] },
            variable: `VOCABULARY_PAGE_APPROVALS.${page}`,
            fileName: 'exercise/quizes/vocabulary/page_approvals.js',
            format: 'js',
            sharedReview: {
                prefix: `${database}.entries[`,
                approved: window.SHARED_VOCABULARY_APPROVALS,
                variable: 'SHARED_VOCABULARY_APPROVALS',
                fileName: 'exercise/quizes/vocabulary/approvals.js'
            }
        };
    }

    return { verbEntries, animalEntries, questionEntries, colourEntries, register, render, options };
})();
