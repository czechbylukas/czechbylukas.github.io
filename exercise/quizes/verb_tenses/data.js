(() => {
    const tense = document.body.dataset.tense;
    if (!['present', 'future'].includes(tense)) throw new Error(`Unknown tense: ${tense}`);

    // Infinitive, level, six present forms, and optionally the past-tense verb whose photograph is reused.
    const present = window.CZECH_VERB_DATA.presentOrder.map(id => window.CZECH_VERB_DATA.entries[id].present);
    const perfective = window.CZECH_VERB_DATA.perfectiveOrder.map(id => window.CZECH_VERB_DATA.entries[id].perfective);
    const sources = new Map(window.CZECH_GRAMMAR_DB.verbs.map(verb => [verb.infinitive.toLocaleLowerCase('cs'), verb]));
    sources.set('být', { translation: 'to be', image: window.exerciseImageUrl('photo-1500648767791-00dcc994a43e') });
    const slug = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-');

    function makeVerb([infinitive, level, , sourceName], aspect) {
        const source = sources.get(sourceName || infinitive);
        if (!source) throw new Error(`Missing photograph and translation for ${infinitive}.`);
        const reflexive = infinitive.endsWith(' se') ? 'se' : '';
        const answers = window.CZECH_VERB_DATA.conjugation(infinitive, tense, aspect);
        return {
            id: slug(infinitive), infinitive, english: source.translation, level, image: source.image,
            aspect, reflexive, forms: answers
        };
    }

    const verbs = present.map(row => makeVerb(row, 'imperfective'));
    if (tense === 'future') verbs.push(...perfective.map(row => makeVerb(row, 'perfective')));
    window.VERB_DATABASE = { verbs };
})();
