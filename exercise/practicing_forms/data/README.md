# Practice exercise data

`exercises.json` is the shared source for the student exercises and teacher dashboard.
Each word occurs once as a key in `words`; its case forms, tenses and shopping questions
are stored under that key. Renaming a key changes the displayed word in every exercise.
Declined and conjugated answers are explicit Czech forms and must be edited separately.

- Under `cases`, each case has singular and plural noun answers. Adjective exercises
  use those same noun answers together with a shared set in `adjectiveForms`.
  Changing a noun answer therefore also changes the noun shown in the adjective exercise.
- Under `tenses`, persons with the same answer share one entry in `forms`. The `order`
  fields preserve the original person order.
- Prepositions are generated from the case and the next word. Alternative noun answers,
  feedback rules and selected adjective alternatives are kept with the relevant case form.
  Alternatives are equally acceptable unless `preferredAnswer` explicitly marks a preferred form.
- Do not change existing case IDs, tense IDs or person IDs: saved answers and teacher
  feedback use those IDs. New words need unique IDs following the existing format.

The teacher dashboard generates editable feedback for answered items and an editable
overall summary. Drafts remain private until sent; previously published feedback is
not changed automatically. Students see the sent overall feedback below the questions.

The images shown in the case overviews are stored in the repository's `Overviews` directory.
Run `python -m unittest discover -s exercise\practicing_forms -p test_exercises.py` and
`node exercise\practicing_forms\test_data.js` from the repository root to test data changes.
