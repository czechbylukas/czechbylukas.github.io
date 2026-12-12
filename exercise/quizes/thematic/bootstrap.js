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
        await window.loadTopicScript(`../${topic}/combinations.js?v=20261212`);
        await window.loadTopicScript('loader.js?v=20261212');
        if (!window.TOPIC_DATABASE) throw new Error(`Quiz data could not be loaded: ${topic}`);
    };
})();
