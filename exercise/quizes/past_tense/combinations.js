// combinations.js - CZECH PAST TENSE GRAMMAR ENGINE

window.CZECH_GRAMMAR_DB = {
  timeMarkers: [
    { text: "Včera" },
    { text: "Minulý týden" },
    { text: "Předevčírem" },
    { text: "Minulý měsíc" },
    { text: "Minulý rok" },
    { text: "Dnes ráno" },
    { text: "Ve čtvrtek" }
  ],

  subjects: window.CZECH_VERB_DATA.pastSubjects,

  categories: {
    generalWhat: ["úkol", "projekt", "prezentaci", "cvičení"],
    swimmingPlaces: ["v bazénu", "v řece", "v moři", "v rybníku"],
    workPlaces: ["v kanceláři", "v práci", "doma", "na počítači"],
    media: ["na televizi", "na film", "na zprávy", "na seriál"],
    sleepPlaces: ["v posteli", "v hotelu", "doma"],
    foodAndDrink: ["oběd", "večeři", "polévku", "chléb", "pizzu", "kuře"],
    relaxPlaces: ["v parku", "na zahradě", "v sauně", "na gauči"],
    sports: ["fotbal", "tenis", "basketbal", "hokej"],
    studySubjects: ["češtinu", "angličtinu", "matematiku", "historii"],
    studyPlaces: ["ve škole", "na univerzitě", "v knihovně", "v kurzu"],
    phonePeople: ["kamarádovi", "mámě", "tátovi", "doktorovi"],
    readingMedia: ["knihu", "dopis", "článek", "zprávy", "e-mail"],
    placesTo: ["do kina", "do parku", "do práce", "na koncert", "domů"],
    thingsToHave: ["čas", "nápad", "schůzku", "problém", "dovolenou"],
    thingsToWant: ["kávu", "odpočinek", "nové auto", "pauzu"],
    writing: ["dopis", "zprávu", "e-mail"],
    shopping: ["potraviny", "ovoce", "chléb"],
    understanding: ["otázce", "odpovědi", "vysvětlení"],
    travel: ["do Prahy", "do zahraničí", "po Evropě"],
    driving: ["auto", "autobus", "taxi"],
    waiting: ["na vlak", "na kamaráda", "na autobus"],
    visiting: ["muzeum", "kamaráda", "výstavu"],
    explaining: ["pravidlo", "postup", "úkol"],
    recommending: ["film", "knihu", "restauraci"],
    deciding: ["pro změnu", "pro cestu", "pro nový plán"],
    planning: ["dovolenou", "cestu", "schůzku"],
    negotiating: ["o smlouvě", "o ceně", "o podmínkách"],
    persuading: ["kolegu", "kamaráda", "zákazníka"],
    adapting: ["změně", "novým podmínkám", "situaci"],
    evaluating: ["výsledky", "projekt", "nabídku"],
    arranging: ["setkání", "kontakt", "spolupráci"],
    justifying: ["rozhodnutí", "návrh", "změnu"],
    considering: ["náklady", "rizika", "potřeby zákazníků"],
    specifying: ["požadavky", "podmínky", "detaily"],
    questioning: ["tvrzení", "závěr", "rozhodnutí"],
    reflecting: ["zkušenosti", "vlastní práci", "své rozhodnutí"],
    interpreting: ["výsledky", "údaje", "text"],
    formulating: ["otázku", "návrh", "odpověď"]
  },

  verbs: window.CZECH_VERB_DATA.pastOrder.map(id => window.CZECH_VERB_DATA.entries[id].past)
};

window.CZECH_GRAMMAR_DB.verbs.forEach(verb => {
  verb.image = window.exerciseImageUrl(verb.image);
});

window.pastTenseClitics = window.CZECH_VERB_DATA.pastClitics;

window.PAST_SENTENCE_DATABASE = {
  entries: window.CZECH_GRAMMAR_DB.verbs.flatMap(verb =>
    verb.compatibleCategories.flatMap(category => {
      const items = window.CZECH_GRAMMAR_DB.categories[category];
      if (!Array.isArray(items)) throw new Error(`Unknown sentence category: ${category}`);
      return items.map(target => ({
        id: [verb.infinitive, category, target].map(encodeURIComponent).join(":"),
        verb: verb.infinitive,
        category,
        target,
        reflexive: verb.reflexive,
        forms: verb.forms,
        subjects: window.CZECH_GRAMMAR_DB.subjects,
        timeMarkers: window.CZECH_GRAMMAR_DB.timeMarkers
      }));
    })
  )
};

window.generateCombinationQuestion = function(targetDifficulty, restrictToFirstPerson, mode = "grammar") {
  const db = window.CZECH_GRAMMAR_DB;
  const knownVerbs = window.getKnownVerbsThroughLevel(targetDifficulty);
  const currentLevelVerbs = knownVerbs.filter(v => v.level === Number(targetDifficulty));
  const lowerLevelVerbs = knownVerbs.filter(v => v.level < Number(targetDifficulty));
  if (knownVerbs.length === 0) {
    throw new Error(`No known verbs are available for level ${targetDifficulty}.`);
  }

  const eligibleVerbs = db.verbs.filter(verb => verb.level <= Number(targetDifficulty));

  const eligibleSubjects = restrictToFirstPerson
    ? db.subjects.filter(s => s.label.includes("Já"))
    : db.subjects;

  const verbObj = QuizRules.pick(currentLevelVerbs, lowerLevelVerbs);
  const subjectObj = eligibleSubjects[Math.floor(Math.random() * eligibleSubjects.length)];
  const timeMarkerObj = db.timeMarkers[Math.floor(Math.random() * db.timeMarkers.length)];

  const selectedCategoryKey = verbObj.compatibleCategories[Math.floor(Math.random() * verbObj.compatibleCategories.length)];
  const categoryItems = db.categories[selectedCategoryKey];
  const targetItem = categoryItems[Math.floor(Math.random() * categoryItems.length)];

  // Get exact verb form matching subject's number and gender
  const verbPastForm = verbObj.forms[subjectObj.number][subjectObj.gender];
  const firstTwoChars = verbPastForm.substring(0, 2);

  const isVocabularyQuestion = mode === "vocab";
  const isAuxiliaryQuestion = !isVocabularyQuestion && subjectObj.aux !== "" && Math.random() < 0.3;
  const clitics = window.pastTenseClitics(subjectObj.aux, verbObj.reflexive);
  const auxiliaryOptions = ["jsem", "jsi", "jsme", "jste"].map(aux =>
    window.pastTenseClitics(aux, verbObj.reflexive)
  );
  const vocabularyIncludesAuxiliary = isVocabularyQuestion && subjectObj.aux === "jsi";

  let gapTemplateParts = [timeMarkerObj.text];
  let fullSentenceParts = [timeMarkerObj.text];
  let targetCorrectAnswer = "";

  if (isAuxiliaryQuestion) {
    gapTemplateParts.push("[___]");
    gapTemplateParts.push(verbPastForm);

    if (clitics) fullSentenceParts.push(clitics);
    fullSentenceParts.push(verbPastForm);

    targetCorrectAnswer = clitics;
  } else {
    if (!isVocabularyQuestion && clitics) {
      gapTemplateParts.push(clitics);
    } else if (isVocabularyQuestion && subjectObj.aux && !vocabularyIncludesAuxiliary) {
      gapTemplateParts.push(subjectObj.aux);
    }
    gapTemplateParts.push("[___]");
    if (clitics) fullSentenceParts.push(clitics);
    fullSentenceParts.push(verbPastForm);

    targetCorrectAnswer = isVocabularyQuestion
      ? [vocabularyIncludesAuxiliary ? clitics : verbObj.reflexive, verbPastForm].filter(Boolean).join(" ")
      : verbPastForm;
  }

  gapTemplateParts.push(targetItem + ".");
  fullSentenceParts.push(targetItem + ".");

  const sentenceTemplate = gapTemplateParts.join(" ");
  const fullCorrectSentence = fullSentenceParts.join(" ");

  let finalOptions = [];
  if (isAuxiliaryQuestion) {
    finalOptions = auxiliaryOptions;
  } else if (isVocabularyQuestion) {
    const shuffleVerbs = verbs => [...verbs].sort(() => Math.random() - 0.5);
    const distinctDistractors = shuffleVerbs(eligibleVerbs.filter(optionVerb =>
      optionVerb !== verbObj &&
      !optionVerb.compatibleCategories.some(category => verbObj.compatibleCategories.includes(category))
    ));
    const remainingDistractors = shuffleVerbs(eligibleVerbs.filter(optionVerb =>
      optionVerb !== verbObj && !distinctDistractors.includes(optionVerb)
    ));
    const vocabularyVerbs = [verbObj, ...distinctDistractors, ...remainingDistractors].slice(0, 4);
    finalOptions = vocabularyVerbs.map(optionVerb => {
      const form = optionVerb.forms[subjectObj.number][subjectObj.gender];
      const prefix = vocabularyIncludesAuxiliary
        ? window.pastTenseClitics(subjectObj.aux, optionVerb.reflexive)
        : optionVerb.reflexive;
      return [prefix, form].filter(Boolean).join(" ");
    }).sort(() => Math.random() - 0.5);
  } else {
    const verbOptionsSet = new Set();
    verbOptionsSet.add(verbPastForm);
    verbOptionsSet.add(verbObj.forms.SG.M);
    verbOptionsSet.add(verbObj.forms.SG.F);
    verbOptionsSet.add(verbObj.forms.PL.M_ANIM);
    verbOptionsSet.add(verbObj.forms.PL.F);

    finalOptions = Array.from(verbOptionsSet).slice(0, 4);
    finalOptions.sort(() => Math.random() - 0.5);
  }

  finalOptions = QuizRules.options([targetCorrectAnswer], finalOptions,
    isAuxiliaryQuestion ? auxiliaryOptions : db.verbs.map(optionVerb => {
      const form = optionVerb.forms[subjectObj.number][subjectObj.gender];
      const prefix = isVocabularyQuestion
        ? vocabularyIncludesAuxiliary
          ? window.pastTenseClitics(subjectObj.aux, optionVerb.reflexive)
          : optionVerb.reflexive
        : '';
      return [prefix, form].filter(Boolean).join(' ');
    }));

  const wrongAuxList = auxiliaryOptions.filter(a => a !== clitics);
  const wrongAux = wrongAuxList[Math.floor(Math.random() * wrongAuxList.length)];

  return {
    isAuxQuestion: isAuxiliaryQuestion,
    verbInfinitive: verbObj.infinitive,
    verbTranslation: verbObj.translation,
    verbImage: verbObj.image,
    subjectSymbol: subjectObj.symbol,
    subjectColor: subjectObj.color,
    subjectLabel: subjectObj.label,
    subjectPronoun: subjectObj.pronoun,
    sentenceTemplate: sentenceTemplate,
    fullCorrectSentence: fullCorrectSentence,
    correctPastForm: targetCorrectAnswer,
    actualPastVerb: verbPastForm,
    firstTwoChars: firstTwoChars,
    auxiliary: subjectObj.aux ? clitics : "",
    auxiliaryOptions,
    wrongAuxiliary: wrongAux,
    timeMarker: timeMarkerObj.text,
    reflexive: verbObj.reflexive,
    targetItem: targetItem,
    options: finalOptions
  };
};

window.getKnownVerbsThroughLevel = function(level) {
  const db = window.CZECH_GRAMMAR_DB;
  return db.verbs.filter(verb =>
    verb.level <= Number(level) &&
    Array.isArray(verb.compatibleCategories) &&
    verb.compatibleCategories.some(category => db.categories[category]?.length) &&
    QuizRules.eligible(verb.level, level, () => window.isPracticeWordKnown("verb", verb.infinitive, true))
  );
};