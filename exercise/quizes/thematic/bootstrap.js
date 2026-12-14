(() => {
    const supported = new Set([
        'numbers', 'food_restaurant', 'household', 'work', 'hobbies', 'travel_hotel',
        'health', 'shopping', 'authorities', 'education', 'weather', 'society_politics',
        'family', 'daily_routine', 'time_dates', 'transport', 'housing', 'nature'
    ]);

    window.loadTopicScript = src => new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = () => reject(new Error(`Unable to load quiz script: ${src}`));
        document.body.appendChild(script);
    });

    window.loadTopicData = async topic => {
        if (!supported.has(topic)) throw new Error(`Unknown quiz topic: ${topic}`);
        document.body.dataset.topic = topic;
        await window.loadTopicScript('../vocabulary/approvals.js?v=20261214-2');
        await window.loadTopicScript('../vocabulary/nouns.js?v=20261214-4');
        await window.loadTopicScript('../vocabulary/noun_declensions.js?v=20261214-5');
        await window.loadTopicScript('../vocabulary/verbs.js?v=20261214-4');
        await window.loadTopicScript('../vocabulary/numerals.js?v=20261214-4');
        await window.loadTopicScript('../vocabulary/adverbs.js?v=20261214-4');
        await window.loadTopicScript('../vocabulary/review.js?v=20261214-4');
        await window.loadTopicScript('../vocabulary/illustrations.js?v=20261214-4');
        await window.loadTopicScript('../vocabulary/thematic.js?v=20261214-4');
        await window.loadTopicScript(`../${topic}/combinations.js?v=20261214`);
        await window.loadTopicScript('loader.js?v=20261214-5');
        if (!window.TOPIC_DATABASE) throw new Error(`Quiz data could not be loaded: ${topic}`);
    };
})();
