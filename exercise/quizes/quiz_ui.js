window.QuizUI = (() => {
    const levelNames = {
        1: { icon: '🌱', name: 'Začátečník', cefr: 'A1' },
        2: { icon: '🌿', name: 'Mírně pokročilý', cefr: 'A2' },
        3: { icon: '🌳', name: 'Středně pokročilý', cefr: 'B1' },
        4: { icon: '🦅', name: 'Vyšší střední', cefr: 'B2' },
        5: { icon: '👑', name: 'Pokročilý', cefr: 'C1' },
        6: { icon: '🐉', name: 'Mistr', cefr: 'C2' }
    };

    function renderLevelCards(levels, emptyMessage, onSelect) {
        const wordGrid = document.getElementById('demoCardsGrid');
        if (wordGrid && !document.getElementById('quizSelectionInstructions')) {
            const instructions = document.createElement('p');
            instructions.id = 'quizSelectionInstructions';
            instructions.className = 'bg-slate-900 border border-slate-600 rounded-xl p-3 mb-3 text-sm text-slate-200';
            instructions.textContent = 'Vyberte slova do kvízu: zaškrtněte slova, která už znáte i která se chcete naučit. Nezaškrtnutá slova z aktuální úrovně se do kvízu nezařadí. Od A2 se automaticky opakují také slova ze všech předchozích úrovní, bez ohledu na jejich zaškrtnutí (40 % otázek, pokud máte vybraná slova aktuální úrovně). Kliknutím na obrázek nebo slovo otevřete jeho vysvětlení. Potom stiskněte Start.';
            wordGrid.before(instructions);
        }
        const grid = document.getElementById('levelCards');
        grid.replaceChildren();
        if (!levels.length) {
            const message = document.createElement('div');
            message.className = 'col-span-2 text-center text-slate-400 text-sm py-4';
            message.textContent = emptyMessage;
            grid.appendChild(message);
            return;
        }
        levels.forEach(level => {
            const info = levelNames[level];
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'bg-slate-800 hover:bg-slate-700 border border-slate-600 p-3 rounded-xl flex flex-col items-center justify-center space-y-1 transition active:scale-95';
            button.innerHTML = `<span class="text-2xl">${info.icon}</span><span class="font-bold text-amber-400 text-sm">${info.cefr} – ${info.name}</span>`;
            button.onclick = () => onSelect(level);
            grid.appendChild(button);
        });
    }

    function updateKnownCardStyle(card, isKnown) {
        card.classList.toggle('opacity-40', !isKnown);
        card.classList.toggle('grayscale', !isKnown);
        card.classList.toggle('translate-y-1', !isKnown);
        card.classList.toggle('opacity-100', isKnown);
        card.classList.toggle('grayscale-0', isKnown);
        card.classList.toggle('translate-y-0', isKnown);
    }

    function sortKnownCards(grid) {
        [...grid.children]
            .sort((a, b) => Number(b.dataset.known === 'true') - Number(a.dataset.known === 'true'))
            .forEach(card => grid.appendChild(card));
    }

    function createWordCard({ type, id, word, translation, image, defaultKnown, reviewKey, onOpen, onChange, spokenWord = word }) {
        const isKnown = window.isPracticeWordKnown(type, id, defaultKnown);
        const card = document.createElement('div');
        card.className = 'bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl p-3 flex items-center justify-between gap-2 cursor-pointer transition active:scale-95 group';
        card.dataset.reviewKey = reviewKey;
        card.dataset.known = String(isKnown);
        card.tabIndex = 0;
        card.onclick = onOpen;
        card.onkeydown = event => {
            if (event.target === card && (event.key === 'Enter' || event.key === ' ')) {
                event.preventDefault();
                onOpen();
            }
        };
        updateKnownCardStyle(card, isKnown);

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = isKnown;
        checkbox.disabled = !window.isPracticeSelectionsReady();
        checkbox.setAttribute('aria-label', `Zařadit do kvízu: ${word}`);
        checkbox.className = 'h-7 w-7 shrink-0 accent-amber-500 cursor-pointer';
        checkbox.onclick = event => event.stopPropagation();
        checkbox.onchange = () => {
            window.setPracticeWordKnown(type, id, checkbox.checked);
            card.dataset.known = String(checkbox.checked);
            updateKnownCardStyle(card, checkbox.checked);
            sortKnownCards(card.parentElement);
            onChange();
        };
        const knownLabel = document.createElement('label');
        knownLabel.className = 'inline-flex flex-col items-center justify-center gap-1 shrink-0 min-h-[44px] min-w-[44px] p-2 rounded-lg hover:bg-slate-600 cursor-pointer text-xs text-slate-300';
        knownLabel.onclick = event => event.stopPropagation();
        knownLabel.append(checkbox, document.createTextNode('Do kvízu'));

        const details = document.createElement('div');
        details.className = 'flex items-center space-x-3 overflow-hidden';
        const picture = document.createElement('img');
        picture.src = image;
        picture.alt = word;
        picture.className = 'w-12 h-12 rounded-lg object-cover border border-slate-600 shrink-0';
        const text = document.createElement('div');
        text.className = 'overflow-hidden';
        const title = document.createElement('div');
        title.className = 'font-bold text-slate-100 text-sm truncate';
        title.textContent = word;
        const subtitle = document.createElement('div');
        subtitle.className = 'text-xs text-amber-400';
        subtitle.textContent = translation;
        text.append(title, subtitle);
        details.append(picture, text);

        const audio = document.createElement('button');
        audio.type = 'button';
        audio.title = 'Přehrát výslovnost';
        audio.setAttribute('aria-label', `Přehrát ${word}`);
        audio.className = 'p-2 ml-2 rounded-lg bg-slate-900/60 hover:bg-amber-500 hover:text-slate-900 text-slate-300 border border-slate-700 transition flex items-center justify-center shrink-0';
        audio.textContent = '🔊';
        audio.onclick = event => speakCzech(spokenWord, event);
        card.append(knownLabel, details, audio);
        return card;
    }

    function updateStartButton(hasWords, emptyMessage) {
        const button = document.getElementById('startPracticeButton');
        button.disabled = !hasWords;
        button.textContent = hasWords ? 'Start' : emptyMessage;
        button.classList.toggle('opacity-50', !hasWords);
        button.classList.toggle('cursor-not-allowed', !hasWords);
    }

    function updateModeButtons(mode) {
        document.getElementById('modeVocabBtn').setAttribute('aria-pressed', String(mode === 'vocab'));
        document.getElementById('modeGrammarBtn').setAttribute('aria-pressed', String(mode === 'grammar'));
    }

    function resetLevelSelection() {
        document.getElementById('demoVocabStep').classList.add('hidden');
        document.getElementById('levelSelectStep').classList.remove('hidden');
    }

    function createScore(element) {
        let correct = 0;
        let answered = 0;
        function render() {
            element.textContent = `⭐ Skóre: ${correct}/${answered}`;
        }
        return {
            reset() {
                correct = 0;
                answered = 0;
                render();
            },
            record(isCorrect) {
                answered++;
                if (isCorrect) correct++;
                render();
            }
        };
    }

    function renderChoices(workspace, options, onSelect) {
        const grid = document.createElement('div');
        grid.className = 'grid grid-cols-2 gap-2.5 w-full';
        options.forEach((option, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'bg-slate-900 hover:bg-blue-600/30 border-2 border-slate-700 hover:border-blue-500 font-bold py-2 px-3 rounded-xl text-sm transition active:scale-95 text-slate-100 flex items-center space-x-2 justify-start';
            const letter = document.createElement('span');
            letter.className = 'bg-slate-800 text-amber-400 border border-slate-600 text-xs px-2 py-0.5 rounded-md font-extrabold shrink-0';
            letter.textContent = ['A', 'B', 'C', 'D'][index];
            const label = document.createElement('span');
            label.className = 'truncate';
            label.textContent = option || '—';
            button.append(letter, label);
            button.onclick = () => onSelect(option);
            grid.appendChild(button);
        });
        workspace.appendChild(grid);
    }

    function renderCorrection(workspace, sentence, options, onSelect, instructionText = 'Oprav chybu ve větě:') {
        const container = document.createElement('div');
        container.className = 'w-full';
        const instruction = document.createElement('p');
        instruction.className = 'text-center text-sm font-bold text-amber-400 mb-2';
        instruction.textContent = instructionText;
        container.appendChild(instruction);
        renderChoices(container, options, onSelect);
        workspace.appendChild(container);
        document.getElementById('sentenceDisplay').textContent = sentence;
    }

    function renderTrueFalse(workspace, onSelect) {
        const grid = document.createElement('div');
        grid.className = 'grid grid-cols-2 gap-3 w-full';
        [
            { label: 'Správně', value: true, colors: 'bg-green-900/40 hover:bg-green-600 border-green-600 text-green-100' },
            { label: 'Špatně', value: false, colors: 'bg-red-900/40 hover:bg-red-600 border-red-600 text-red-100' }
        ].forEach(choice => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `${choice.colors} border-2 font-bold py-3 rounded-xl text-base transition active:scale-95`;
            button.textContent = choice.label;
            button.onclick = () => onSelect(choice.value);
            grid.appendChild(button);
        });
        workspace.appendChild(grid);
    }

    function createTypingControls(placeholder, submitText, useForm) {
        const wrapper = document.createElement(useForm ? 'form' : 'div');
        wrapper.className = 'quiz-typing-controls';
        const input = document.createElement('input');
        input.type = 'text';
        input.id = 'typeInput';
        input.placeholder = placeholder;
        input.className = 'w-full bg-slate-900 border-2 border-slate-700 focus:border-amber-400 rounded-xl px-4 py-2.5 text-slate-100 font-bold outline-none text-center text-lg';
        const button = document.createElement('button');
        button.type = useForm ? 'submit' : 'button';
        button.className = 'bg-amber-500 hover:bg-amber-400 text-slate-900 font-extrabold px-5 rounded-xl text-base transition active:scale-95 shrink-0';
        button.textContent = submitText;
        const controls = document.createElement('div');
        controls.className = 'flex space-x-2 w-full min-w-0';
        controls.append(input, button);
        wrapper.append(createCzechKeyboard(input), controls);
        return { wrapper, input, button };
    }

    function createCzechKeyboard(input) {
        const keyboard = document.createElement('aside');
        keyboard.className = 'quiz-czech-keyboard';
        keyboard.setAttribute('aria-label', 'České znaky');
        const heading = document.createElement('p');
        heading.textContent = 'České znaky';
        const keys = document.createElement('div');
        keys.className = 'quiz-czech-keys';
        const letters = [...'áčďéěíňóřšťúůýž'].map(letter => {
            const key = document.createElement('button');
            key.type = 'button';
            key.textContent = letter;
            key.setAttribute('aria-label', `Vložit ${letter}`);
            key.onmousedown = event => event.preventDefault();
            key.onclick = () => {
                if (input.disabled || input.readOnly || !input.isConnected) return;
                input.setRangeText(key.textContent, input.selectionStart, input.selectionEnd, 'end');
                input.dispatchEvent(new Event('input', { bubbles: true }));
                input.focus({ preventScroll: true });
            };
            keys.appendChild(key);
            return key;
        });
        const uppercase = document.createElement('button');
        uppercase.type = 'button';
        uppercase.textContent = 'ABC';
        uppercase.setAttribute('aria-label', 'Velká písmena');
        uppercase.setAttribute('aria-pressed', 'false');
        uppercase.onmousedown = event => event.preventDefault();
        uppercase.onclick = () => {
            const enabled = uppercase.getAttribute('aria-pressed') !== 'true';
            uppercase.setAttribute('aria-pressed', String(enabled));
            letters.forEach(key => {
                key.textContent = enabled ? key.textContent.toLocaleUpperCase('cs') : key.textContent.toLocaleLowerCase('cs');
                key.setAttribute('aria-label', `Vložit ${key.textContent}`);
            });
        };
        keyboard.append(heading, keys, uppercase);
        return keyboard;
    }

    function normalizeAnswer(text) {
        return text.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('cs');
    }

    function showFormRetry(input, message) {
        const dialog = document.createElement('dialog');
        dialog.className = 'quiz-retry-dialog';
        dialog.setAttribute('role', 'alertdialog');
        dialog.setAttribute('aria-labelledby', 'quiz-retry-message');
        const text = document.createElement('p');
        text.id = 'quiz-retry-message';
        text.textContent = message;
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Zkusit znovu';
        button.addEventListener('click', () => dialog.close());
        dialog.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                event.preventDefault();
                dialog.close();
            }
        });
        dialog.addEventListener('close', () => {
            dialog.remove();
            if (input.isConnected && !input.disabled) {
                input.focus();
                input.select();
            }
        });
        dialog.append(text, button);
        document.body.appendChild(dialog);
        dialog.showModal();
        button.focus();
    }

    function resetFeedback(feedback, next) {
        feedback.className = 'min-h-[40px] py-1.5 rounded-xl border text-sm font-bold flex items-center justify-center px-4 transition-all opacity-0 invisible text-center';
        next.classList.add('invisible');
    }

    function showNextButton(next, focus) {
        next.classList.remove('invisible');
        if (focus) next.focus({ preventScroll: true });
    }

    function showFeedback(feedback, isCorrect, incorrectMessage) {
        feedback.className = 'min-h-[40px] py-1.5 rounded-xl border text-sm font-bold flex items-center justify-center px-4 transition-all opacity-100 visible text-center';
        feedback.classList.add(...(isCorrect
            ? ['bg-green-950/80', 'border-green-600', 'text-green-200']
            : ['bg-red-950/80', 'border-red-600', 'text-red-200']));
        feedback.textContent = isCorrect ? '✔ Správně!' : incorrectMessage;
    }

    function speakCzech(text, event) {
        if (event) event.stopPropagation();
        CzechSpeech.speak(text, { rate: 0.9 });
    }

    return { levelNames, renderLevelCards, createWordCard, sortKnownCards, updateStartButton, updateModeButtons, resetLevelSelection, createScore, renderChoices, renderCorrection, renderTrueFalse, createTypingControls, normalizeAnswer, showFormRetry, resetFeedback, showNextButton, showFeedback, speakCzech };
})();
