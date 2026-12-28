window.QuizRules = (() => {
    const settings = Object.freeze({ optionCount: 4, previousLevelProbability: 0.4 });
    const normalize = value => value.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('cs');

    function eligible(wordLevel, targetLevel, isSelected) {
        return Number(wordLevel) < Number(targetLevel) ||
            (Number(wordLevel) === Number(targetLevel) && isSelected());
    }

    function shuffle(items) {
        const result = [...items];
        for (let i = result.length - 1; i > 0; i--) {
            const index = Math.floor(Math.random() * (i + 1));
            [result[i], result[index]] = [result[index], result[i]];
        }
        return result;
    }

    function pick(current, earlier, previousId, getId = word => word.id) {
        const pool = current.length && earlier.length
            ? (Math.random() < settings.previousLevelProbability ? earlier : current)
            : current.length ? current : earlier;
        if (!pool.length) throw new Error('No selected vocabulary is available for this quiz.');
        const alternatives = pool.filter(word => getId(word) !== previousId);
        const candidates = alternatives.length ? alternatives : pool;
        return candidates[Math.floor(Math.random() * candidates.length)];
    }

    function options(answers, preferred, fallback = []) {
        if (!answers.length) throw new Error('A quiz question must have an accepted answer.');
        const seen = new Set(answers.map(normalize));
        const distractors = [];
        for (const pool of [preferred, fallback]) {
            for (const value of shuffle(pool)) {
                const key = normalize(value);
                if (key && !seen.has(key)) {
                    seen.add(key);
                    distractors.push(value);
                }
                if (distractors.length === settings.optionCount - 1) {
                    return shuffle([answers[0], ...distractors]);
                }
            }
        }
        throw new Error('Not enough distinct distractors to create four quiz options.');
    }

    return { settings, eligible, pick, options };
})();
