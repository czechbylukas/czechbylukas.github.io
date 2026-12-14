window.QuizSentenceReview = (() => {
    let api = null;

    function updateButtons() {
        document.querySelectorAll('[data-approve-sentences]').forEach(button => {
            button.hidden = !api || !api.isReviewTeacher();
        });
    }

    function init(reviewApi) {
        api = reviewApi;
        window.addEventListener('hacz-auth-changed', updateButtons);
        updateButtons();
    }

    function render(container, entries, database) {
        container.replaceChildren();
        const heading = document.createElement('h3');
        heading.className = 'font-bold text-amber-400 mt-4 mb-2';
        heading.textContent = 'Věty ke kontrole';
        container.append(heading);

        if (entries.length > 1) {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.approveSentences = '';
            button.className = 'bg-slate-700 hover:bg-slate-600 rounded-lg px-3 py-1 mb-2 text-sm';
            button.textContent = 'Schválit všechny věty';
            button.hidden = true;
            button.addEventListener('click', () => {
                if (!api) throw new Error('Sentence review is not initialized.');
                api.approveReviewItems(entries.map(entry => `${database}.entries[${entry.id}]`));
            });
            container.append(button);
        }

        entries.forEach(entry => {
            const field = document.createElement('fieldset');
            field.className = 'border border-slate-700 rounded-lg p-2 mb-2 text-sm text-slate-200';
            field.dataset.reviewKey = `${database}.entries[${entry.id}]`;
            const label = document.createElement('legend');
            label.className = 'text-slate-400 text-xs';
            label.textContent = entry.label;
            const text = document.createElement('p');
            text.textContent = entry.examples.join(' / ');
            field.append(label, text);
            container.append(field);
        });
        updateButtons();
        if (api) api.refreshReview();
    }

    return { init, render };
})();
