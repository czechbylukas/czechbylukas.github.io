# Quiz templates

The animals and past-tense pages share `exercise_layout.css` and `quiz_ui.js`.
Use `QuizUI` for level buttons, selectable word cards, mode buttons, answer
choices, error correction, typing controls, the score and feedback. Both quizzes
use four stages: multiple choice, true/false, error correction and typing. The
score counts correct and answered questions since the latest Start; it resets on
Start. Load `quiz_ui.js`
after the quiz data and before the page script.
Keep each topic's data, word details, question generation and difficulty
progression in its own files.

In the typing stage, an animal's nominative or a verb's infinitive prompts a
retry when it is not the required answer. Retrying does not affect the score.

Word cards must use the same `data-review-key` as the topic's database review;
call `window.refreshQuizReview?.()` after rendering them. Register new quizzes
in `topics.js` and keep their existing review and known-word workflows.
