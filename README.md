# main
main page

## Page review

Reviewable items are approved per item, not per page. Grammar headings, quiz
database entries, podcast exercises and B1 lesson sections each show an orange
`Čeká na revizi` badge until approved. Any change to an item's content makes it
pending again automatically; no manual "all reviewed" flag is kept.

Approvals are stored inline: `window.REVIEW_APPROVALS` in grammar and quiz pages,
`"review"` in each podcast episode JSON, and `window.B1_LESSON_REVIEW` in B1 lesson
pages. Students only see the badge. When `lukas@hackczech.com` is signed in
(Firebase Auth, the same check as the admin buttons), every badge also gets a
"Schváleno" tick box and the page shows the "Učitelský přehled – kontrola obsahu"
panel with the generated code. Tick the items you have checked and copy the code
back into the file. In B1 lesson lists, teachers see pending items before
approved items; students retain the original lesson order.

Pages with status `Připravuje se` are work in progress (red badge). The admin
console (`reports/index.html`) lists pages with pending items and pages in
preparation. Each page exposes a hidden `[data-review-status]` marker that the
admin reads from a hidden frame.

No review data is sent to a database.

The complete declension overview is at `/grammar/` (`grammar/index.html`).
Its noun, adjective, pronoun and numeral tables use `grammar/forms.js` and
`grammar/overview.js`. Each table and its notes form a separate review item;
approvals are stored in that page's `window.REVIEW_APPROVALS`. The teacher
console includes this overview in its review scan.
The nominative-plural lesson renders only the noun and mladý/jarní nominative
plural rows from the same data, before its gender sections. Its single compact
table groups nouns by gender alongside their mladý/jarní forms and is reviewed
through its own heading. Keep shared forms in
`grammar/forms.js` so both views remain consistent.

The B1 lesson header and interactions use `lessons/B1/core/b1-core.js` and
`b1-core.css`. The lesson overview shares its logo and navigation footer with
lessons through `b1-site.js` and `b1-site.css`. Edit the shared footer links
there. The overview loads the site's existing analytics and consent script;
individual lessons require login and their content may not be visible to search
engines. Their titles, descriptions, canonical URLs and sitemap entries are
maintained in the HTML and `sitemap.xml`.
The shared lesson header links both to all topics and to the current topic's
lesson list. The overview opens a topic directly with `?topic=<number>`.
Reading-comprehension questions mark the selected wrong answer and reveal the
correct answer; the text labels make the result clear without relying on color.

### B1 lesson feedback

Students who sign in can rate each B1 topic lesson using 1–5 stars above Teacher
Live Notes, outside the header. On small screens the stars sit above the notes
bottom bar; on desktop they sit at the top of the notes sidebar.
Choosing a star opens a feedback panel; a comment with at least 10
non-whitespace Unicode characters is required. Saving a rating marks that lesson
green in their overview. A topic turns green only when all its listed lessons
have valid saved ratings; its card shows the completed/total count. Removing a
rating clears topic completion again. It does not
verify that exercises were completed or prevent access to other lessons.
Students can edit their ratings; saved stars are loaded from a live account
subscription and remain visible when reopening the lesson. The B1 overview has
a teacher-only header button linking to `lessons/B1/ratings.html`, where ratings
are shown in a compact table grouped by lesson or student, with natural numeric
lesson order, visible comments and average ratings excluding discarded entries.
Topic and lesson numbers are included in lesson labels.
Ratings, comments, account name and email are
stored at `users/<uid>/b1_lesson_feedback/<encoded-lesson-path>`, using the same
Firebase connection and student-record mechanism as grammar form exercises.

There is no separate database connection or disabled-by-default setup switch.
The existing Firebase rules must allow students to read/write their own feedback
and the teacher to read student records (the dashboard reads `users`, like the
existing reports console). Permission failures are displayed, not treated as
successful saves. Verify access with student, teacher and signed-out accounts;
the deployed rules are managed outside this repository. Hiding the dashboard in
the page alone does not protect feedback. These are client-submitted ratings,
not independently verified completion.

Teachers can exclude and restore ratings without deleting feedback or changing
the student's green completion marker. Exclusions are stored separately at
`users/<uid>/b1_feedback_exclusions/<encoded-lesson-path>` and are omitted from
teacher counts. Student edits do not reset an exclusion. The deployed database
rules must allow only the teacher to write these flags; students should not
have write access to them. Parent write grants cannot be revoked by child rules.
The teacher's confirmed "Smazat" action permanently removes both the rating and
its exclusion flag in one database update. It also clears the student's lesson
completion (and topic completion if applicable). Teacher rules must allow
deletion of these records.

Each lesson has one small ad below its content. It is requested only after
cookie consent and login, and requests non-personalized ads. It uses the
site's existing AdSense slot; account-level Auto ads settings are separate.
On B1 lessons, unrecognized older cookie-consent values prompt for a fresh
choice rather than being treated as consent to ads.

Homework email buttons open the student's email application with the teacher's
address. They do not send automatically or store submissions on the server.
Long texts must be pasted into the message; if automatic copying fails, copy
the text manually. Change the homework recipient once using `HOMEWORK_EMAIL` in
`lessons/B1/core/b1-core.js`. This setting is separate from the teacher account
used for review access.

In the teacher console, open a student's report to set homework correction
credits independently of paid status. A non-negative integer is the remaining
balance; zero or a missing value disables sending, and `unlimited` enables it
without deductions. The value is stored at `users/<uid>/homeworkCorrectionCredits`
in the existing Firebase Realtime Database. Firebase rules must allow the
teacher to set it and students to read and update their own value.
If the balance changes while the teacher is editing it, saving is rejected;
reopen the student's report to see the latest balance before editing again.

Each successful click with non-empty homework deducts a credit before opening
an email draft, even if the draft is abandoned. Students with no credits can
open a prefilled purchase request. This is a client-side convenience gate, not
secure payment enforcement: users able to change their database value can
alter credits, and anyone who knows the address can email directly. A trusted
backend and appropriate database rules are needed for reliable enforcement.
Homework review fingerprints include the correction-credit policy, so existing
homework approvals become pending; other review approvals are unchanged.

Structured lessons may define `practice.passages` with a title and text
containing `___` gaps for open-ended practice. Answers are saved locally under
the lesson's notes key with the `:practice-passages` suffix; they are not
automatically graded or included in homework emails.

Structured lessons without a `marked` list display their model text as reading
comprehension without grammar-marking controls. The shared hide-text and
speaker-gender controls remain available.

For a structured Exercise A sentence with multiple gaps, use an array of
answers as its second entry, in the same order as the `___` placeholders.
Single-gap entries continue to use a string answer. An optional third entry
lists accepted alternatives: an array of strings for a single gap, or an array
of string arrays (one per gap) for a sentence with multiple gaps.
Structured practice activities can provide `practice.image` with `src`, `alt`
and `caption`; its source and alternative text are included in the review
fingerprint. When replacing an image at the same path, increment its `src`
query-string version so its approval becomes pending again.

Structured lessons can set `sharedSentenceBuilding: true` to use the shared
five-step sentence-building activity in Exercise B. Its answers remain in place
when the speaker gender changes; existing structured lessons keep their renderer.

B1 model texts support `\n` for line breaks inside JavaScript strings. In the
older lessons whose model text is written directly in HTML, use `\n` in the
text itself; existing paragraph tags can also separate paragraphs.

## Czech audio

Browser-generated speech uses `js/czech-speech.js`. It waits briefly for the
browser's voice list, selects a voice identified as Czech, and will not fall
back to another language. If no Czech voice is available, a message explains
how to install one; students can retry after reopening the browser. Actual
voice availability depends on the device and browser. Prerecorded audio is
unaffected.

## Grammar practice review

The grammar practice overview remains available at
`exercise/practicing_forms/index.html`. Opening an exercise displays a link with
its `exercise` query parameter; the teacher can also copy this link from the
student report. Students may submit any answered questions for review. Each
submission, including a later resubmission, uses one of the same homework
correction credits; `unlimited` does not use a credit.
Exercise items can list additional accepted spellings in `alternativeAnswers`;
these appear alongside the primary answer when feedback is sent. An item can also
set `feedbackRule` to prefill the teacher comment from a rule in
`PRACTICE_FEEDBACK_RULES` (`reports/index.html`). Each rule has a `matches` check
and only prefills when that known mistake pattern is spotted (other wrong answers
get no prefill). Rules with `appliesTo: "correct"` (such as `both-forms`, which
matches the non-preferred alternative) are shown in a distinct green; rules with
`appliesTo: "incorrect"` prefill for matching wrong answers only.

The teacher console lists pending submissions. Each request stores a snapshot
of the submitted answers at `users/<uid>/grammar_practice/review_requests/<testId>`,
so subsequent student edits do not change the work being reviewed. Sending
feedback publishes the review and removes that request; a new submission is
then allowed. Credit deduction and request creation happen together in a
transaction at `users/<uid>`, as do publishing feedback and clearing a request.
The practice transaction helper keeps a listener on this location until the
transaction completes, so its update sees the account data even when Firebase
would otherwise start with an empty local cache.
Firebase rules must permit the relevant authenticated users to read and write
that transaction location. Verify the deployed rules before relying on this
flow; the repository does not contain those rules. Like B1 credits, this is a
client-side convenience gate rather than secure payment enforcement.

## B1 grammar summaries

The shared summaries are in `lessons/B1/core/b1-grammar.js`, one for each
grammar topic. Edit the appropriate summary there to update every lesson that
uses it. Each topic's `url` is currently `null`, so the detailed-grammar link is
disabled. Set it to a path relative to `b1-grammar.js` when the corresponding
grammar page is ready. Changing a summary or link makes the affected grammar
review approvals pending again; lesson-specific grammar details remain in their
lessons.

Shared authoring guidance for B1 vocabulary, model texts and exercises is in
[`lessons/B1/PRAVIDLA_PRO_TVORBU_LEKCI.md`](lessons/B1/PRAVIDLA_PRO_TVORBU_LEKCI.md).

## Exercise images

In past-tense practice, second-person reflexive forms use `ses` and `sis`
in the word details, audio text, questions and answers. Vocabulary questions
for `ty` include the auxiliary in the answer so reflexive and non-reflexive
options both fit the sentence. The vocabulary list scrolls with its controls;
Start and Zpět remain below the cards.
Question-word previews also keep these controls below the cards. During an
animal quiz, the Úrovně button returns to level selection without clearing
the student's chosen words.
All three quizzes also show a separate link above the exercise to return to
the quiz overview, available during level selection, word preview and practice.

In the animal, past-tense, and question-word exercise databases, image values
can be an Unsplash photo ID or a complete `https://images.unsplash.com/photo-...`
image address copied from Unsplash. The exercises normalize the image URL
automatically. Other image URLs are left unchanged.
When changing a Wikimedia animal image, also update its entry in
`exercise/quizes/animals/image-credits.html` with the photo's author, source,
and license.

Click a vocabulary card to see its picture and forms; click outside or press
Escape to close it. During practice, click an image or focus it and press
Enter or Space to enlarge it.

The vocabulary previews let students mark known words. Unchecked words are
excluded from practice. Guests start with no words selected and their choices
last only for the current page session. Signed-in students use the existing
site login; their choices are stored in the Firebase Realtime Database under
`users/<uid>/exercise_selections`, subject to the existing database rules.
Previous browser-saved choices can optionally be imported without overwriting
choices already stored in the account.

The newer past-tense verb photos are free Unsplash photos: [writing][writing],
[shopping][shopping], [discussion][discussion], [travel][travel],
[driving][driving], [waiting][waiting], and [visiting][visiting].

The following abstract verbs use individual free Unsplash photos, sometimes
as visual metaphors:

| Verb | Photo source |
| --- | --- |
| Vysvětlit | [Teacher explaining](https://unsplash.com/photos/students-in-classroom-with-teacher-presenting-zFSo6bnZJTw) |
| Doporučit | [Thumbs up](https://unsplash.com/photos/woman-with-glasses-gives-a-thumbs-up-TkYe6WPIv6c) |
| Rozhodnout se | [Fork in the road](https://unsplash.com/photos/two-roads-between-trees-u0vgcIOQG08) |
| Vyjednávat | [Agreement](https://unsplash.com/photos/two-people-shaking-hands-over-a-piece-of-paper-4mEyvORkbN0) |
| Přesvědčit | [Persuasive conversation](https://unsplash.com/photos/a-woman-talking-to-a-man-at-a-table-pBJDpxw8Ptk) |
| Přizpůsobit se | [Chameleon](https://unsplash.com/photos/green-chameleon-on-brown-wooden-post-N_GrR8c2EMk) |
| Vyhodnotit | [Rating](https://unsplash.com/photos/a-row-of-yellow-stars-sitting-on-top-of-a-blue-and-pink-surface-0ZUoBtLw3y4) |
| Zprostředkovat | [Group discussion](https://unsplash.com/photos/three-women-sitting-beside-table-bwki71ap-y8) |
| Zdůvodnit | [Presenting evidence](https://unsplash.com/photos/woman-presenting-a-graph-to-an-audience-LzBMjkvZfh8) |
| Zohlednit | [Considering a checklist](https://unsplash.com/photos/hand-checking-off-items-on-a-to-do-list-fXlL5I0IvK0) |
| Specifikovat | [Pointing to details](https://unsplash.com/photos/two-people-reviewing-documents-at-meeting-table-TFFn3BYLc5s) |
| Zpochybnit | [Question mark](https://unsplash.com/photos/a-blue-question-mark-on-a-pink-background-oZuBNC-6E2s) |
| Reflektovat | [Thinking](https://unsplash.com/photos/a-woman-thinking-with-a-pen-at-her-desk-H2K8EFcIfWs) |
| Interpretovat | [Interpreting data](https://unsplash.com/photos/person-using-stylus-on-tablet-with-charts-ykgLX_CwtDw) |
| Formulovat | [Writing](https://unsplash.com/photos/a-person-writing-on-a-piece-of-paper-with-a-pen-8eSrC43qdro) |

[writing]: https://unsplash.com/photos/person-holding-pencil-writing-on-notebook-RdmLSJR-tq8
[shopping]: https://unsplash.com/photos/a-person-pushing-a-shopping-cart-full-of-food-CZtK_E89omo
[discussion]: https://unsplash.com/photos/man-talking-in-the-meeting-jfR5wu2hMI0
[travel]: https://unsplash.com/photos/woman-looking-at-map-while-standing-on-road-KeiUIl9Lzo4
[driving]: https://unsplash.com/photos/a-person-driving-a-car-152sDV0mvgU
[waiting]: https://unsplash.com/photos/people-wait-for-a-train-at-the-station-hCstpTNzmbY
[visiting]: https://unsplash.com/photos/a-group-of-people-looking-at-paintings-in-a-museum-DW-VFIo8W7Y
