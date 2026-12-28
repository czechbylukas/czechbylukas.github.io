window.QUESTION_DATABASE = {
    levels: Object.fromEntries(Object.entries(window.CZECH_QUESTION_DATA.levels).map(([level, data]) =>
        [level, { ...data, questions: data.questions.map(question => ({ ...question })) }]))
};

const questionWordSentences = {
    "kdy": "[___] začíná kurz? Zítra.",
    "kdo": "[___] přišel? Jana.",
    "kde": "[___] je kniha? Na stole.",
    "proc": "[___] nejdeš ven? Protože prší.",
    "v-kolik": "[___] začíná film? V sedm hodin.",
    "kolik": "[___] máš sourozenců? Dva.",
    "ktery": "[___] z těchto vlaků jede do Brna? Ten vlevo.",
    "jaky": "[___] film chceš vidět? Dobrodružný.",
    "co": "[___] čteš? Knihu.",
    "odkud": "[___] pocházíš? Z Prahy.",
    "odkdy": "[___] pracuješ v Praze? Od ledna.",
    "dokdy": "[___] máte otevřeno? Do šesti hodin.",
    "jak-casto": "[___] chodíš plavat? Dvakrát týdně.",
    "jak": "[___] se dostanu na nádraží? Autobusem číslo dvě.",
    "kam": "[___] jdeš? Do školy.",
    "jak-dlouho": "[___] trvá film? Dvě hodiny.",
    "ci": "[___] je ten batoh? Je Martinův.",
    "bez-koho": "[___] nepůjdeš na výlet? Bez sestry.",
    "pro-koho": "[___] je ten dárek? Pro maminku.",
    "ke-komu": "[___] jdeš na návštěvu? K babičce.",
    "o-kom": "[___] si povídáte? O učitelce.",
    "s-kym": "[___] jdeš do kina? S kamarádem.",
    "bez-ceho": "[___] neuděláš čaj? Bez vody.",
    "pro-co": "[___] jdeš do obchodu? Pro mléko.",
    "k-cemu": "[___] používáš nůžky? Ke stříhání papíru.",
    "o-cem": "[___] je ta kniha? O historii.",
    "cim": "[___] píšeš? Modrou tužkou.",
    "kolikrat": "[___] jsi byl v Praze? Třikrát.",
    "s-cim": "[___] piješ čaj? S citronem.",
    "za-jak-dlouho": "[___] přijede autobus? Za deset minut.",
    "na-koho": "[___] čekáš? Na sestru.",
    "na-co": "[___] čekáš? Na autobus.",
    "pred-kym": "[___] se schováváš? Před bratrem.",
    "pred-cim": "[___] se schováváš? Před deštěm.",
    "kvuli-komu": "[___] jsi přišel? Kvůli kamarádovi.",
    "kvuli-cemu": "[___] jsi nepřišel? Kvůli nemoci.",
    "od-koho": "[___] máš ten dopis? Od babičky.",
    "od-ceho": "[___] je ten klíč? Od domu.",
    "v-kom": "[___] vidíš vzor? V učitelce.",
    "v-cem": "[___] neseš knihy? V tašce.",
    "podle-koho": "[___] je ten obraz namalovaný? Podle fotografky.",
    "podle-ceho": "[___] vaříš? Podle receptu.",
    "vuci-komu": "[___] má závazek? Vůči své rodině.",
    "vuci-cemu": "[___] je tento materiál odolný? Vůči vodě.",
    "navzdory-cemu": "[___] pokračovali v cestě? Navzdory dešti.",
    "diky-komu": "[___] jsi práci dokončil? Díky kolegyni.",
    "diky-cemu": "[___] jsi našel cestu? Díky mapě.",
    "v-ramci-ceho": "[___] se setkání koná? V rámci konference.",
    "na-zaklade-ceho": "[___] ses rozhodl? Na základě zkušeností.",
    "za-jakych-podminek": "[___] smlouvu podepíšeš? Pokud se dohodneme na ceně.",
    "jakym-zpusobem": "[___] zaplatíš? Kartou.",
    "z-jakeho-duvodu": "[___] je škola zavřená? Kvůli opravě.",
    "vzhledem-k-cemu": "[___] změnili plán? Vzhledem k počasí.",
    "s-ohledem-na-co": "[___] upravili program? S ohledem na děti.",
    "na-ukor-ceho": "[___] získali více času na práci? Na úkor odpočinku.",
    "v-dusledku-ceho": "[___] byla silnice uzavřena? V důsledku povodní.",
    "za-jakym-ucelem": "[___] přijeli? Aby navštívili rodinu.",
    "za-jakych-okolnosti": "[___] bys změnil práci? Kdybych dostal lepší nabídku.",
    "v-jake-mire": "[___] projekt splnil očekávání? Z velké části.",
    "nakolik": "[___] je zpráva spolehlivá? Jen částečně.",
    "v-porovnani-s-cim": "[___] je tento vůz úspornější? V porovnání s předchozím modelem.",
    "na-rozdil-od-ceho": "[___] nový systém funguje rychle? Na rozdíl od starého.",
    "z-jakeho-hlediska": "[___] návrh posuzujete? Z ekonomického.",
    "v-jakem-smyslu": "[___] je ten výsledek překvapivý? Je lepší, než jsme čekali.",
    "do-jake-miry": "[___] můžeme výsledkům věřit? Jen částečně.",
    "za-jakych-predpokladu": "[___] výpočet platí? Pokud se podmínky nezmění.",
    "na-jakem-zaklade": "[___] bylo rozhodnutí přijato? Na základě důkazů.",
    "z-jake-priciny": "[___] došlo ke zpoždění? Kvůli poruše.",
    "v-jake-souvislosti": "[___] jsi o tom slyšel? V souvislosti s projektem.",
    "do-ceho": "[___] jsi nalil vodu? Do sklenice.",
    "nad-cim": "[___] přemýšlíš? Nad úkolem.",
    "pod-cim": "[___] leží kniha? Pod stolem."
};

Object.values(window.QUESTION_DATABASE.levels).forEach(level => {
    level.questions.forEach(question => {
        question.image = window.VocabularyIllustrations.question(question);
        question.sentenceTemplate = questionWordSentences[question.id];
    });
});

window.QUESTION_SENTENCE_DATABASE = {
    entries: Object.values(window.QUESTION_DATABASE.levels).flatMap(level => level.questions.map(question => {
        if (!question.sentenceTemplate || !question.sentenceTemplate.includes("[___]")) {
            throw new Error(`Missing sentence for question word: ${question.id}`);
        }
        const answer = question.sentenceTemplate.startsWith("[___]")
            ? question.czech.charAt(0).toLocaleUpperCase("cs") + question.czech.slice(1)
            : question.czech;
        return {
            id: question.id, questionId: question.id, label: question.czech,
            sentence: question.sentenceTemplate, answer: question.czech,
            examples: [question.sentenceTemplate.replace("[___]", answer)]
        };
    }))
};

window.getQuestionWordsForLevel = level => {
    const levelData = window.QUESTION_DATABASE.levels[level];
    return levelData ? levelData.questions.filter(question =>
        window.isPracticeWordKnown('question', question.id, question.approved)
    ) : [];
};

window.getQuestionWordsThroughLevel = level =>
    Object.keys(window.QUESTION_DATABASE.levels)
        .filter(levelNumber => Number(levelNumber) <= Number(level))
        .flatMap(levelNumber => window.QUESTION_DATABASE.levels[levelNumber].questions.filter(question =>
            QuizRules.eligible(levelNumber, level, () =>
                window.isPracticeWordKnown('question', question.id, question.approved))));
