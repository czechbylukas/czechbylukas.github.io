(() => {
    const words = {};
    for (const data of [window.CZECH_NOUN_DATA, window.CZECH_VERB_DATA,
        window.CZECH_NUMERAL_DATA, window.CZECH_ADVERB_DATA]) {
        for (const [id, word] of Object.entries(data.words)) {
            if (words[id]) throw new Error(`Duplicate shared vocabulary ID: ${id}`);
            words[id] = word;
        }
    }
    window.CZECH_TOPIC_WORDS = words;
})();
