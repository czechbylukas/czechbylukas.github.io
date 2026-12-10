// Master sentence database shared by all B1 grammar topics.
// Each sentence can hold correct answers for several topics (keys in `answers`).
// A topic builds its exercises from every sentence that has an entry for it,
// so add new sentences here when one sentence serves several grammar topics.
// `forms` are the distractors shown in multiple-choice and fill-gap games.

export const sentences = [
    {
        id: "supermarket-slevy",
        text: "Supermarket v našem městě {{gap}} velké slevy na potraviny.",
        hint: "nabízet",
        answers: { present: ["nabízejí"], future: ["budou nabízet"] },
        forms: ["nabízejí", "budou nabízet", "nabízí", "nabídnou", "nabízíme"]
    },

    // Aspect (vid)
    { id: "aspect-1", text: "Každý večer {{gap}} několik stran románu.", hint: "číst", answers: { aspect: ["čtu"] }, forms: ["čtu", "přečtu", "přečteš", "čteme"] },
    { id: "aspect-2", text: "Do zítřka {{gap}} celou zprávu.", hint: "přečíst", answers: { aspect: ["přečtu"] }, forms: ["přečtu", "čtu", "čteš", "čteme"] },
    { id: "aspect-3", text: "Právě {{gap}} večeři, můžeš přijít později?", hint: "vařit", answers: { aspect: ["vařím"] }, forms: ["vařím", "uvařím", "uvaříš", "vaříme"] },
    { id: "aspect-4", text: "Až dorazí hosté, {{gap}} kávu.", hint: "uvařit", answers: { aspect: ["uvařím"] }, forms: ["uvařím", "vařím", "uvaříš", "vaříme"] },
    { id: "aspect-5", text: "Včera jsem {{gap}} celý den na zahradě.", hint: "pracovat", answers: { aspect: ["pracoval"] }, forms: ["pracoval", "opracoval", "pracuje", "pracuji"] },
    { id: "aspect-6", text: "Konečně jsme {{gap}} problém, který nás dlouho trápil.", hint: "vyřešit", answers: { aspect: ["vyřešili"] }, forms: ["vyřešili", "řešili", "řešíme", "vyřešíme"] },
    { id: "aspect-7", text: "Když mám volno, často {{gap}} nové recepty.", hint: "zkoušet", answers: { aspect: ["zkouším"] }, forms: ["zkouším", "vyzkouším", "zkusím", "zkoušíme"] },
    { id: "aspect-8", text: "O víkendu {{gap}} nový sportovní kurz.", hint: "vyzkoušet", answers: { aspect: ["vyzkouším"] }, forms: ["vyzkouším", "zkouším", "zkoušíš", "zkoušíme"] },

    // Future (budoucí čas)
    { id: "future-1", text: "Zítra ráno {{gap}} důležitý e-mail.", hint: "napsat", answers: { future: ["napíšu"] }, forms: ["napíšu", "budu psát", "napíšeš", "napíšeme"] },
    { id: "future-2", text: "Příští týden {{gap}} na novém projektu.", hint: "pracovat", answers: { future: ["budu pracovat"] }, forms: ["budu pracovat", "pracuji", "budeš pracovat", "budeme pracovat"] },
    { id: "future-3", text: "Až přijdeš domů, {{gap}} ti všechno.", hint: "vysvětlit", answers: { future: ["vysvětlím"] }, forms: ["vysvětlím", "budu vysvětlovat", "vysvětlíš", "vysvětlíme"] },
    { id: "future-4", text: "V sobotu {{gap}} do Brna vlakem.", hint: "jet", answers: { future: ["pojedu"] }, forms: ["pojedu", "budu jet", "pojedeš", "pojedeme"] },
    { id: "future-5", text: "Večer se {{gap}} na zkoušku.", hint: "připravovat se", answers: { future: ["budu připravovat"] }, forms: ["budu připravovat", "připravím", "budeš připravovat", "budeme připravovat"] },
    { id: "future-6", text: "Až skončí porada, {{gap}} domů.", hint: "jít", answers: { future: ["půjdu"] }, forms: ["půjdu", "budu jít", "pojedu", "půjdeš"] },
    { id: "future-7", text: "Podle předpovědi {{gap}} celý den pršet.", hint: "být", answers: { future: ["bude"] }, forms: ["bude", "budu", "budou", "budeš"] },
    { id: "future-8", text: "Do konce měsíce {{gap}} všechny dokumenty.", hint: "vyřídit", answers: { future: ["vyřídíme"] }, forms: ["vyřídíme", "budeme vyřizovat", "vyřídíte", "vyřídím"] },

    // Nominative plural (nominativ plurálu)
    { id: "nom-pl-1", text: "V historickém centru stojí dva {{gap}}.", hint: "starý dům", answers: { "nominative-plural": ["staré domy"] }, forms: ["staré domy", "staří domové", "stará domy", "starý domy"] },
    { id: "nom-pl-2", text: "Na konferenci vystoupili tři {{gap}}.", hint: "český lékař", answers: { "nominative-plural": ["čeští lékaři"] }, forms: ["čeští lékaři", "české lékaře", "česká lékaři", "čeští lékařové"] },
    { id: "nom-pl-3", text: "V galerii visí zajímavé {{gap}}.", hint: "moderní obraz", answers: { "nominative-plural": ["moderní obrazy"] }, forms: ["moderní obrazy", "moderní obrazové", "moderní obrazů", "moderní obraz"] },
    { id: "nom-pl-4", text: "Na stole leží dvě {{gap}}.", hint: "nová kniha", answers: { "nominative-plural": ["nové knihy"] }, forms: ["nové knihy", "noví knihové", "nová knihy", "nový knihy"] },
    { id: "nom-pl-5", text: "V parku si hrály malé {{gap}}.", hint: "dítě", answers: { "nominative-plural": ["děti"] }, forms: ["děti", "děťové", "děta", "dětí"] },
    { id: "nom-pl-6", text: "Do soutěže se přihlásily talentované {{gap}}.", hint: "studentka", answers: { "nominative-plural": ["studentky"] }, forms: ["studentky", "studenti", "studentka", "studentkové"] },
    { id: "nom-pl-7", text: "Na náměstí se sešli zahraniční {{gap}}.", hint: "zahraniční turista", answers: { "nominative-plural": ["turisté"] }, forms: ["turisté", "turisty", "turista", "turistové"] },
    { id: "nom-pl-8", text: "V okolí města vznikla nová {{gap}}.", hint: "sportovní centrum", answers: { "nominative-plural": ["sportovní centra"] }, forms: ["sportovní centra", "sportovní centry", "sportovní centrum", "sportovní centři"] }
];
