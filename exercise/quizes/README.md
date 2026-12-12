# Quiz templates

The quiz pages share `exercise_layout.css` and `quiz_ui.js`.
Use `QuizUI` for level buttons, selectable word cards, mode buttons, answer
choices, error correction, typing controls, the score and feedback. The quizzes
use four stages: multiple choice, true/false, error correction and typing. The
score counts correct and answered questions since the latest Start; it resets on
Start. Load `quiz_ui.js`
after the quiz data and before the page script.
Keep each topic's data, word details, question generation and difficulty
progression in its own files.

Use `QuizUI.showNextButton` after grading an answer to focus the Next button for
keyboard activation, unless a level-selection overlay is open.

In the typing stage, an animal's nominative or a verb's infinitive prompts a
retry when it is not the required answer. Retrying does not affect the score.
Both animal modes accept only forms valid for the requested case and number.
Question-word sentence mode uses `questionWordSentences` in its `combinations.js`;
add a sentence with one `[___]` placeholder for each new question word.
All question words are visible and selectable; words marked `approved: false`
are not selected by default. Review status is tracked separately.

The colours quiz uses generated colour swatches rather than photos. Its
declension exercises use hard-adjective endings with masculine inanimate,
feminine, neuter and masculine-inanimate plural examples; all colours start
unchecked and pending review.

Present- and future-tense quizzes share `topic_layout.js`,
`verb_tenses/data.js` and `verb_tenses/quiz.js`. Future forms distinguish
imperfective and perfective verbs and include the irregular futures of
`být` and `jít`. Each quiz keeps its own selections and review approvals.

The thematic quizzes share `topic_layout.js` and the scripts in `thematic/`.
Their data lives in `<topic>/combinations.js` as `TOPIC_CONTENT`, with six
level arrays. Each entry is `[czech, english, sentence, answers]`; the sentence
must contain one `[___]`, and answers may be one string or an array of
accepted forms. Each topic uses one illustrative Unsplash photo, not
individual word photos. Selections are separate for each topic.

To add a thematic quiz, register its ID in `thematic/bootstrap.js` and its
playable URL in `topics.js`. All content starts pending review. Teacher
approval exports a topic-specific assignment: add or replace that assignment
in `thematic/approvals.js` without removing the initialization or other
topics' assignments. The lightweight `thematic/review.html` uses the same
data and approvals for list and admin scans; publish it along with the quiz.

Word cards must use the same `data-review-key` as the topic's database review;
call `window.refreshQuizReview?.()` after rendering them. Register new quizzes
in `topics.js` and keep their existing review and known-word workflows.
