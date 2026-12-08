# main
main page

## B1 lesson review

Sign in as the site teacher to see the review checkboxes and teacher overview in
the food, family, travel, work, and shopping lessons. Each lesson keeps its own content
in its HTML file, and the review logic is in the shared B1 core.
Review individual vocabulary
entries, quiz questions and exercises, or the grammar, model text, practice
activity and homework as sections. Pending items appear first in teacher mode;
the overview can reorder them again during class.

The checkboxes save a separate draft for each lesson in this browser only. To publish approvals, copy the
generated script from the teacher overview, replace the existing
`window.B1_LESSON_REVIEW` script near the top of the lesson HTML, and publish the site.
The comment immediately above that script marks the replacement location.
Students see the published state, not the local draft. The overview can also
discard the local draft. No student answers or review approvals are sent to a
database.

Approvals contain SHA-256 fingerprints of the reviewed lesson data. Changed
items return to pending; changing the model text also invalidates its quiz
questions. Exercise and question numbers identify their entries, so reordering
them can require review again. If shared rendering or instructions in
`lessons/B1/core/b1-core.js` change what is being reviewed, increment
`FORMAT_VERSION` in `lessons/B1/core/b1-core.js` to invalidate
all lesson approvals. Fingerprinting requires a secure context such as HTTPS or
localhost.

The B1 lesson header and interactions use `lessons/B1/core/b1-core.js` and
`b1-core.css`. The lesson overview shares its logo and navigation footer with
lessons through `b1-site.js` and `b1-site.css`. Edit the shared footer links
there. The overview loads the site's existing analytics and consent script;
individual lessons require login and their content may not be visible to search
engines. Their titles, descriptions, canonical URLs and sitemap entries are
maintained in the HTML and `sitemap.xml`.
Reading-comprehension questions mark the selected wrong answer and reveal the
correct answer; the text labels make the result clear without relying on color.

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
these appear alongside the primary answer when feedback is sent.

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

## Exercise images

In the animal, past-tense, and question-word exercise databases, image values
can be an Unsplash photo ID or a complete `https://images.unsplash.com/photo-...`
image address copied from Unsplash. The exercises normalize the image URL
automatically. Other image URLs are left unchanged.
When changing a Wikimedia animal image, also update its entry in
`exercise/A1/animals/image-credits.html` with the photo's author, source,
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
