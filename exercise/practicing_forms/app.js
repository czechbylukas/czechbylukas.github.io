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

    function getTestItems(test) {
        return test.items.flatMap(function (item) {
            if (!Array.isArray(item.forms)) return [item];
            return item.forms.map(function (form) {
                return Object.assign({}, item, form);
            });
        });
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
        getTestItems(test).forEach(function (item) {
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
        return { answered: answered, total: getTestItems(test).length, reviewed: reviewed, correct: correct };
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

            exerciseData.tests.filter(function (test) {
                return test.group === group.id;
            }).sort(function (left, right) {
                if (group.id !== 'cases') return 0;
                const leftCase = Number(left.caseId.slice('case-'.length));
                const rightCase = Number(right.caseId.slice('case-'.length));
                if (leftCase !== rightCase) return leftCase - rightCase;
                const stages = ['singular', 'plural', 'adjective-singular', 'adjective-plural', 'names'];
                return stages.indexOf(left.stage) - stages.indexOf(right.stage);
            }).forEach(function (test) {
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
                list.appendChild(button);
            });

            groupSection.append(heading, list);
            groupsEl.appendChild(groupSection);
        });
    }

    function itemPrompt(item, test) {
        if (test.group === 'tenses') {
            return item.person + ' + ' + item.verb;
        }
        if (test.group === 'shopping') {
            return item.question;
        }
        if (test.stage === 'names') {
            return 'Oslovte: ' + item.base;
        }
        const adjective = item.adjective ? ' (' + item.adjective + ')' : '';
        return item.prep + adjective + ' ____';
    }

    function itemHint(item, test) {
        if (test.group === 'tenses') {
            return item.meaning || item.aspect || '';
        }
        return item.base + (item.pattern ? ' · ' + item.pattern : '');
    }

    function renderQuestionPage() {
        const test = currentTest;
        questionsEl.replaceChildren();

        const table = document.createElement('table');
        table.className = 'question-table';
        const head = document.createElement('thead');
        const headingRow = document.createElement('tr');
        const headers = test.group === 'shopping'
            ? ['#', 'Slovíčko', 'Otázka', 'Tvoje odpověď', 'Správná odpověď', 'Komentář učitele']
            : ['#', 'Prompt', 'Word / hint', 'Your answer', 'Correct answer', 'Teacher feedback'];
        headers.forEach(function (label) {
            const cell = document.createElement('th');
            cell.scope = 'col';
            cell.textContent = label;
            headingRow.appendChild(cell);
        });
        head.appendChild(headingRow);
        table.appendChild(head);

        const body = document.createElement('tbody');
        getTestItems(test).forEach(function (item, index) {
            const saved = getSavedAnswer(test.id, item.id);
            const review = saved && getPublishedReview(test.id, item.id, saved.value);
            const row = document.createElement('tr');
            setStudentReviewRow(row, review);
            const number = document.createElement('td');
            number.className = 'question-number';
            number.textContent = String(index + 1);

            const promptCell = document.createElement('td');
            const prompt = document.createElement('label');
            prompt.className = 'question-prompt';
            prompt.htmlFor = 'answer-' + item.id;
            prompt.textContent = itemPrompt(item, test);
            promptCell.appendChild(prompt);

            const hint = document.createElement('td');
            hint.className = 'question-hint';
            hint.textContent = itemHint(item, test) || '—';

            const input = document.createElement('input');
            input.className = 'answer-input';
            input.id = 'answer-' + item.id;
            input.type = 'text';
            input.maxLength = 200;
            input.autocomplete = 'off';
            input.value = saved ? saved.value : '';
            input.setAttribute('aria-label', 'Answer for ' + itemPrompt(item, test));

            const answerCell = document.createElement('td');
            answerCell.className = 'answer-cell';
            answerCell.appendChild(input);

            const correctAnswerCell = document.createElement('td');
            correctAnswerCell.className = 'correct-answer-cell';
            correctAnswerCell.textContent = review ? review.correctAnswer || '' : '';

            const feedbackCell = document.createElement('td');
            feedbackCell.className = 'teacher-feedback-cell';
            feedbackCell.textContent = review ? review.comment || '' : '';

            input.addEventListener('input', function () {
                const value = input.value;
                queueSave(test, item, value);
                updateQuestionRow(row, test, item, value, correctAnswerCell, feedbackCell);
                updateTestProgress();
            });

            input.addEventListener('blur', function () {
                saveQuestion(test, item, input.value);
            });

            if (test.group === 'shopping') {
                row.append(number, hint, promptCell, answerCell, correctAnswerCell, feedbackCell);
            } else {
                row.append(number, promptCell, hint, answerCell, correctAnswerCell, feedbackCell);
            }
            body.appendChild(row);
        });

        table.appendChild(body);
        questionsEl.appendChild(table);
        document.getElementById('question-filter').value = 'all';
        applyQuestionFilter();
        saveStatusEl.textContent = 'Answers save automatically.';
        updateTestProgress();
    }

    function applyQuestionFilter() {
        const filter = document.getElementById('question-filter').value;
        questionsEl.querySelectorAll('tbody tr').forEach(function (row) {
            row.hidden = filter === 'comment'
                ? row.dataset.comment !== 'yes'
                : filter !== 'all' && row.dataset.review !== filter;
        });
    }

    function setStudentReviewRow(row, review) {
        row.classList.remove('is-approved-correct', 'is-approved-incorrect');
        row.dataset.review = review ? review.result : 'pending';
        row.dataset.comment = review && review.comment ? 'yes' : 'no';
        if (review && review.result === 'correct') row.classList.add('is-approved-correct');
        if (review && review.result === 'incorrect') row.classList.add('is-approved-incorrect');
    }

    function updateQuestionRow(row, test, item, value, correctAnswerCell, feedbackCell) {
        const review = getPublishedReview(test.id, item.id, value);
        setStudentReviewRow(row, review);
        correctAnswerCell.textContent = review ? review.correctAnswer || '' : '';
        feedbackCell.textContent = review ? review.comment || '' : '';
        applyQuestionFilter();
    }

    function syncCurrentTestFeedback() {
        if (currentTest) {
            const items = getTestItems(currentTest);
            questionsEl.querySelectorAll('tbody tr').forEach(function (row, index) {
                const item = items[index];
                const input = row.querySelector('.answer-input');
                updateQuestionRow(
                    row,
                    currentTest,
                    item,
                    input.value,
                    row.querySelector('.correct-answer-cell'),
                    row.querySelector('.teacher-feedback-cell')
                );
            });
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
        const items = getTestItems(currentTest);
        const rows = questionsEl.querySelectorAll('tbody tr');
        let answered = 0;
        let reviewed = 0;
        let correct = 0;
        items.forEach(function (item, index) {
            const input = rows[index] && rows[index].querySelector('.answer-input');
            const saved = getSavedAnswer(currentTest.id, item.id);
            const value = input ? input.value : saved && saved.value;
            if (!String(value || '').trim()) return;
            answered += 1;
            const review = getPublishedReview(currentTest.id, item.id, value);
            if (review && (review.result === 'correct' || review.result === 'incorrect')) {
                reviewed += 1;
                if (review.result === 'correct') correct += 1;
            }
        });
        let score = answered + ' / ' + items.length + ' answered';
        if (publishedFeedback[currentTest.id]) {
            score += reviewed
                ? ' · Score ' + correct + ' / ' + reviewed
                : ' · Teacher feedback sent';
            const pending = answered - reviewed;
            if (pending > 0) score += ' · ' + pending + ' changed or awaiting review';
        }
        document.getElementById('test-score').textContent = score;
        document.getElementById('test-progress-bar').style.width =
            (items.length ? answered / items.length * 100 : 0) + '%';
    }

    function openTest(test) {
        currentTest = test;
        const url = new URL(window.location.href);
        url.searchParams.set('exercise', test.id);
        history.replaceState(null, '', url.href);
        document.getElementById('exercise-link').value = url.href;
        document.getElementById('test-category').textContent =
            test.group === 'cases'
                ? test.caseTitle
                : test.group === 'shopping'
                    ? 'Nakupování'
                    : 'Verb tenses';
        document.getElementById('test-title').textContent = getTestLabel(test);
        document.getElementById('test-description').textContent = test.description;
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
        questionsEl.querySelectorAll('.answer-input').forEach(function (input) {
            const itemId = input.id.slice('answer-'.length);
            const item = getTestItems(test).find(function (question) {
                return question.id === itemId;
            });
            if (item) saves.push(saveQuestion(test, item, input.value));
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
        document.getElementById('teacher-link').hidden = user.email !== 'lukas@hackczech.com';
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
        getTestItems(test).forEach(function (item) {
            const input = document.getElementById('answer-' + item.id);
            const value = input && input.value.trim();
            if (value) submittedAnswers[item.id] = { value: value };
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
                const matches = getTestItems(test).every(function (item) {
                    const expected = submittedAnswers[item.id];
                    return String(saved[item.id] && saved[item.id].value || '').trim() ===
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
                exerciseData = data;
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
