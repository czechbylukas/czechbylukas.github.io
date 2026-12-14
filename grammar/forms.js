// One source for the full paradigms and the lesson's nominative-plural summary.
export const cases = [
    "1. nominativ", "2. genitiv", "3. dativ", "4. akuzativ",
    "5. vokativ", "6. lokál", "7. instrumentál"
];

const rows = text => text.split("\n").map(row => row.split("|").map(cell => cell.trim()));
const forms = text => text.split("|").map(cell => cell.trim());
const noun = (id, title, gender, singular, plural, note = "") => ({
    id, title, gender, headers: ["Jednotné číslo", "Množné číslo"],
    rows: forms(singular).map((form, index) => [form, forms(plural)[index]]), note
});

export const nouns = [
    noun("mesto", "město", "Střední", "město|města|městu|město|město|městě / městu|městem", "města|měst|městům|města|města|městech|městy",
        "Tvary konkrétních slov se mohou lišit: v jablku; v jablkách / jablcích."),
    noun("more", "moře", "Střední", "moře|moře|moři|moře|moře|moři|mořem", "moře|moří|mořím|moře|moře|mořích|moři"),
    noun("kure", "kuře", "Střední", "kuře|kuřete|kuřeti|kuře|kuře|kuřeti|kuřetem", "kuřata|kuřat|kuřatům|kuřata|kuřata|kuřatech|kuřaty"),
    noun("staveni", "stavení", "Střední", "stavení|stavení|stavení|stavení|stavení|stavení|stavením", "stavení|stavení|stavením|stavení|stavení|staveních|staveními"),
    noun("zena", "žena", "Ženský", "žena|ženy|ženě|ženu|ženo|ženě|ženou", "ženy|žen|ženám|ženy|ženy|ženách|ženami"),
    noun("ruze", "růže", "Ženský", "růže|růže|růži|růži|růže|růži|růží", "růže|růží|růžím|růže|růže|růžích|růžemi",
        "Některá slova mají ve 2. pádě množného čísla nulovou koncovku: ulice → ulic."),
    noun("pisen", "píseň", "Ženský", "píseň|písně|písni|píseň|písni|písni|písní", "písně|písní|písním|písně|písně|písních|písněmi"),
    noun("kost", "kost", "Ženský", "kost|kosti|kosti|kost|kosti|kosti|kostí", "kosti|kostí|kostem|kosti|kosti|kostech|kostmi"),
    noun("pan", "pán", "Mužský životný", "pán|pána|pánu / pánovi|pána|pane|pánu / pánovi|pánem", "páni / pánové|pánů|pánům|pány|páni / pánové|pánech|pány",
        "U dalších slov tohoto vzoru: občané; hochu; o hoších. Koncovky nelze libovolně zaměňovat u každého slova."),
    noun("hrad", "hrad", "Mužský neživotný", "hrad|hradu|hradu|hrad|hrade|hradě / hradu|hradem", "hrady|hradů|hradům|hrady|hrady|hradech|hrady",
        "U dalších slov tohoto vzoru: lesa; kalichu; v lesích; na zámcích."),
    noun("muz", "muž", "Mužský životný", "muž|muže|muži / mužovi|muže|muži|muži / mužovi|mužem", "muži / mužové|mužů|mužům|muže|muži / mužové|mužích|muži",
        "U dalších slov tohoto vzoru: obyvatelé; otče. Podoba mužové je méně běžná."),
    noun("stroj", "stroj", "Mužský neživotný", "stroj|stroje|stroji|stroj|stroji|stroji|strojem", "stroje|strojů|strojům|stroje|stroje|strojích|stroji"),
    noun("predseda", "předseda", "Mužský životný", "předseda|předsedy|předsedovi|předsedu|předsedo|předsedovi|předsedou", "předsedové|předsedů|předsedům|předsedy|předsedové|předsedech|předsedy",
        "U dalších slov tohoto vzoru: husité."),
    noun("soudce", "soudce", "Mužský životný", "soudce|soudce|soudci / soudcovi|soudce|soudce|soudci / soudcovi|soudcem", "soudci / soudcové|soudců|soudcům|soudce|soudci / soudcové|soudcích|soudci")
];

export const genderHeaders = [
    "J. č. mužský životný", "J. č. mužský neživotný", "J. č. ženský", "J. č. střední",
    "Mn. č. mužský životný", "Mn. č. mužský neživotný", "Mn. č. ženský", "Mn. č. střední"
];

const genderTable = (id, title, text, note = "") => ({ id, title, headers: genderHeaders, rows: rows(text), note });

export const adjectives = [
    genderTable("mlady", "mladý – tvrdá přídavná jména", `mladý|mladý|mladá|mladé|mladí|mladé|mladé|mladá
mladého|mladého|mladé|mladého|mladých|mladých|mladých|mladých
mladému|mladému|mladé|mladému|mladým|mladým|mladým|mladým
mladého|mladý|mladou|mladé|mladé|mladé|mladé|mladá
mladý|mladý|mladá|mladé|mladí|mladé|mladé|mladá
mladém|mladém|mladé|mladém|mladých|mladých|mladých|mladých
mladým|mladým|mladou|mladým|mladými|mladými|mladými|mladými`,
        "Podle tohoto vzoru se skloňují také dobrý, nový, český a stupňované tvary na -ý. V 1. pádě množného čísla mužského životného rodu může nastat změna souhlásky: český → čeští."),
    genderTable("jarni", "jarní – měkká přídavná jména", `jarní|jarní|jarní|jarní|jarní|jarní|jarní|jarní
jarního|jarního|jarní|jarního|jarních|jarních|jarních|jarních
jarnímu|jarnímu|jarní|jarnímu|jarním|jarním|jarním|jarním
jarního|jarní|jarní|jarní|jarní|jarní|jarní|jarní
jarní|jarní|jarní|jarní|jarní|jarní|jarní|jarní
jarním|jarním|jarní|jarním|jarních|jarních|jarních|jarních
jarním|jarním|jarní|jarním|jarními|jarními|jarními|jarními`,
        "Podle tohoto vzoru se skloňují také cizí, moderní, lepší a další přídavná jména na -í."),
    genderTable("otcuv", "otcův – přivlastňovací přídavná jména", `otcův|otcův|otcova|otcovo|otcovi|otcovy|otcovy|otcova
otcova|otcova|otcovy|otcova|otcových|otcových|otcových|otcových
otcovu|otcovu|otcově|otcovu|otcovým|otcovým|otcovým|otcovým
otcova|otcův|otcovu|otcovo|otcovy|otcovy|otcovy|otcova
otcův|otcův|otcova|otcovo|otcovi|otcovy|otcovy|otcova
otcově / otcovu|otcově / otcovu|otcově|otcově / otcovu|otcových|otcových|otcových|otcových
otcovým|otcovým|otcovou|otcovým|otcovými|otcovými|otcovými|otcovými`,
        "Přivlastňujeme jednomu muži: otcův, Petrův, bratrův. Pozor na rozdíl: otcovi přátelé × otcovy knihy."),
    genderTable("matcin", "matčin – přivlastňovací přídavná jména", `matčin|matčin|matčina|matčino|matčini|matčiny|matčiny|matčina
matčina|matčina|matčiny|matčina|matčiných|matčiných|matčiných|matčiných
matčinu|matčinu|matčině|matčinu|matčiným|matčiným|matčiným|matčiným
matčina|matčin|matčinu|matčino|matčiny|matčiny|matčiny|matčina
matčin|matčin|matčina|matčino|matčini|matčiny|matčiny|matčina
matčině / matčinu|matčině / matčinu|matčině|matčině / matčinu|matčiných|matčiných|matčiných|matčiných
matčiným|matčiným|matčinou|matčiným|matčinými|matčinými|matčinými|matčinými`,
        "Přivlastňujeme jedné ženě: matčin, Janin, sestřin. Nesklonná přídavná jména (např. super, khaki) tvary nemění; jmenné tvary (např. zdráv, zdráva) mají omezené užití.")
];

const table = (id, title, headers, text, note = "") => ({ id, title, headers, rows: rows(text), note });
const noVocative = "Znak — znamená, že se samostatný tvar běžně neužívá. Zájmena zpravidla nemají vlastní vokativ.";

const possessive = (id, title, stem, masculine) => genderTable(id, title, `${masculine}|${masculine}|${stem}á / ${stem}oje|${stem}é / ${stem}oje|${stem}í / ${stem}oji|${stem}é / ${stem}oje|${stem}é / ${stem}oje|${stem}á / ${stem}oje
${stem}ého|${stem}ého|${stem}é / ${stem}ojí|${stem}ého|${stem}ých|${stem}ých|${stem}ých|${stem}ých
${stem}ému|${stem}ému|${stem}é / ${stem}ojí|${stem}ému|${stem}ým|${stem}ým|${stem}ým|${stem}ým
${stem}ého|${masculine}|${stem}ou / ${stem}oji|${stem}é / ${stem}oje|${stem}é / ${stem}oje|${stem}é / ${stem}oje|${stem}é / ${stem}oje|${stem}á / ${stem}oje
—|—|—|—|—|—|—|—
${stem}ém|${stem}ém|${stem}é / ${stem}ojí|${stem}ém|${stem}ých|${stem}ých|${stem}ých|${stem}ých
${stem}ým|${stem}ým|${stem}ou / ${stem}ojí|${stem}ým|${stem}ými|${stem}ými|${stem}ými|${stem}ými`,
        "Krátké i delší tvary uvedené v tabulce jsou spisovné. V množném čísle užívejte ve 2. a 6. pádě tvých / svých, ve 3. pádě tvým / svým a v 7. pádě tvými / svými.");

// Můj has m- in short forms but moj- in long forms.
const myPronoun = genderTable("muj", "můj – přivlastňovací zájmeno", `můj|můj|má / moje|mé / moje|mí / moji|mé / moje|mé / moje|má / moje
mého|mého|mé / mojí|mého|mých|mých|mých|mých
mému|mému|mé / mojí|mému|mým|mým|mým|mým
mého|můj|mou / moji|mé / moje|mé / moje|mé / moje|mé / moje|má / moje
—|—|—|—|—|—|—|—
mém|mém|mé / mojí|mém|mých|mých|mých|mých
mým|mým|mou / mojí|mým|mými|mými|mými|mými`,
    "Krátké i delší tvary jsou spisovné. Dlouhé tvary ženského rodu: moje, mojí, moji, mojí.");

const ourPronoun = (id, title, stem, masculine) => genderTable(id, title, `${masculine}|${masculine}|${stem}e|${stem}e|${stem}i|${stem}e|${stem}e|${stem}e
${stem}eho|${stem}eho|${stem}í|${stem}eho|${stem}ich|${stem}ich|${stem}ich|${stem}ich
${stem}emu|${stem}emu|${stem}í|${stem}emu|${stem}im|${stem}im|${stem}im|${stem}im
${stem}eho|${masculine}|${stem}i|${stem}e|${stem}e|${stem}e|${stem}e|${stem}e
—|—|—|—|—|—|—|—
${stem}em|${stem}em|${stem}í|${stem}em|${stem}ich|${stem}ich|${stem}ich|${stem}ich
${stem}ím|${stem}ím|${stem}í|${stem}ím|${stem}imi|${stem}imi|${stem}imi|${stem}imi`);

export const pronouns = [
    table("osobni", "Osobní a zvratné zájmeno – já, ty, my, vy, se", ["já", "ty", "my", "vy", "se"], `já|ty|my|vy|—
mě / mne|tě / tebe|nás|vás|se / sebe
mi / mně|ti / tobě|nám|vám|si / sobě
mě / mne|tě / tebe|nás|vás|se / sebe
—|—|—|—|—
mně|tobě|nás|vás|sobě
mnou|tebou|námi|vámi|sebou`,
        `${noVocative} Krátké tvary mi, ti, si, se, tě jsou nepřízvučné a nestojí po předložce. Po předložce: ke mně, k tobě, k sobě; bez sebe, s tebou. Mě lze užít i po předložce: pro mě.`),
    table("treti-osoba", "Osobní zájmena – on, ona, ono, oni / ony / ona", ["on", "ona", "ono", "oni / ony / ona"], `on|ona|ono|oni / ony / ona
jeho / ho / jej|jí|jeho / ho / jej|jich
jemu / mu|jí|jemu / mu|jim
jeho / ho / jej|ji|je / ho / jej|je
—|—|—|—
něm|ní|něm|nich
jím|jí|jím|jimi`,
        "Po předložce se j- mění na n-: bez něho / něj, bez ní, bez nich; k němu, k ní, k nim; pro něho / něj, pro ni, pro ně; s ním, s ní, s nimi. Ho a mu jsou nepřízvučné. Ono má ve 4. pádě také knižní je."),
    myPronoun,
    possessive("tvuj", "tvůj – přivlastňovací zájmeno", "tv", "tvůj"),
    possessive("svuj", "svůj – zvratné přivlastňovací zájmeno", "sv", "svůj"),
    ourPronoun("nas", "náš – přivlastňovací zájmeno", "naš", "náš"),
    ourPronoun("vas", "váš – přivlastňovací zájmeno", "vaš", "váš"),
    genderTable("jeji", "její – přivlastňovací zájmeno", `její|její|její|její|její|její|její|její
jejího|jejího|její|jejího|jejích|jejích|jejích|jejích
jejímu|jejímu|její|jejímu|jejím|jejím|jejím|jejím
jejího|její|její|její|její|její|její|její
—|—|—|—|—|—|—|—
jejím|jejím|její|jejím|jejích|jejích|jejích|jejích
jejím|jejím|její|jejím|jejími|jejími|jejími|jejími`,
        "Její se skloňuje podle jarní. Svůj označuje vlastníka, který je podmětem: Jana čte svou knihu."),
    table("jeho-jejich", "jeho, jejich – nesklonná přivlastňovací zájmena", ["jeho", "jejich"], `jeho|jejich
jeho|jejich
jeho|jejich
jeho|jejich
—|—
jeho|jejich
jeho|jejich`,
        "Přivlastňovací jeho a jejich nemění tvar podle pádu, rodu ani čísla: s jeho bratrem, o jejich dětech. Nezaměňujte s osobním zájmenem on."),
    genderTable("ten", "ten – ukazovací zájmeno", `ten|ten|ta|to|ti|ty|ty|ta
toho|toho|té|toho|těch|těch|těch|těch
tomu|tomu|té|tomu|těm|těm|těm|těm
toho|ten|tu|to|ty|ty|ty|ta
—|—|—|—|—|—|—|—
tom|tom|té|tom|těch|těch|těch|těch
tím|tím|tou|tím|těmi|těmi|těmi|těmi`,
        "Tento se skloňuje připojením -to ke každému tvaru: tento, tato, toto, tito, tyto, tato; tohoto, těmto, těmito. Tenhle obdobně připojuje -hle: tohohle, těmihle."),
    genderTable("onen", "onen – ukazovací zájmeno", `onen|onen|ona|ono|oni|ony|ony|ona
onoho|onoho|oné|onoho|oněch|oněch|oněch|oněch
onomu|onomu|oné|onomu|oněm|oněm|oněm|oněm
onoho|onen|onu|ono|ony|ony|ony|ona
—|—|—|—|—|—|—|—
onom|onom|oné|onom|oněch|oněch|oněch|oněch
oním|oním|onou|oním|oněmi|oněmi|oněmi|oněmi`,
        "Onen znamená tamten; je méně běžné než ten. Tamten: tam + tvar zájmena ten (tamtoho, tamtěmi)."),
    genderTable("tyz", "týž / tentýž – ukazovací zájmeno", `týž / tentýž|týž / tentýž|táž / tatáž|totéž|tíž / titíž|tytéž|tytéž|táž / tatáž
téhož|téhož|téže|téhož|týchž|týchž|týchž|týchž
témuž|témuž|téže|témuž|týmž|týmž|týmž|týmž
téhož|týž / tentýž|touž / tutéž|totéž|tytéž|tytéž|tytéž|táž / tatáž
—|—|—|—|—|—|—|—
témž / tomtéž|témž / tomtéž|téže|témž / tomtéž|týchž|týchž|týchž|týchž
týmž / tímtéž|týmž / tímtéž|touž / toutéž|týmž / tímtéž|týmiž|týmiž|týmiž|týmiž`,
        "Význam: stejný člověk nebo stejná věc. Uvedeny jsou běžné varianty obou podob; např. tatáž otázka, tutéž otázku, s tímtéž člověkem."),
    genderTable("sam", "sám – vymezovací zájmeno", `sám|sám|sama|samo|sami|samy|samy|sama
samého / sama|samého|samé|samého|samých|samých|samých|samých
samému|samému|samé|samému|samým|samým|samým|samým
samého / sama|sám|samu|samo|samy|samy|samy|sama
—|—|—|—|—|—|—|—
samém|samém|samé|samém|samých|samých|samých|samých
samým|samým|samou|samým|samými|samými|samými|samými`,
        "Sám zdůrazňuje samostatnost nebo totožnost: udělal to sám. Samý (samá voda) se skloňuje podle mladý."),
    genderTable("vsechen", "všechen – vymezovací zájmeno", `všechen|všechen|všechna|všechno / vše|všichni|všechny|všechny|všechna
všeho|všeho|vší|všeho|všech|všech|všech|všech
všemu|všemu|vší|všemu|všem|všem|všem|všem
všeho|všechen|všechnu|všechno / vše|všechny|všechny|všechny|všechna
—|—|—|—|—|—|—|—
všem|všem|vší|všem|všech|všech|všech|všech
vším|vším|vší|vším|všemi|všemi|všemi|všemi`,
        "Všichni lidé, všechny knihy, všechna města. Každý a žádný se skloňují podle mladý."),
    table("kdo-co", "kdo, co – tázací a vztažná zájmena", ["kdo", "co"], `kdo|co
koho|čeho
komu|čemu
koho|co
—|—
kom|čem
kým|čím`,
        "Kdo se ptá na osobu, co na věc. Stejné tvary mají při spojování vět: Nevím, kdo přijde."),
    genderTable("ktery", "který / jaký – tázací a vztažná zájmena", `který|který|která|které|kteří|které|které|která
kterého|kterého|které|kterého|kterých|kterých|kterých|kterých
kterému|kterému|které|kterému|kterým|kterým|kterým|kterým
kterého|který|kterou|které|které|které|které|která
—|—|—|—|—|—|—|—
kterém|kterém|které|kterém|kterých|kterých|kterých|kterých
kterým|kterým|kterou|kterým|kterými|kterými|kterými|kterými`,
        "Jaký má stejné koncovky podle mladý: jaký, jaká, jaké, jací; jakého, jakým, jakými. Takový se skloňuje stejně: takoví, takové, taková."),
    genderTable("ci", "čí – tázací a vztažné zájmeno", `čí|čí|čí|čí|čí|čí|čí|čí
čího|čího|čí|čího|čích|čích|čích|čích
čímu|čímu|čí|čímu|čím|čím|čím|čím
čího|čí|čí|čí|čí|čí|čí|čí
—|—|—|—|—|—|—|—
čím|čím|čí|čím|čích|čích|čích|čích
čím|čím|čí|čím|čími|čími|čími|čími`,
        "Čí se skloňuje podle jarní. Stejně: něčí, ničí, čísi, číkoli / číkoliv."),
    genderTable("jenz", "jenž – vztažné zájmeno", `jenž|jenž|jež|jež|již|jež|jež|jež
jehož|jehož|jíž|jehož|jichž|jichž|jichž|jichž
jemuž|jemuž|jíž|jemuž|jimž|jimž|jimž|jimž
jehož / jejž|jejž|již|jež|jež|jež|jež|jež
—|—|—|—|—|—|—|—
němž|němž|níž|němž|nichž|nichž|nichž|nichž
jímž|jímž|jíž|jímž|jimiž|jimiž|jimiž|jimiž`,
        "Knižnější alternativa ke který. Po předložce mají tvary n-: bez něhož, k níž, pro něž, s nimiž. Pozor: již v 1. pádě mužského životného množného čísla, ale jež v ostatních rodech."),
    table("neurcita-zaporna", "Neurčitá a záporná zájmena – někdo, něco, nikdo, nic", ["někdo", "něco", "nikdo", "nic"], `někdo|něco|nikdo|nic
někoho|něčeho|nikoho|ničeho
někomu|něčemu|nikomu|ničemu
někoho|něco|nikoho|nic
—|—|—|—
někom|něčem|nikom|ničem
někým|něčím|nikým|ničím`,
        "Nikdo a nic se pojí se záporným slovesem: Nikdo nepřišel. Nic nevidím. Zájmeno něco má po sobě přídavné jméno ve 2. pádě: něco nového."),
    table("kdokoli-cokoli", "Odvozená zájmena – kdokoli, cokoli, kdosi, cosi", ["kdokoli / kdokoliv", "cokoli / cokoliv", "kdosi", "cosi"], `kdokoli|cokoli|kdosi|cosi
kohokoli|čehokoli|kohosi|čehosi
komukoli|čemukoli|komusi|čemusi
kohokoli|cokoli|kohosi|cosi
—|—|—|—
komkoli|čemkoli|komsi|čemsi
kýmkoli|čímkoli|kýmsi|čímsi`,
        "Lze přidat -v: kohokoliv, čímkoliv. Leckdo / ledakdo a lecco / ledaco mění část kdo / co: leckomu, ledakoho, lecčím, ledačím. Kdekdo: kdekoho, kdekomu, kdekým; kdeco: kdečeho, kdečemu, kdečím.")
];

export const pronounRules = {
    id: "dalsi-zajmena",
    title: "Další zájmena – pravidla odvozování",
    headers: ["Zájmena", "Vzor / pravidlo", "Příklady tvarů"],
    rows: [
        ["tento, tenhle, tamten", "ten + -to / -hle; tam- + ten", "tohoto, téhle, tamtěmi"],
        ["některý, kterýkoli, jakýkoli, takový", "mladý; zachovejte předponu / příponu", "někteří, kterýmkoli, jakýchkoli, takové"],
        ["každý, žádný, nijaký, všelijaký", "mladý", "každému, žádní, nijakou, všelijakými"],
        ["něčí, ničí, čísi, číkoli", "čí / jarní", "něčího, ničím, čísi, číchkoli"],
        ["týž / tentýž", "vlastní tabulka výše", "tatáž otázka, tutéž otázku, o témž problému"]
    ],
    note: "Předpony a přípony nemění základní skloňování, ale některé tvary mají změnu souhlásky (jaký → jací). Oba / obě jsou číslovky a najdete je v části 4. Přehled uvádí běžné vzory a odvozené skupiny, nikoli všechna možná složená slova."
};

export const numerals = [
    genderTable("jeden", "1 – jeden", `jeden|jeden|jedna|jedno|jedni|jedny|jedny|jedna
jednoho|jednoho|jedné|jednoho|jedněch|jedněch|jedněch|jedněch
jednomu|jednomu|jedné|jednomu|jedněm|jedněm|jedněm|jedněm
jednoho|jeden|jednu|jedno|jedny|jedny|jedny|jedna
—|—|—|—|—|—|—|—
jednom|jednom|jedné|jednom|jedněch|jedněch|jedněch|jedněch
jedním|jedním|jednou|jedním|jedněmi|jedněmi|jedněmi|jedněmi`,
        "Jeden se shoduje s podstatným jménem. Množné číslo se užívá např. u pomnožných jmen: jedny dveře, jedny nůžky."),
    table("dva-oba", "2 a oba – dva / dvě, oba / obě", ["Mužský: dva", "Ženský / střední: dvě", "Mužský: oba", "Ženský / střední: obě"], `dva|dvě|oba|obě
dvou|dvou|obou|obou
dvěma|dvěma|oběma|oběma
dva|dvě|oba|obě
—|—|—|—
dvou|dvou|obou|obou
dvěma|dvěma|oběma|oběma`,
        "Dva muži, dvě ženy, dvě města; s oběma přáteli. Ne: dvěmi, oběmi. Tvar podstatného jména se řídí pádem: dva studenti, bez dvou studentů."),
    table("tri-ctyri", "3 a 4 – tři, čtyři", ["tři", "čtyři"], `tři|čtyři
tří|čtyř
třem|čtyřem
tři|čtyři
—|—
třech|čtyřech
třemi|čtyřmi`,
        "V 1. a 4. pádě následuje množné číslo podstatného jména: tři studenti, čtyři města. Ve 2. pádě se užívají také tvary třech a čtyřech."),
    table("pet-devet", "5–9 – pět, šest, sedm, osm, devět", ["pět", "šest", "sedm", "osm", "devět"], `pět|šest|sedm|osm|devět
pěti|šesti|sedmi|osmi|devíti
pěti|šesti|sedmi|osmi|devíti
pět|šest|sedm|osm|devět
—|—|—|—|—
pěti|šesti|sedmi|osmi|devíti
pěti|šesti|sedmi|osmi|devíti`,
        "Sedm a osm mají také tvary sedma a osma. V 1. a 4. pádě následuje 2. pád množného čísla: pět studentů. V ostatních pádech: k pěti studentům, s pěti studenty."),
    table("deset-devadesat", "10–99 – deset, jedenáct, dvacet, třicet, devadesát", ["deset", "jedenáct", "dvacet", "třicet", "devadesát"], `deset|jedenáct|dvacet|třicet|devadesát
deseti|jedenácti|dvaceti|třiceti|devadesáti
deseti|jedenácti|dvaceti|třiceti|devadesáti
deset|jedenáct|dvacet|třicet|devadesát
—|—|—|—|—
deseti|jedenácti|dvaceti|třiceti|devadesáti
deseti|jedenácti|dvaceti|třiceti|devadesáti`,
        "Obdobně: dvanácti, třinácti, čtrnácti, patnácti, šestnácti, sedmnácti, osmnácti, devatenácti; čtyřiceti, padesáti, šedesáti, sedmdesáti, osmdesáti. Složené číslovky mohou skloňovat obě části: s dvaceti dvěma studenty; při obráceném pořadí: s dvaadvaceti studenty."),
    noun("sto", "100 – sto (jako město)", "Střední", "sto|sta|stu|sto|sto|stu|stem", "sta|set|stům|sta|sta|stech|sty",
        "Dvě stě, tři / čtyři sta, pět set. Při číslovkovém užití může být sto nesklonné: se sto korunami; možné je i se stem korun."),
    noun("tisic", "1 000 – tisíc (jako stroj)", "Mužský neživotný", "tisíc|tisíce|tisíci|tisíc|tisíci|tisíci|tisícem", "tisíce|tisíců|tisícům|tisíce|tisíce|tisících|tisíci",
        "Dva tisíce, pět tisíc; se dvěma tisíci korun. Tisíc se jako podstatné jméno skloňuje podle stroj, ve spojení s počítaným předmětem má také zvláštní číslovkové užití."),
    noun("milion", "1 000 000 – milion / milión (jako hrad)", "Mužský neživotný", "milion|milionu|milionu|milion|milione|milionu|milionem", "miliony|milionů|milionům|miliony|miliony|milionech|miliony",
        "Obě podoby milion a milión jsou spisovné; stejně se skloňuje bilion / bilión."),
    noun("miliarda", "1 000 000 000 – miliarda (jako žena)", "Ženský", "miliarda|miliardy|miliardě|miliardu|miliardo|miliardě|miliardou", "miliardy|miliard|miliardám|miliardy|miliardy|miliardách|miliardami",
        "Stejně se skloňuje biliarda. Po těchto názvech počtu následuje 2. pád: milion korun, miliarda lidí.")
];

export const numeralRules = {
    id: "dalsi-cislovky",
    title: "Další číslovky a typy",
    headers: ["Typ", "Skloňování", "Příklady"],
    rows: [
        ["nula", "žena", "nula, nuly, nule, nulu, nulo, nule, nulou"],
        ["řadové: první, třetí", "jarní", "prvního, třetím, prvními"],
        ["řadové: druhý, čtvrtý, pátý, stý, tisící", "mladý; tisící podle jarní", "druhého, čtvrtou, stých, tisícího"],
        ["druhové: dvojí, trojí, čtverý", "dvojí / trojí podle jarní; čtverý podle mladý", "dvojího, trojím, čtverých"],
        ["souborové: dvoje, troje, čtvery", "ve 2., 3., 6. a 7. pádě tvary druhových číslovek", "dvoje dveře, bez dvojích dveří, s trojími nůžkami"],
        ["násobné: dvakrát, třikrát, pětkrát", "nesklonné", "dvakrát denně; přídavné dvojnásobný podle mladý"],
        ["neurčité: několik, tolik, kolik", "1. / 4. pád základ; ostatní: několika / tolika / kolika", "několik lidí, k několika lidem, s tolika lidmi"],
        ["mnoho, málo", "obvykle nesklonné; mnoho má také mnoha", "málo času, s mnoha lidmi"],
        ["zlomky: polovina, třetina, čtvrtina", "žena; půl je nesklonné", "bez poloviny, ke třetině, půl hodiny"]
    ],
    note: "Základní číslovky nemají běžný samostatný vokativ; u názvů počtu skloňovaných jako podstatná jména je uveden mluvnický tvar. U složených číslovek záleží na slovosledu a použití; 21 lze vyjádřit dvacet jedna i jednadvacet."
};
