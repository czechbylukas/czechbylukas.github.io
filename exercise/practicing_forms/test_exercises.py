import json
import unittest
from pathlib import Path


def unique_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Duplicate JSON key: " + key)
        result[key] = value
    return result


DATA = json.loads((Path(__file__).parent / "data" / "exercises.json").read_text(encoding="utf-8"),
                  object_pairs_hook=unique_keys)
WORDS = DATA["words"]


def tense_forms(test_id, verb):
    entry = WORDS[verb]["tenses"][test_id]
    return [
        {"id": entry["id"] + "-" + person["id"], "person": person["person"], "answer": form["answer"]}
        for form in entry["forms"] for person in form["persons"]
    ]


class ExerciseDataTests(unittest.TestCase):
    def test_past_tense_new_persons_and_plural_auxiliaries(self):
        items = tense_forms("past-tense", "jmenovat se")
        forms = {item["person"]: item["answer"] for item in items}
        self.assertEqual(forms["ono"], "jmenovalo se")
        self.assertEqual(forms["vy (muži)"], "jmenovali jste se")
        self.assertEqual(forms["vy (ženy)"], "jmenovaly jste se")
        self.assertEqual(forms["ona (střední rod, množné číslo)"], "jmenovala se")
        self.assertEqual(forms["my (muži)"], "jmenovali jsme se")
        self.assertEqual(forms["my (ženy)"], "jmenovaly jsme se")

    def test_present_and_future_include_neuter_plural(self):
        for test_id, verb, expected in [
            ("present-tense", "chodit", "chodí"),
            ("future-tense", "jít", "půjdou"),
        ]:
            with self.subTest(test_id=test_id):
                item = next(item for item in tense_forms(test_id, verb)
                            if item["person"] == "ona (střední rod, množné číslo)")
                self.assertEqual(item["answer"], expected)

    def test_instrumental_adjective_uses_shared_forms(self):
        plural = WORDS["student"]["cases"]["case-7"]["plural"]
        adjectives = DATA["adjectiveForms"]["case-7"]["plural"][plural["adjectiveSet"]]
        self.assertEqual(plural["answer"], "studenty")
        self.assertEqual(adjectives["mladý"], "mladými")

    def test_locative_singular_alternatives_and_feedback(self):
        alternatives = {
            "nájemník": ("nájemníkovi", "nájemníku"),
            "sklep": ("sklepě", "sklepu"),
            "strop": ("stropě", "stropu"),
            "stůl": ("stole", "stolu"),
            "světlo": ("světlu", "světle"),
            "spolubydlící": ("spolubydlícím", "spolubydlící"),
        }
        for word, (answer, alternative) in alternatives.items():
            with self.subTest(word=word):
                singular = WORDS[word]["cases"]["case-6"]["singular"]
                self.assertEqual(singular["answer"], answer)
                self.assertEqual(singular["alternativeAnswers"], [alternative])
                self.assertEqual(singular["feedbackRule"], "both-forms")
                if word == "nájemník":
                    self.assertEqual(singular["preferredAnswer"], "nájemníkovi")
                else:
                    self.assertNotIn("preferredAnswer", singular)

        for word in ("nájem", "podnájem", "pronájem"):
            with self.subTest(word=word):
                singular = WORDS[word]["cases"]["case-6"]["singular"]
                self.assertEqual(singular["feedbackRule"], "movable-e")

        for word, case_id, preferred in (
            ("básník", "case-3", "básníkovi"),
            ("čtenář", "case-3", "čtenářovi"),
            ("majitel", "case-6", "majitelovi"),
        ):
            with self.subTest(word=word):
                singular = WORDS[word]["cases"][case_id]["singular"]
                self.assertEqual(singular["preferredAnswer"], preferred)

        self.assertEqual(WORDS["terasa"]["cases"]["case-6"]["singular"]["answer"], "terase")

    def test_tense_answer_ids_are_unique(self):
        for test_id in ("past-tense", "present-tense", "future-tense"):
            ids = [item["id"] for verb, word in WORDS.items() if test_id in word.get("tenses", {})
                   for item in tense_forms(test_id, verb)]
            with self.subTest(test_id=test_id):
                self.assertEqual(len(ids), len(set(ids)))

    def test_tense_answers_are_not_duplicated_within_a_verb(self):
        for verb, word in WORDS.items():
            for test_id, tense in word.get("tenses", {}).items():
                answers = [form["answer"] for form in tense["forms"]]
                with self.subTest(verb=verb, test_id=test_id):
                    self.assertEqual(len(answers), len(set(answers)))


if __name__ == "__main__":
    unittest.main()
