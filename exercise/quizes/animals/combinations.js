// combinations.js

window.ANIMAL_DATABASE = {
  verbTemplates: [
    {
      id: "videti",
      infinitive: "VIDĚT",
      caseKey: "acc",
      caseName: "4. pád (Akuzativ)",
      buildSentence: (animal, form, isPlural) => {
        const past = isPlural ? "Viděli jsme" : (animal.gender === "F" ? "Viděla jsem" : "Viděl jsem");
        return `${past} [___].`;
      }
    },
    {
      id: "rikati",
      infinitive: "ŘÍKAT",
      caseKey: "dat",
      caseName: "3. pád (Dativ)",
      buildSentence: (animal, form, isPlural) => {
        const verb = isPlural ? "Říkali jsme" : "Říkám";
        return `${verb} [___] tajemství.`;
      }
    },
    {
      id: "jiti_s",
      infinitive: "JÍT S",
      caseKey: "inst",
      caseName: "7. pád (Instrumentál)",
      buildSentence: (animal, form, isPlural) => {
        const prep = /^[vf]/i.test(form) ? "se" : "s";
        return `Jdu na procházku ${prep} [___].`;
      }
    },
    {
      id: "mluviti_o",
      infinitive: "MLUVIT O",
      caseKey: "loc",
      caseName: "6. pád (Lokál)",
      buildSentence: (animal, form, isPlural) => {
        const verb = isPlural ? "Mluvili jsme" : "Mluvil jsem";
        return `${verb} o [___].`;
      }
    },
    {
      id: "bat_se",
      infinitive: "BÁT SE",
      caseKey: "gen",
      caseName: "2. pád (Genitiv)",
      buildSentence: (animal, form, isPlural) => {
        const verb = isPlural ? "Báli jsme se" : "Bál jsem se";
        return `${verb} [___].`;
      }
    },
    {
      id: "to_je_krasny",
      infinitive: "BÝT (Přídavné jméno)",
      caseKey: "nom",
      caseName: "1. pád (Nominativ)",
      buildSentence: (animal, form, isPlural) => {
        if (isPlural) {
          return animal.gender === "M_ANIM" ? "To jsou krásní [___]." : "To jsou krásné [___].";
        }
        if (animal.gender === "F") return "To je krásná [___].";
        if (animal.gender === "N") return "To je krásné [___].";
        return "To je krásný [___].";
      }
    }
  ],

  levels: {
    1: {
      name: "A1 – Začátečník",
      icon: "🌱",
      animals: [
  "pes",
  "kocka",
  "kun",
  "krava",
  "byk",
  "tele",
  "ovce",
  "koza",
  "prase",
  "slepice",
  "kohout",
  "kure",
  "mys",
  "medved"
].map(id => window.CZECH_NOUN_DATA.get(id))
    },
    2: {
      name: "A2 – Mírně pokročilý",
      icon: "🌿",
      animals: [
  "vlk",
  "ryba",
  "losos",
  "uhor",
  "kapr",
  "pstruh",
  "treska",
  "liska",
  "zajic",
  "kralik",
  "jezek",
  "veverka",
  "krecek",
  "morce",
  "osel",
  "had",
  "zaba",
  "komar",
  "kachna",
  "husa",
  "labut",
  "papousek",
  "kanar",
  "orel",
  "sova",
  "zralok",
  "delfin",
  "velryba",
  "tulen",
  "krokodil",
  "hroch",
  "nosorozec",
  "gepard",
  "zirafa",
  "zebra",
  "gorila",
  "panda",
  "klokan"
].map(id => window.CZECH_NOUN_DATA.get(id))
    },
    3: {
      name: "B1 – Středně pokročilý",
      icon: "🌳",
      animals: [
  "jelen",
  "srnec",
  "divocak",
  "lisak",
  "netopyr",
  "vydra",
  "bobr",
  "jezevec",
  "rys",
  "los",
  "opice",
  "slon",
  "lev",
  "tygr",
  "velbloud",
  "tucnak",
  "plamenak",
  "pelikan",
  "racek",
  "datel",
  "kukacka",
  "krab",
  "humr",
  "snek",
  "zizala",
  "vcela",
  "mravenec",
  "pavouk",
  "moucha",
  "motyl",
  "blecha",
  "zelva"
].map(id => window.CZECH_NOUN_DATA.get(id))
    },
    4: {
      name: "B2 – Vyšší střední",
      icon: "🦅",
      animals: [
  "chobotnice",
  "meduza",
  "rejnok",
  "zmije",
  "mlok",
  "colek",
  "svetluska",
  "lednacek",
  "bazant",
  "cap",
  "vlastovka",
  "vrana",
  "havran",
  "pstros",
  "sup",
  "jesterka",
  "hyena",
  "puma",
  "jaguar"
].map(id => window.CZECH_NOUN_DATA.get(id))
    },
    5: {
      name: "C1 – Pokročilý",
      icon: "👑",
      animals: [
  "kamzik",
  "jestrab",
  "sokol",
  "slephys",
  "tetrev",
  "svinucha",
  "vosa",
  "srsen",
  "kliste",
  "stonozka"
].map(id => window.CZECH_NOUN_DATA.get(id))
    },
    6: {
      name: "C2 – Mistr / Exotika",
      icon: "🐉",
      animals: [
  "rosnicka",
  "manta",
  "koroptev",
  "korela",
  "sasanka",
  "lumik",
  "mandelinka"
].map(id => window.CZECH_NOUN_DATA.get(id))
    }
  }
};

Object.values(window.ANIMAL_DATABASE.levels).forEach(level => {
  level.animals.forEach(animal => {
    animal.image = window.exerciseImageUrl(animal.image);
  });
});

window.getAnimalsForLevel = function(lvl) {
    const levelData = window.ANIMAL_DATABASE.levels[lvl];
    
    // Include unchecked animals in the preview so students can enable them.
    if (levelData && levelData.animals) {
        return levelData.animals;
    }
    
    return [];
};

window.getKnownAnimalsForLevel = function(lvl) {
  return window.getAnimalsForLevel(lvl).filter(animal =>
    window.isPracticeWordKnown("animal", animal.id, animal.approved)
  );
};

window.getKnownAnimalsThroughLevel = function(lvl) {
  return Object.keys(window.ANIMAL_DATABASE.levels)
    .filter(level => Number(level) <= Number(lvl))
    .flatMap(level => window.getKnownAnimalsForLevel(Number(level)));
};

const animalAlternativeForms = window.CZECH_NOUN_DATA.alternatives;

window.getAnimalForms = function(animal, numberKey, caseKey) {
  const primaryForm = animal.declension[numberKey][caseKey];
  const alternateForms =
    animalAlternativeForms[animal.id]?.[numberKey]?.[caseKey] || [];
  const dativeAlternatives = caseKey === "dat"
    ? animalAlternativeForms[animal.id]?.[numberKey]?.loc || []
    : [];
  return [...new Set([primaryForm, ...alternateForms, ...dativeAlternatives].filter(Boolean))];
};

window.ANIMAL_SENTENCE_DATABASE = {
  entries: Object.values(window.ANIMAL_DATABASE.levels).flatMap(level =>
    level.animals.flatMap(animal => window.ANIMAL_DATABASE.verbTemplates.flatMap(template =>
      ["singular", "plural"].map(number => {
        const answers = window.getAnimalForms(animal, number, template.caseKey);
        const sentence = template.buildSentence(animal, answers[0], number === "plural");
        return {
          id: [animal.id, template.id, number].map(encodeURIComponent).join(":"),
          animalId: animal.id,
          label: `${template.caseName} · ${number === "plural" ? "množné číslo" : "jednotné číslo"}`,
          sentence,
          answers,
          examples: answers.map(answer => sentence.replace("[___]", answer))
        };
      })
    ))
  )
};

window.generateAnimalQuestion = function(userLevel) {
  const selectedLevel = Number(userLevel);
  const levels = window.ANIMAL_DATABASE.levels;

  const currentLevelAnimals = window.getKnownAnimalsForLevel(selectedLevel);

  const lowerLevelAnimals = Object.keys(levels)
    .filter(levelNumber => Number(levelNumber) < selectedLevel)
    .flatMap(levelNumber => window.getKnownAnimalsForLevel(Number(levelNumber)));

  let selectedPool;

  // 50% current level, 50% lower levels
  if (currentLevelAnimals.length > 0 && lowerLevelAnimals.length > 0) {
    selectedPool = Math.random() < 0.5
      ? currentLevelAnimals
      : lowerLevelAnimals;
  } else if (currentLevelAnimals.length > 0) {
    // Only current level has available words
    selectedPool = currentLevelAnimals;
  } else if (lowerLevelAnimals.length > 0) {
    // Current level is empty: use animals from lower levels
    selectedPool = lowerLevelAnimals;

  } else {
    console.error("No known animals are available for this level.");
    return null;
  }

  // Select a random animal from the chosen level
  const selectedAnimal =
    selectedPool[Math.floor(Math.random() * selectedPool.length)];

  const templates = window.ANIMAL_DATABASE.verbTemplates;
  const selectedTemplate = templates[Math.floor(Math.random() * templates.length)];

  const isPlural = Math.random() < 0.2;
  const numberKey = isPlural ? "plural" : "singular";
  const targetCaseKey = selectedTemplate.caseKey;

  const correctTargets = window.getAnimalForms(selectedAnimal, numberKey, targetCaseKey);
  const correctTarget = correctTargets[0];
  const sentenceTemplate = selectedTemplate.buildSentence(selectedAnimal, correctTarget, isPlural);
  const fullCorrectSentence = sentenceTemplate.replace("[___]", correctTarget);

  let distractor = selectedAnimal.nominative;
  if (distractor.toLowerCase() === correctTarget.toLowerCase()) {
    distractor = selectedAnimal.declension.singular.inst;
  }

  const optionSet = new Set();
  optionSet.add(correctTarget);
  [...Object.values(selectedAnimal.declension.singular), ...Object.values(selectedAnimal.declension.plural)]
    .filter(form => !correctTargets.includes(form))
    .forEach(form => optionSet.add(form));

  let finalOptions = Array.from(optionSet).slice(0, 4);
  finalOptions.sort(() => Math.random() - 0.5);

  return {
    animal: selectedAnimal,
    template: selectedTemplate,
    isPlural: isPlural,
    sentenceTemplate: sentenceTemplate,
    fullCorrectSentence: fullCorrectSentence,
    correctTarget: correctTarget,
    correctTargets: correctTargets,
    distractor: distractor,
    options: finalOptions
  };
};
