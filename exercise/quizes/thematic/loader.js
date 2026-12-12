(() => {
    const topic = document.body.dataset.topic;
    const content = window.TOPIC_CONTENT;
    if (!content || content.id !== topic || !content.title || !content.image || !Array.isArray(content.levels)) {
        throw new Error(`Missing or invalid quiz content for ${topic}.`);
    }
    const seen = new Set();
    const levels = {};
    content.levels.forEach((rows, index) => {
        if (!Array.isArray(rows) || rows.length < 4) throw new Error(`Not enough words for ${topic} level ${index + 1}.`);
        levels[index + 1] = {
            words: rows.map(([czech, english, sentence, rawAnswers]) => {
                const id = czech.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                    .toLocaleLowerCase('cs').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                const answers = Array.isArray(rawAnswers) ? rawAnswers : [rawAnswers];
                if (!id || seen.has(id) || !english || typeof sentence !== 'string'
                    || sentence.split('[___]').length !== 2 || answers.some(answer => !answer)) {
                    throw new Error(`Invalid or duplicate quiz entry: ${topic} / ${czech}.`);
                }
                seen.add(id);
                return { id, czech, english, sentence, answers, image: window.exerciseImageUrl(content.image) };
            })
        };
    });
    if (Object.keys(levels).length !== 6) throw new Error(`Expected six levels for ${topic}.`);
    window.TOPIC_DATABASE = { levels };
})();
