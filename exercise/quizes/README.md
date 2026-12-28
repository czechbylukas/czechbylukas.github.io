# Quiz templates

`quiz_rules.js` supplies global question-generation settings and helpers:
four distinct options (one accepted answer and three distractors) and a 40%
probability of selecting earlier-level vocabulary from A2 onward when both
current selected words and earlier vocabulary are available. All earlier words
are eligible regardless of checkbox selections; only current-level targets
require selection. If no current words are selected, practise earlier vocabulary
only. This is a per-question probability, not a fixed
quota in a short quiz. Repeat avoidance applies within the chosen pool so it
does not change the level proportions.
Distractors prefer the current and earlier vocabulary and use the full topic
dataset to fill missing choices; unchecked current-level words can be distractors
but never become current-level targets. All accepted answer variants are excluded from
distractors. Missing distinct choices cause an explicit error.

The quiz pages share `exercise_layout.css` and `quiz_ui.js`.
Use `QuizUI` for level buttons, selectable word cards, mode buttons, answer
choices, error correction, typing controls, the score and feedback. The quizzes
use four stages: multiple choice, true/false, error correction and typing. The
score counts correct and answered questions since the latest Start; it resets on
Start. Load `quiz_ui.js`
after the quiz data and before the page script.
Level buttons include A1–C2 labels. The shared word-selection instructions
explain that checked words (already known or newly chosen to learn) enter the
quiz. The "Do kvízu" checkbox uses a larger control and a minimum 44px label
target; clicking the label selects the word, while the word or image opens
details. Selection persistence and teacher approval remain separate.
Typing exercises include a Czech-character keypad with all accented letters
and an uppercase toggle. It inserts at the answer's cursor or replaces selected
text without submitting. The keypad sits on the left on wide screens and stacks
above the input on mobile; it is removed with the typing controls between stages.
Keep quiz-specific sentences, question generation and difficulty progression in
the quiz files. Shared vocabulary is in `vocabulary/`:

- `nouns.js` contains the animals' existing declensions, alternatives and photos,
  and the thematic noun and noun-phrase records.
- `noun_declensions.js`, loaded immediately after `nouns.js`, supplies complete
  seven-case tables for all 478 thematic noun/meaning records and links their
  `noun` properties to `CZECH_NOUN_DATA.thematic`. Paradigms and principal parts
  are assigned explicitly; unlisted nouns cause an error rather than guessed
  endings. Phrase plans inflect the head and agreeing adjectives, retaining
  governed complements such as `o dítě` or `silničního provozu`.
  The quizzes no longer depend on the partial practice-cases dataset.
- `verbs.js` groups past participles and present/perfective forms by infinitive,
  including all seven thematic verbs. Its conjugation helper supplies future
  forms. Perfectives have future, not present-time conjugations. The three
  order arrays select quiz membership independently of the available forms.
- `adjectives.js` contains the colour words and the endings used by that quiz.
- `numerals.js` and `adverbs.js` contain their thematic word records.
- `questions.js` contains the question-word records; `pronouns.js` contains
  their shared pronoun declensions.
- `thematic.js` assembles the part-of-speech datasets into a single lookup.
  Entries have stable IDs such as `spát | to sleep`; topic files reference
  these IDs and retain their own sentences.

These datasets cover the current quiz vocabulary, not arbitrary Czech words.
Do not invent forms for new entries or merge homonyms or different verb
aspects by spelling alone. The thematic
words explicitly linked with `verb` use the shared verb's picture and forms;
their sentence answers can reference a person and selected variants in that
record. Thematic nouns linked with `noun` display their shared declensions.
Other thematic sentence answers remain local to the sentence.
For example, `{ "tense": "present", "person": 0, "variants": [1, 0] }`
selects the second and first accepted first-person present forms, in that order.

Noun tables use `singular` and `plural` arrays in case order 1–7. A whole
unavailable number is `null`, never seven invented forms or empty strings; the
UI displays em dashes with an explanatory note. For example, `dveře` and
`peníze` are plural-only; `volby`, `zprávy`, and `srážky` are plural in their quiz
meanings, whereas `boty` and `rodiče` also show `bota` and `rodič`. `zboží` and
the current `péče` phrases show singular only. Látková and abstract nouns may
have less frequent plurals denoting types, instances or manifestations.
Standard alternatives in a cell are separated by ` / `.

Irregular-form reference checks use the
[Internetová jazyková příručka](https://prirucka.ujc.cas.cz/), including
[ruka](https://prirucka.ujc.cas.cz/?slovo=ruka),
[člověk](https://prirucka.ujc.cas.cz/?slovo=člověk),
[týden](https://prirucka.ujc.cas.cz/?slovo=týden),
[déšť](https://prirucka.ujc.cas.cz/?slovo=déšť),
[stipendium](https://prirucka.ujc.cas.cz/?slovo=stipendium), and
[peníze](https://prirucka.ujc.cas.cz/?slovo=peníze).
The tables remain subject to the existing teacher review workflow; adding
forms never approves content automatically.

Thematic entries can have a word-specific Unsplash `image`, or `imageVerb` to
reuse a suitable verb photograph. Otherwise `illustrations.js` supplies an
explicitly mapped, locally rendered SVG pictogram or mathematical diagram
with an English caption. Question words use explicit diagrams without captions;
their English translations are displayed separately in the quiz.
Missing illustration mappings fail visibly; topic-wide fallback photos are
no longer used. Identical senses share the same visual, while homonyms such
as `příloha` (attachment/side dish) and the two meanings of “shower” remain
distinct. New words need a deliberate visual, not a random image endpoint.

Word cards now review shared vocabulary rather than a redundant copy of the
topic entry. Non-verb thematic reviews cover the shared translation, image and
available forms, excluding sentences and topic levels. Completing or changing
a noun table invalidates that shared word's old approval, without changing its
sentence answers or approving its sentence fit.
Verb pictures/translations and each tense's forms have separate review keys.
Past, present, future and thematic quizzes reuse those exact keys and content.
An approved picture therefore carries across them, but approving past forms
does not approve unseen present/future forms. Animal declensions, colour forms
and pronoun declensions also have shared review records separate from pictures
and sentences. A change invalidates only the affected shared component.

In the past-tense word details, each verb–phrase pairing can be reviewed
individually or all at once. Approval covers its time markers, subject forms
and phrase; changes to these return it to review. To remove a pairing, edit that verb's
categories; if a category is shared, create a separate category rather than
removing a phrase needed by another verb.

The other quizzes use `sentence_review.js` to display and approve generated
examples in word details, separately from the word or image approval. Animals
and colours have one item per case and number or gender; present and future
verbs have one per person; question words and thematic entries have their
individual example sentences. A change to an example or its accepted answers
returns that example to review. When there are several examples for a word,
teachers can approve them individually or all at once. Export and publish
approvals using the quiz's review panel. For animal, colour, question-word and
tense quizzes, save the page-specific assignment in
`vocabulary/page_approvals.js`, leaving its initialization and other page
assignments intact. Save the separate shared assignment in
`vocabulary/approvals.js`. Publish both together. Existing inline approvals
are still read for unchanged sentence records, but old topic-specific word
approvals do not silently approve the new shared components.

Use `QuizUI.showNextButton` after grading an answer to focus the Next button for
keyboard activation, unless a level-selection overlay is open.

In the typing stage, an animal's nominative or a verb's infinitive prompts a
retry when it is not the required answer. Retrying does not affect the score.
Both animal modes accept only forms valid for the requested case and number.
Question-word sentence mode uses `questionWordSentences` in its `combinations.js`;
add a sentence with one `[___]` placeholder for each new question word.
In both question-word modes, stage 3 corrects a sentence and its contextual
reply, shown as a clearly labeled question and answer. Stage 2 compares a
large Czech phrase with its English meaning and includes the uncaptained target
illustration as a visual clue. Distractors prefer selected vocabulary and
fall back to the full question-word dataset. The `který` and `jaký` prompts explain their usual
difference—selecting one from a set versus asking about type or qualities—and
show contrasting sentence examples. The in-game meaning cues omit the Czech
answer and appear in every stage; stage 3 emphasizes the Czech dialogue and
displays the illustration and English meaning in a compact hint alongside it
(below it on narrow screens).
All question words are visible and selectable; words marked `approved: false`
are not selected by default. Review status is tracked separately.

The colours quiz uses generated colour swatches rather than photos. Its
declension exercises use hard-adjective endings with masculine inanimate,
feminine, neuter and masculine-inanimate plural examples; all colours start
unchecked and pending review.

Present- and future-tense quizzes share `topic_layout.js`,
`verb_tenses/data.js` and `verb_tenses/quiz.js`. Future forms distinguish
imperfective and perfective verbs and include the irregular futures of
`být` and `jít`. Each quiz keeps its own selections and sentence approvals; vocabulary approval
is shared.

The thematic quizzes share `topic_layout.js` and the scripts in `thematic/`.
Their data lives in `<topic>/combinations.js` as `TOPIC_CONTENT`, with six
level arrays. Each entry is `[wordId, sentence, answers]`; the word ID refers
to `CZECH_TOPIC_WORDS`, the sentence must contain one `[___]`, and answers may
be a string, an array of accepted forms, or an explicit shared verb-form
reference. Selections are separate for each topic.

To add a thematic quiz, register its ID in `thematic/bootstrap.js` and its
playable URL in `topics.js`. All content starts pending review. Teacher
approval exports a topic-specific assignment: add or replace that assignment
in `thematic/approvals.js` without removing the initialization or other
topics' assignments. The export also contains a separate shared assignment:
replace the assignment in `vocabulary/approvals.js` with it, retaining all
other entries included in the exported object. Save both files and publish
them together. Reload before reviewing a different topic to avoid overwriting
newer approvals. The lightweight `thematic/review.html` uses the same
data and approvals for list and admin scans; publish it along with the quiz.
Open a thematic word's details to inspect and separately approve its completed
example sentence. Shared word approval does not approve that sentence.

Word cards must use the same `data-review-key` as their shared database review;
call `window.refreshQuizReview?.()` after rendering them. Register new quizzes
in `topics.js` and keep their existing review and known-word workflows.
