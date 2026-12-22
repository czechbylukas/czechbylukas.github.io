(function () {
    'use strict';

    const userRoot = 'users';
    const statusEl = document.getElementById('app-message');
    const checklistEl = document.getElementById('checklist');
    const groupsEl = document.getElementById('exercise-groups');
    const testPanelEl = document.getElementById('test-panel');
    const questionsEl = document.getElementById('questions');
    const saveStatusEl = document.getElementById('save-status');
    const pendingSaves = new Map();
    const saveTimers = new Map();
    const failedSaves = new Set();
    let exerciseData;
    let currentUser;
    let currentTest;
    let studentTests = {};
    let publishedFeedback = {};
    let reviewRequests = {};
    let creditBalance = null;
    let creditRef;
    let requestRef;
    let feedbackRef;
    let submitting = false;
    let requestsLoaded = false;
    let questionRows = [];
    let answerEntries = new Map();

    function setMessage(message, isError) {
        statusEl.textContent = message;
        statusEl.classList.toggle('error', Boolean(isError));
        statusEl.hidden = !message;
    }

    function getSavedAnswer(testId, itemId) {
        const test = studentTests[testId];
        const answers = test && test.answers;
        return answers && answers[itemId] ? answers[itemId] : null;
    }

    // The word after the adjective is shown filled in, so only the adjective is typed.
    function nounOf(answer) {
        return String(answer || '').split(' ').slice(1).join(' ');
    }

    function expandForm(item, form) {
        return Object.assign({}, item, form, { forms: undefined, noun: nounOf(form.answer) });
    }

    function getTestItems(test) {
        return test.items.flatMap(function (item) {
            if (!Array.isArray(item.forms)) return [item];
            return item.forms.map(function (form) {
                return expandForm(item, form);
            });
        });
    }

    function isUsableTenseForm(item) {
        return item.type !== 'aspect' && item.answer && item.answer !== '-';
    }

    function selectionRank(test, item) {
        const key = currentUser.uid + ':' + test.id + ':' + item.id;
        let hash = 2166136261;
        for (let i = 0; i < key.length; i += 1) {
            hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
        }
        return hash >>> 0;
    }

    function requiredTenseIds(test) {
        const byVerb = new Map();
        test.items.forEach(function (item) {
            if (!isUsableTenseForm(item)) return;
            if (!byVerb.has(item.verb)) byVerb.set(item.verb, []);
            byVerb.get(item.verb).push(item);
        });
        const required = new Set();
        byVerb.forEach(function (items) {
            items.sort(function (a, b) {
                return selectionRank(test, a) - selectionRank(test, b) || a.id.localeCompare(b.id);
            });
            items.slice(0, test.id === 'present-tense' ? 2 : 1).forEach(function (item) {
                required.add(item.id);
            });
        });
        test.items.forEach(function (item) {
            if (item.type === 'aspect') required.add(item.id);
        });
        return required;
    }

    function getCountedItems(test) {
        const items = getTestItems(test);
        if (test.group !== 'tenses') return items;
        const required = requiredTenseIds(test);
        return items.filter(function (item) { return required.has(item.id); });
    }

    function composeAnswer(item, typed) {
        const text = String(typed || '').trim();
        if (!text) return '';
        return item.noun ? text + ' ' + item.noun : text;
    }

    function typedPart(item, savedValue) {
        const value = String(savedValue || '').trim();
        const suffix = item.noun ? ' ' + item.noun : '';
        return suffix && value.endsWith(suffix) ? value.slice(0, -suffix.length) : value;
    }

    function getPublishedReview(testId, itemId, answerValue) {
        const review = publishedFeedback[testId] && publishedFeedback[testId].items &&
            publishedFeedback[testId].items[itemId];
        return review && review.studentAnswer === String(answerValue || '').trim() ? review : null;
    }

    function getProgress(test) {
        let answered = 0;
        let reviewed = 0;
        let correct = 0;
        const counted = getCountedItems(test);
        counted.forEach(function (item) {
            const answer = getSavedAnswer(test.id, item.id);
            if (answer && String(answer.value || '').trim()) {
                answered += 1;
                const review = getPublishedReview(test.id, item.id, answer.value);
                if (review && (review.result === 'correct' || review.result === 'incorrect')) {
                    reviewed += 1;
                    if (review.result === 'correct') correct += 1;
                }
            }
        });
        return { answered: answered, total: counted.length, reviewed: reviewed, correct: correct };
    }

    function getTestLabel(test) {
        if (test.group === 'cases') {
            if (test.stage === 'names') return test.caseTitle;
            const caseNumber = test.caseId.slice('case-'.length);
            const number = test.stage.indexOf('singular') !== -1 ? 'singular' : 'plural';
            const adjective = test.stage.indexOf('adjective') !== -1 ? ' adjective' : '';
            return caseNumber + 'p ' + number + adjective;
        }
        return test.title;
    }

    function createTestCard(test) {
        const progress = getProgress(test);
        const complete = progress.answered === progress.total;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'exercise-card' + (complete ? ' is-complete' : '');
        button.setAttribute('aria-label', getTestLabel(test) + ': ' + progress.answered + ' of ' + progress.total + ' answered');

        const check = document.createElement('span');
        check.className = 'check-mark';
        check.textContent = complete ? '✓' : '';
        const copy = document.createElement('span');
        copy.className = 'exercise-card-copy';
        const title = document.createElement('strong');
        title.textContent = getTestLabel(test);
        const detail = document.createElement('span');
        detail.textContent = progress.answered + ' / ' + progress.total + ' answered';
        copy.append(title, detail);
        button.append(check, copy);
        button.addEventListener('click', function () {
            openTest(test);
        });
        return button;
    }

    // One row per case, with columns: singular, plural, adjective singular, adjective plural.
    function renderCaseGrid(list, tests) {
        list.classList.add('case-grid');
        ['', 'Singular', 'Plural', 'Adjective singular', 'Adjective plural'].forEach(function (label) {
            const head = document.createElement('span');
            head.className = 'case-grid-head';
            head.textContent = label;
            list.appendChild(head);
        });
        const caseIds = [];
        tests.forEach(function (test) {
            if (caseIds.indexOf(test.caseId) === -1) caseIds.push(test.caseId);
        });
        caseIds.forEach(function (caseId) {
            const caseTests = tests.filter(function (test) {
                return test.caseId === caseId;
            });
            const label = document.createElement('span');
            label.className = 'case-grid-label';
            label.textContent = caseTests[0].caseTitle;
            list.appendChild(label);
            ['singular', 'plural', 'adjective-singular', 'adjective-plural'].forEach(function (stage) {
                const test = caseTests.find(function (item) {
                    return item.stage === stage;
                }) || (stage === 'singular' ? caseTests.find(function (item) {
                    return item.stage === 'names';
                }) : null);
                list.appendChild(test ? createTestCard(test) : document.createElement('span'));
            });
        });
    }

    function renderChecklist() {
        groupsEl.replaceChildren();
        exerciseData.groups.forEach(function (group) {
            const groupSection = document.createElement('section');
            groupSection.className = 'exercise-group';
            const heading = document.createElement('h3');
            heading.className = 'group-title';
            heading.textContent = group.title;
            const list = document.createElement('div');
            list.className = 'exercise-list';

            const tests = exerciseData.tests.filter(function (test) {
                return test.group === group.id;
            }).sort(function (left, right) {
                if (group.id !== 'cases') return 0;
                const leftCase = Number(left.caseId.slice('case-'.length));
                const rightCase = Number(right.caseId.slice('case-'.length));
                if (leftCase !== rightCase) return leftCase - rightCase;
                const stages = ['singular', 'plural', 'adjective-singular', 'adjective-plural', 'names'];
                return stages.indexOf(left.stage) - stages.indexOf(right.stage);
            });
            if (group.id === 'cases') {
                renderCaseGrid(list, tests);
            } else {
                tests.forEach(function (test) {
                    list.appendChild(createTestCard(test));
                });
            }

            groupSection.append(heading, list);
            groupsEl.appendChild(groupSection);
        });
    }

    function isAdjectiveTest(test) {
        return test.group === 'cases' && test.stage.indexOf('adjective') !== -1;
    }

    function formsOf(item) {
        if (!Array.isArray(item.forms)) return [item];
        return item.forms.map(function (form) {
            return expandForm(item, form);
        });
    }

    function prepText(item, test) {
        return test.stage === 'names' ? 'Oslovte' : (item.prep || '');
    }

    function itemPrompt(item, test) {
        if (test.group === 'tenses') {
            return item.type === 'aspect' ? 'Aspect: ' + item.verb : item.person + ' + ' + item.verb;
        }
        if (test.group === 'shopping') {
            return item.question;
        }
        return prepText(item, test) + ' ' + item.base;
    }

    function itemHint(item) {
        return item.base + (item.pattern ? ' · ' + item.pattern : '');
    }

    function getHeaders(test) {
        if (test.group === 'shopping') {
            return ['#', 'Slovíčko', 'Otázka', 'Tvoje odpověď', 'Správná odpověď', 'Komentář učitele'];
        }
        if (test.group === 'tenses') {
            return ['#', 'Write the form of the word', 'Your answer', 'Correct answer', 'Teacher feedback'];
        }
        if (isAdjectiveTest(test)) {
            const adjectives = formsOf(test.items[0]).map(function (form) {
                return '(' + form.adjective + ')';
            });
            adjectives[0] = 'Case: ' + adjectives[0];
            return ['#', 'Word'].concat(adjectives, ['Word in case', 'Correct answer', 'Teacher feedback']);
        }
        return ['#', 'Word', 'Case: your answer', 'Correct answer', 'Teacher feedback'];
    }

    function textCell(text, className) {
        const cell = document.createElement('td');
        if (className) cell.className = className;
        cell.textContent = text || '';
        return cell;
    }

    function createAnswerControl(item, saved, label) {
        if (item.type === 'aspect') {
            const select = document.createElement('select');
            select.className = 'answer-input';
            select.id = 'answer-' + item.id;
            select.setAttribute('aria-label', label);
            ['', 'perfective', 'imperfective', 'motion verb'].forEach(function (value) {
                const option = document.createElement('option');
                option.value = value;
                option.textContent = value || 'Choose…';
                select.appendChild(option);
            });
            select.value = saved ? saved.value : '';
            return select;
        }
        const input = document.createElement('input');
        input.className = 'answer-input';
        input.id = 'answer-' + item.id;
        input.type = 'text';
        input.maxLength = 200;
        input.autocomplete = 'off';
        input.value = saved ? typedPart(item, saved.value) : '';
        input.setAttribute('aria-label', 'Answer for ' + label);
        return input;
    }

    // The value stored for an answer: the select value, or the typed text plus the filled-in noun.
    function valueFor(entry) {
        if (entry.control.tagName === 'SELECT') return entry.control.value;
        return composeAnswer(entry.item, entry.control.value);
    }

    function addPreposition(cell, prep) {
        if (!prep) return;
        const prefix = document.createElement('span');
        prefix.className = 'answer-prep';
        prefix.textContent = prep;
        cell.prepend(prefix);
    }

    function renderQuestionPage() {
        const test = currentTest;
        questionsEl.replaceChildren();
        answerEntries = new Map();
        questionRows = [];

        const table = document.createElement('table');
        table.className = 'question-table';
        const head = document.createElement('thead');
        const headingRow = document.createElement('tr');
        getHeaders(test).forEach(function (label) {
            const cell = document.createElement('th');
            cell.scope = 'col';
            cell.textContent = label;
            headingRow.appendChild(cell);
        });
        head.appendChild(headingRow);
        table.appendChild(head);

        const body = document.createElement('tbody');
        const required = test.group === 'tenses' ? requiredTenseIds(test) : null;
        const tenseGroups = new Map();
        if (required) {
            test.items.forEach(function (item) {
                if (item.type !== 'aspect' && !isUsableTenseForm(item)) return;
                if (!tenseGroups.has(item.verb)) tenseGroups.set(item.verb, []);
                tenseGroups.get(item.verb).push(item);
            });
        }
        const displayedItems = required
            ? Array.from(tenseGroups.values()).flatMap(function (items) {
                return items.filter(function (item) { return required.has(item.id); })
                    .concat(items.filter(function (item) { return !required.has(item.id); }));
            })
            : test.items;
        let verbNumber = 0;
        const seenVerbs = new Set();
        const optionalRows = new Map();
        displayedItems.forEach(function (item, index) {
            const row = document.createElement('tr');
            row.dataset.pattern = item.pattern || '';
            const firstForVerb = required && !seenVerbs.has(item.verb);
            if (firstForVerb) {
                seenVerbs.add(item.verb);
                verbNumber += 1;
            }
            const number = textCell(required ? (firstForVerb ? String(verbNumber) : '') : String(index + 1), 'question-number');
            const entries = formsOf(item).map(function (form) {
                const label = itemPrompt(form, test);
                return { item: form, control: createAnswerControl(form, getSavedAnswer(test.id, form.id), label) };
            });
            const answerCells = entries.map(function (entry) {
                const cell = document.createElement('td');
                cell.className = 'answer-cell';
                cell.appendChild(entry.control);
                return cell;
            });
            const correctCell = textCell('', 'correct-answer-cell');
            const feedbackCell = textCell('', 'teacher-feedback-cell');

            let cells;
            if (test.group === 'shopping') {
                cells = [number, textCell(itemHint(item), 'question-hint'), textCell(itemPrompt(item, test), 'question-prompt')]
                    .concat(answerCells);
            } else if (test.group === 'tenses') {
                const prompt = textCell(itemPrompt(item, test), 'question-prompt');
                if (firstForVerb) {
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.className = 'optional-toggle';
                    button.textContent = 'Show remaining forms (optional)';
                    button.setAttribute('aria-expanded', 'false');
                    button.addEventListener('click', function () {
                        const expanded = button.getAttribute('aria-expanded') === 'true';
                        button.setAttribute('aria-expanded', String(!expanded));
                        button.textContent = expanded ? 'Show remaining forms (optional)' : 'Hide optional forms';
                        (optionalRows.get(item.verb) || []).forEach(function (optionalRow) {
                            optionalRow.dataset.collapsed = expanded ? 'yes' : 'no';
                        });
                        applyQuestionFilter();
                    });
                    prompt.appendChild(button);
                }
                if (!required.has(item.id)) {
                    row.dataset.collapsed = 'yes';
                    if (!optionalRows.has(item.verb)) optionalRows.set(item.verb, []);
                    optionalRows.get(item.verb).push(row);
                }
                cells = [number, prompt].concat(answerCells);
            } else if (isAdjectiveTest(test)) {
                addPreposition(answerCells[0], prepText(item, test));
                cells = [number, textCell('(' + item.base + ')', 'question-word')]
                    .concat(answerCells, [textCell(formsOf(item)[0].noun, 'question-word')]);
            } else {
                const answerCell = answerCells[0];
                addPreposition(answerCell, prepText(item, test));
                cells = [number, textCell('(' + item.base + ')', 'question-word'), answerCell];
            }
            row.append.apply(row, cells.concat([correctCell, feedbackCell]));

            const state = { test: test, row: row, entries: entries, correctCell: correctCell, feedbackCell: feedbackCell };
            entries.forEach(function (entry) {
                answerEntries.set(entry.item.id, entry);
                wireControl(state, entry);
            });
            questionRows.push(state);
            updateRowState(state);
            body.appendChild(row);
        });

        table.appendChild(body);
        questionsEl.appendChild(table);
        document.getElementById('question-filter').value = 'all';
        applyQuestionFilter();
        saveStatusEl.textContent = 'Answers save automatically.';
        updateTestProgress();
    }

    function wireControl(state, entry) {
        const test = state.test;
        const item = entry.item;
        if (entry.control.tagName === 'SELECT') {
            entry.control.addEventListener('change', function () {
                saveQuestion(test, item, valueFor(entry));
                updateRowState(state);
                updateTestProgress();
            });
            return;
        }
        entry.control.addEventListener('input', function () {
            queueSave(test, item, valueFor(entry));
            updateRowState(state);
            updateTestProgress();
        });
        entry.control.addEventListener('blur', function () {
            saveQuestion(test, item, valueFor(entry));
        });
    }


    function updateRowState(state) {
        const test = state.test;
        const decided = [];
        const corrects = [];
        const comments = [];
        state.entries.forEach(function (entry) {
            const review = getPublishedReview(test.id, entry.item.id, valueFor(entry));
            if (!review) return;
            if (review.result === 'correct' || review.result === 'incorrect') decided.push(review);
            if (review.correctAnswer) corrects.push(review.correctAnswer);
            if (review.comment) comments.push(review.comment);
        });
        let result = 'pending';
        if (decided.some(function (review) { return review.result === 'incorrect'; })) result = 'incorrect';
        else if (decided.length === state.entries.length) result = 'correct';

        const row = state.row;
        row.classList.remove('is-approved-correct', 'is-approved-incorrect');
        if (result === 'correct') row.classList.add('is-approved-correct');
        if (result === 'incorrect') row.classList.add('is-approved-incorrect');
        row.dataset.review = result;
        row.dataset.comment = comments.length ? 'yes' : 'no';
        state.correctCell.textContent = corrects.join(' / ');
        state.feedbackCell.textContent = comments.join('\n');
        applyQuestionFilter();
    }

    function applyQuestionFilter() {
        const filter = document.getElementById('question-filter').value;
        questionsEl.querySelectorAll('tbody tr').forEach(function (row) {
            row.hidden = (filter === 'all' && row.dataset.collapsed === 'yes') || (filter === 'comment'
                ? row.dataset.comment !== 'yes'
                : filter !== 'all' && row.dataset.review !== filter);
        });
    }

    function syncCurrentTestFeedback() {
        if (currentTest) {
            questionRows.forEach(updateRowState);
            updateTestProgress();
        }
        renderChecklist();
    }


    function watchPublishedFeedback(uid) {
        feedbackRef = firebase.database().ref(userRoot + '/' + uid + '/grammar_practice/teacher_feedback');
        feedbackRef.on('value', function (snapshot) {
            publishedFeedback = snapshot.val() || {};
            syncCurrentTestFeedback();
        }, function (error) {
            console.error('Could not watch released teacher feedback:', error);
            setMessage('Released teacher feedback could not be loaded. Refresh the page to try again.', true);
        });
    }

    function updateTestProgress() {
        if (!currentTest) return;
        const counted = getCountedItems(currentTest);
        let answered = 0;
        let reviewed = 0;
        let correct = 0;
        counted.forEach(function (item) {
            const entry = answerEntries.get(item.id);
            const saved = getSavedAnswer(currentTest.id, item.id);
            const value = entry ? valueFor(entry) : saved && saved.value;
            if (!String(value || '').trim()) return;
            answered += 1;
            const review = getPublishedReview(currentTest.id, item.id, value);
            if (review && (review.result === 'correct' || review.result === 'incorrect')) {
                reviewed += 1;
                if (review.result === 'correct') correct += 1;
            }
        });
        let score = answered + ' / ' + counted.length + ' answered';
        if (publishedFeedback[currentTest.id]) {
            score += reviewed
                ? ' · Score ' + correct + ' / ' + reviewed
                : ' · Teacher feedback sent';
            const pending = answered - reviewed;
            if (pending > 0) score += ' · ' + pending + ' changed or awaiting review';
        }
        document.getElementById('test-score').textContent = score;
        document.getElementById('test-progress-bar').style.width =
            (counted.length ? answered / counted.length * 100 : 0) + '%';
        const feedback = publishedFeedback[currentTest.id];
        const generalFeedback = feedback && typeof feedback.generalFeedback === 'string'
            ? feedback.generalFeedback : '';
        document.getElementById('general-feedback-text').textContent = generalFeedback;
        document.getElementById('general-feedback').hidden = !generalFeedback.trim();
    }

    function renderGrammarOverview(test) {
        const details = document.getElementById('grammar-overview');
        const images = document.getElementById('grammar-overview-images');
        const singularImages = {
            'case-2': '2_2_p%C3%A1d.png',
            'case-3': '5_3_p%C3%A1d.png',
            'case-4': '3_4_p%C3%A1d.png',
            'case-6': '6_6_p%C3%A1d.png',
            'case-7': '4_7_p%C3%A1d.png'
        };
        images.replaceChildren();
        details.open = false;
        details.hidden = test.group !== 'cases' || !singularImages[test.caseId] || test.stage === 'names';
        if (details.hidden) return;

        const plural = test.stage.endsWith('plural');
        const references = [{
            file: plural ? '9_5_%20podstatna_jmena_A4-page-001.jpg' : singularImages[test.caseId],
            label: test.caseTitle + (plural ? ' — plural' : ' — singular')
        }];
        if (isAdjectiveTest(test)) {
            references.push(
                { file: '12_mlad%C3%BD%20-%20komplet.png', label: 'Adjective: mladý' },
                { file: '13_jarn%C3%AD%20-%20komplet.png', label: 'Adjective: jarní' }
            );
        }
        references.forEach(function (reference) {
            const figure = document.createElement('figure');
            const caption = document.createElement('figcaption');
            caption.textContent = reference.label;
            const image = document.createElement('img');
            image.src = '/Overviews/' + reference.file;
            image.alt = reference.label + ' overview';
            image.loading = 'lazy';
            figure.append(caption, image);
            images.appendChild(figure);
        });
    }


    function openTest(test) {
        currentTest = test;
        const url = new URL(window.location.href);
        url.searchParams.set('exercise', test.id);
        history.replaceState(null, '', url.href);
        document.getElementById('test-category').textContent =
            test.group === 'cases'
                ? test.caseTitle
                : test.group === 'shopping'
                    ? 'Nakupování'
                    : 'Verb tenses';
        document.getElementById('test-title').textContent = getTestLabel(test);
        document.getElementById('test-description').textContent = test.description +
            (test.group === 'tenses'
                ? (test.id === 'present-tense' ? ' Complete two forms per verb.' : ' Complete one form per verb.') +
                    (test.id === 'future-tense' ? ' Choose the verb type too.' : '') +
                    ' You can expand the remaining forms for extra practice.'
                : '');
        renderGrammarOverview(test);
        checklistEl.hidden = true;
        testPanelEl.hidden = false;
        renderQuestionPage();
        renderSubmission();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function queueSave(test, item, value) {
        const key = test.id + '/' + item.id;
        saveStatusEl.textContent = 'Saving…';
        if (saveTimers.has(key)) clearTimeout(saveTimers.get(key));
        saveTimers.set(key, setTimeout(function () {
            saveTimers.delete(key);
            saveQuestion(test, item, value);
        }, 450));
    }

    function saveQuestion(test, item, value) {
        if (!currentUser || !test) return Promise.resolve();
        const testId = test.id;
        const key = testId + '/' + item.id;
        if (saveTimers.has(key)) {
            clearTimeout(saveTimers.get(key));
            saveTimers.delete(key);
        }
        const trimmedValue = String(value || '').trim();
        const savedAnswer = getSavedAnswer(testId, item.id);
        if (!failedSaves.has(key) && savedAnswer && String(savedAnswer.value || '').trim() === trimmedValue) {
            return pendingSaves.get(key) || Promise.resolve();
        }
        if (!trimmedValue) {
            const testData = studentTests[testId];
            const existingAnswer = testData && testData.answers && testData.answers[item.id];
            if (!existingAnswer && !failedSaves.has(key)) return pendingSaves.get(key) || Promise.resolve();
            if (testData && testData.answers) delete testData.answers[item.id];
            renderChecklist();
            updateTestProgress();
            saveStatusEl.textContent = 'Removing blank answer…';
            const answerPath = userRoot + '/' + currentUser.uid + '/grammar_practice/tests/' + testId + '/answers/' + item.id;
            const previousSave = pendingSaves.get(key) || Promise.resolve();
            const removePromise = previousSave.then(function () {
                return firebase.database().ref(answerPath).remove();
            }).then(function () {
                failedSaves.delete(key);
                saveStatusEl.textContent = 'Blank answer removed.';
            }).catch(function (error) {
                failedSaves.add(key);
                console.error('Could not remove blank practice answer:', error);
                saveStatusEl.textContent = 'Could not remove the blank answer. Check your connection and try again.';
                setMessage('An answer could not be updated in your account. Your progress may be incomplete until it saves.', true);
            });
            pendingSaves.set(key, removePromise);
            removePromise.finally(function () {
                if (pendingSaves.get(key) === removePromise) pendingSaves.delete(key);
            });
            return removePromise;
        }

        const answer = {
            value: trimmedValue,
            updatedAt: firebase.database.ServerValue.TIMESTAMP
        };
        if (!studentTests[testId]) studentTests[testId] = { answers: {} };
        if (!studentTests[testId].answers) studentTests[testId].answers = {};
        studentTests[testId].answers[item.id] = answer;

        const path = userRoot + '/' + currentUser.uid + '/grammar_practice/tests/' + testId + '/answers/' + item.id;
        const previousSave = pendingSaves.get(key) || Promise.resolve();
        const savePromise = previousSave.then(function () {
            return firebase.database().ref(path).set(answer);
        }).then(function () {
            failedSaves.delete(key);
            saveStatusEl.textContent = 'Saved.';
            renderChecklist();
            updateTestProgress();
        }).catch(function (error) {
            failedSaves.add(key);
            console.error('Could not save practice answer:', error);
            saveStatusEl.textContent = 'Could not save your answer. Check your connection and try again.';
            setMessage('An answer could not be saved to your account. Your progress may be incomplete until it saves.', true);
        });
        pendingSaves.set(key, savePromise);
        savePromise.finally(function () {
            if (pendingSaves.get(key) === savePromise) pendingSaves.delete(key);
        });
        return savePromise;
    }

    function saveVisibleAnswers() {
        const saves = [];
        const test = currentTest;
        answerEntries.forEach(function (entry) {
            saves.push(saveQuestion(test, entry.item, valueFor(entry)));
        });
        return Promise.all(saves);
    }


    function showChecklist() {
        saveVisibleAnswers().then(function () {
            currentTest = null;
            const url = new URL(window.location.href);
            url.searchParams.delete('exercise');
            history.replaceState(null, '', url.href);
            testPanelEl.hidden = true;
            checklistEl.hidden = false;
            renderChecklist();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    function initializeForUser(user) {
        if (creditRef) creditRef.off('value');
        if (requestRef) requestRef.off('value');
        if (feedbackRef) feedbackRef.off('value');
        creditBalance = null;
        reviewRequests = {};
        requestsLoaded = false;
        publishedFeedback = {};
        currentTest = null;
        testPanelEl.hidden = true;
        currentUser = user;
        if (!user) {
            checklistEl.hidden = true;
            testPanelEl.hidden = true;
            currentTest = null;
            setMessage('Please sign in to access and save your practice.', true);
            return;
        }

        document.getElementById('signed-in-as').textContent = 'Signed in as ' + (user.email || 'student');
        setMessage('Loading your saved progress…', false);
        firebase.database().ref(userRoot + '/' + user.uid + '/grammar_practice/tests').get()
            .then(function (snapshot) {
                if (!currentUser || currentUser.uid !== user.uid) return;
                studentTests = snapshot.val() || {};
                watchPublishedFeedback(user.uid);
                watchSubmissionState(user.uid);
                renderChecklist();
                checklistEl.hidden = false;
                setMessage('', false);
                const exerciseId = new URL(window.location.href).searchParams.get('exercise');
                if (exerciseId) {
                    const test = exerciseData.tests.find(function (item) { return item.id === exerciseId; });
                    if (test) openTest(test);
                    else setMessage('This exercise link is not recognized. Choose an exercise from the list.', true);
                }
            })
            .catch(function (error) {
                console.error('Could not load student practice progress:', error);
                setMessage('Your saved progress could not be loaded. Please refresh or try again later.', true);
            });
    }

    function renderSubmission() {
        const button = document.getElementById('submit-review');
        const status = document.getElementById('credit-status');
        const pending = currentTest && reviewRequests[currentTest.id];
        const available = creditBalance === 'unlimited' || (Number.isSafeInteger(creditBalance) && creditBalance > 0);
        button.disabled = submitting || !currentTest || !requestsLoaded || Boolean(pending) || !available;
        document.getElementById('request-credits').hidden = creditBalance !== 0;
        status.textContent = creditBalance === 'unlimited'
            ? 'Homework corrections: unlimited.'
            : Number.isSafeInteger(creditBalance)
                ? 'Homework correction credits remaining: ' + creditBalance + '.'
                : 'Unable to verify correction credits.';
        if (pending) status.textContent += ' This exercise is awaiting teacher review.';
    }

    function watchSubmissionState(uid) {
        creditRef = firebase.database().ref(userRoot + '/' + uid + '/homeworkCorrectionCredits');
        creditRef.on('value', function (snapshot) {
            const value = snapshot.val();
            creditBalance = value === null ? 0 : value;
            if (creditBalance !== 'unlimited' && (!Number.isSafeInteger(creditBalance) || creditBalance < 0)) {
                creditBalance = null;
                console.error('Invalid homework correction credit balance.');
            }
            renderSubmission();
        }, function (error) {
            creditBalance = null;
            console.error('Could not load homework correction credits:', error);
            renderSubmission();
        });
        requestRef = firebase.database().ref(userRoot + '/' + uid + '/grammar_practice/review_requests');
        requestRef.on('value', function (snapshot) {
            reviewRequests = snapshot.val() || {};
            requestsLoaded = true;
            renderSubmission();
        }, function (error) {
            requestsLoaded = false;
            console.error('Could not load review requests:', error);
            document.getElementById('submission-status').textContent = 'Could not load review requests. Refresh and try again.';
            renderSubmission();
        });
    }

    async function submitForReview() {
        if (!currentUser || !currentTest || submitting || reviewRequests[currentTest.id]) return;
        const user = currentUser;
        const test = currentTest;
        const status = document.getElementById('submission-status');
        const submittedAnswers = {};
        answerEntries.forEach(function (entry) {
            const value = valueFor(entry).trim();
            if (value) submittedAnswers[entry.item.id] = { value: value };
        });
        if (!Object.keys(submittedAnswers).length) {
            status.textContent = 'Please answer at least one question before sending.';
            return;
        }
        submitting = true;
        document.getElementById('back-to-list').disabled = true;
        questionsEl.querySelectorAll('.answer-input').forEach(function (input) { input.disabled = true; });
        renderSubmission();
        status.textContent = 'Saving answers and sending for review…';
        try {
            await saveVisibleAnswers();
            if (getTestItems(test).some(function (item) { return failedSaves.has(test.id + '/' + item.id); })) {
                status.textContent = 'Your answers could not all be saved. Check your connection and try again.';
                return;
            }
            if (!currentUser || currentUser.uid !== user.uid || currentTest !== test) {
                status.textContent = 'The account or exercise changed. Please try again.';
                return;
            }
            const userRef = firebase.database().ref(userRoot + '/' + user.uid);
            if (!firebase.auth().currentUser || firebase.auth().currentUser.uid !== user.uid) {
                status.textContent = 'The account changed. Please sign in and try again.';
                return;
            }
            const requestId = userRef.child('grammar_practice/review_requests/' + test.id).push().key;
            let reason = 'The submission could not be completed. Refresh and try again.';
            const result = await window.runPracticeUserTransaction(userRef, function (data) {
                if (!data) {
                    reason = 'Your account data could not be loaded. Refresh and try again.';
                    return;
                }
                const balance = data.homeworkCorrectionCredits;
                if (balance !== 'unlimited' && (!Number.isSafeInteger(balance) || balance <= 0)) {
                    reason = 'No correction credits available. Contact your teacher.';
                    return;
                }
                const grammar = data.grammar_practice || {};
                if (grammar.review_requests && grammar.review_requests[test.id]) {
                    reason = 'This exercise is already awaiting review.';
                    return;
                }
                const saved = grammar.tests && grammar.tests[test.id] && grammar.tests[test.id].answers || {};
                const matches = Array.from(answerEntries.keys()).every(function (itemId) {
                    const expected = submittedAnswers[itemId];
                    return String(saved[itemId] && saved[itemId].value || '').trim() ===
                        (expected ? expected.value : '');
                });
                if (!matches) {
                    reason = 'Your answers could not all be saved. Check your connection and try again.';
                    return;
                }
                if (balance !== 'unlimited') data.homeworkCorrectionCredits = balance - 1;
                if (!data.grammar_practice) data.grammar_practice = {};
                if (!data.grammar_practice.review_requests) data.grammar_practice.review_requests = {};
                data.grammar_practice.review_requests[test.id] = {
                    id: requestId,
                    submittedAt: firebase.database.ServerValue.TIMESTAMP,
                    answers: submittedAnswers
                };
                return data;
            });
            if (!result.committed) {
                status.textContent = reason;
                return;
            }
            const committed = result.snapshot.val();
            creditBalance = committed.homeworkCorrectionCredits;
            reviewRequests = committed.grammar_practice.review_requests || {};
            status.textContent = 'Sent for review. Your teacher will see the answers you submitted.';
        } catch (error) {
            console.error('Could not submit grammar practice for review:', error);
            status.textContent = 'Could not send for review. Please check your connection and try again.';
        } finally {
            submitting = false;
            document.getElementById('back-to-list').disabled = false;
            questionsEl.querySelectorAll('.answer-input').forEach(function (input) { input.disabled = false; });
            renderSubmission();
        }
    }

    function startApp() {
        fetch('./data/exercises.json')
            .then(function (response) {
                if (!response.ok) throw new Error('Exercise data request failed: ' + response.status);
                return response.json();
            })
            .then(function (data) {
                exerciseData = window.buildPracticeExercises(data);
                firebase.auth().onAuthStateChanged(initializeForUser);
            })
            .catch(function (error) {
                console.error('Could not load grammar exercises:', error);
                setMessage('The exercise list could not be loaded. Please refresh the page.', true);
            });
    }

    document.getElementById('back-to-list').addEventListener('click', showChecklist);
    document.getElementById('question-filter').addEventListener('change', applyQuestionFilter);
    document.getElementById('submit-review').addEventListener('click', submitForReview);
    window.addEventListener('beforeunload', function () {
        if (currentTest) saveVisibleAnswers();
    });

    startApp();
}());
