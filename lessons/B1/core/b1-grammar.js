window.B1Grammar = (() => {
  const baseUrl = document.currentScript.src;
  const topics = {
    future: {
      title: "Stručně ke gramatice: budoucí čas",
      summary: "Budoucnost nedokonavých sloves často tvoříme budoucím časem slovesa být a infinitivem: budu pracovat, bude pršet. Dokonavá slovesa vyjadřují budoucnost jednoduchým tvarem: napíšu, připravíme. Některá slovesa pohybu tvoří budoucnost předponou po- nebo pů-: pojedu, půjdu, poběžím. Volba vidu závisí na významu: budu číst zdůrazňuje průběh, přečtu dokončení.",
      url: null
    },
    cases: {
      title: "Stručně ke gramatice: opakování pádů",
      summary: "Pád podstatného jména závisí na jeho úloze ve větě, předložce nebo slovesné vazbě. 1. pád: kdo, co (žádost je připravená). 2. pád: koho, čeho (bez platného dokladu). 3. pád: komu, čemu (pomáhám sousedovi). 4. pád: koho, co (podám žádost). 5. pád: oslovení (pane úředníku). 6. pád: o kom, o čem (mluvím o žádosti; na úřadě). 7. pád: kým, čím (s platným dokladem). V celém spojení měníme podle potřeby také přídavná jména a zájmena.",
      url: null
    },
    locative: {
      title: "Stručně ke gramatice: 6. pád (lokál)",
      summary: "Šestý pád se používá vždy s předložkou. Po v/ve a na často odpovídá na otázku kde? (v bytě, ve velkém domě, na zahradě). Po o vyjadřuje například téma hovoru nebo přemýšlení: mluvíme o bydlení, přemýšlím o novém bytě. Po při může vyjadřovat okolnost: při práci. Ve spojení se mění i přídavná jména a zájmena; koncovky závisí na rodě, čísle a vzoru. Pozor: kam? často vyjadřujeme jiným pádem (do bytu, na zahradu).",
      url: null
    },
    dative: {
      title: "Stručně ke gramatice: 3. pád (dativ)",
      summary: "Třetí pád odpovídá na otázky komu, čemu? Používáme ho například po slovesech věnovat se, pomáhat, rozumět a po předložkách k/ke a díky: věnuji se hudbě, pomáhám kamarádovi, jdu ke kamarádce, díky sportu odpočívám. Ve 3. pádě se mění i přídavná jména a zájmena: svému koníčku, nové kamarádce, jim. Koncovky závisejí na rodě, čísle a vzoru.",
      url: null
    },
    present: {
      title: "Stručně ke gramatice: přítomný čas",
      summary: "Přítomný čas vyjadřuje, co se děje teď nebo opakovaně. Tvar slovesa se mění podle osoby a čísla: já pracuji, ty pracuješ, on pracuje, my pracujeme, vy pracujete, oni pracují. U zvratných sloves používáme také se nebo si: vstávám, ale probouzím se; čistím si zuby. U sloves pohybu rozlišujeme například právě probíhající cestu (teď jdu do práce) a opakovaný děj (každý den chodím do práce).",
      url: null
    },
    past: {
      title: "Stručně ke gramatice: minulý čas",
      summarySelector: "#past-tense-summary-text",
      url: "../Grammar/wip/index.html?id=minuly-cas"
    },
    genitive: {
      title: "Stručně ke gramatice: 2. pád (genitiv)",
      summary: "Genitiv odpovídá na otázku koho, čeho? Používáme ho například po předložkách do, z/ze, bez, během a ve spojeních vyjadřujících množství. V sousloví se do genitivu mění podstatné jméno i jeho přídavné jméno: do nového města, bez platného pasu. Koncovky závisejí na rodě, čísle a typu skloňování.",
      url: null
    },
    instrumental: {
      title: "Stručně ke gramatice: 7. pád (instrumentál)",
      summary: "Sedmý pád odpovídá na otázky kým, čím? Používáme ho například při vyjádření nástroje (píšu perem), doprovodu po předložce s/se (pracuji s kolegou) a po některých slovesech (zabývám se projektem). Po slovese být se používá také pro povolání: je lékařem, je učitelkou. Ve větě „pracuje jako lékař“ je však po jako 1. pád. Koncovky se mění podle rodu, čísla a vzoru.",
      url: null
    },
    aspect: {
      title: "Stručně ke gramatice: dokonavý a nedokonavý vid",
      summary: "Nedokonavý vid zdůrazňuje průběh, opakování nebo délku děje (studovat, opakovat, číst). Dokonavý vid ukazuje děj jako dokončený celek nebo dosažený výsledek (vystudovat, zopakovat, přečíst). V přítomném tvaru dokonavé sloveso často vyjadřuje budoucnost: „Přečtu kapitolu.“ Předpona často tvoří dokonavé sloveso, ale může také změnit význam, proto se učíme celé dvojice a jejich použití v kontextu.",
      url: "../Grammar/02-aspect/index.html"
    },
    questions: {
      title: "Stručně ke gramatice: tvoření otázek",
      summary: "Z odpovědi poznáme, na co se ptát: „V centru.“ → „Kde nakupuješ?“; „Za dvě stě korun.“ → „Kolik to stálo?“ Tázací slovo stojí obvykle na začátku (kdo, co, kde, kam, kdy, jak, proč, kolik, který). Otázka zjišťovací se ptá na ano/ne: „Máte účtenku?“ V minulém čase hlídej tvar a obvyklé druhé místo pomocného slovesa a krátkých slov: „Kde sis koupil boty?“",
      url: null
    },
    accusative: {
      title: "Stručně ke gramatice: 4. pád (akuzativ)",
      summary: "Čtvrtým pádem vyjadřujeme přímý předmět: koho, co? U mužských životných podstatných jmen se často mění zakončení (krocan → krocana), u ženských jmen na -a obvykle -a → -u (polévka → polévku) a u středních jmen zůstává tvar stejný (maso → maso). Ve 4. pádě se mění také přídavná jména a zájmena: dobrou polévku, vidím ji, znám tě. Číslovky se řídí rodem a číslem podstatného jména (jednu porci, dva knedlíky, dvě jablka). Po číslovkách pět a více a po výrazech množství bývá počítané jméno v 2. pádě: pět knedlíků, kilo rajčat.",
      url: "../Grammar/wip/index.html?id=akuzativ-opakovani"
    },
    pronounsNumerals: {
      title: "Stručně ke gramatice: skloňování zájmen a číslovek",
      summary: "Zájmena a číslovky měníme podle jejich role ve větě a podle podstatného jména: vidím ji, mluvím s nimi, jdu k našim sousedům, dvěma kamarádkám. Tvary zájmen se často liší podle pádu (já – mě/mně – mnou; ten – toho – tomu). Číslovky jeden, dva a tři se skloňují; po pěti a více bývá počítané jméno obvykle ve 2. pádě (pět občanů). Vždy sleduj předložku, otázku a shodu v celém spojení.",
      url: null
    },
    adjectivesAdverbs: {
      title: "Stručně ke gramatice: přídavná jména a příslovce",
      summary: "Přídavné jméno popisuje podstatné jméno a shoduje se s ním v rodě, čísle a pádě: zdravý člověk, zdravá strava, zdravé tělo. Příslovce popisuje děj nebo stav: rychle běhat, dobře spát, pravidelně odpočívat. Mnohá přídavná jména mají příslovcovou podobu: přátelský → přátelsky, rychlý → rychle, dlouhý → dlouho. Příslovce se většinou nesklonuje.",
      url: null
    }
  };
  const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const content = topic => {
    if (!Object.prototype.hasOwnProperty.call(topics, topic)) throw new Error(`Neznámé téma gramatiky: ${topic}`);
    return topics[topic];
  };
  const markup = topic => {
    const grammar = content(topic);
    const linkClass = "mt-3 inline-block rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-300";
    const link = grammar.url
      ? `<a class="${linkClass}" href="${escape(new URL(grammar.url, baseUrl).href)}">Podrobné vysvětlení</a>`
      : `<button type="button" disabled aria-disabled="true" class="${linkClass} cursor-not-allowed text-slate-400">Podrobné vysvětlení – připravujeme</button>`;
    const summary = grammar.summarySelector
      ? `<p class="mt-2 text-sm leading-6 text-slate-300" data-grammar-summary-url="${escape(new URL(grammar.url, baseUrl).href)}" data-grammar-summary-selector="${escape(grammar.summarySelector)}" aria-live="polite">Načítání shrnutí…</p>`
      : `<p class="mt-2 text-sm leading-6 text-slate-300">${escape(grammar.summary)}</p>`;
    return `<h2 class="text-lg font-bold text-sky-200">${escape(grammar.title)}</h2>${summary}${link}`;
  };
  const loadSummaries = root => {
    root.querySelectorAll("[data-grammar-summary-url]").forEach(async element => {
      try {
        const response = await fetch(element.dataset.grammarSummaryUrl);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const page = new DOMParser().parseFromString(await response.text(), "text/html");
        const summary = page.querySelector(element.dataset.grammarSummarySelector);
        if (!summary || !summary.textContent.trim()) throw new Error("Shrnutí na stránce gramatiky chybí.");
        element.textContent = summary.textContent.trim();
      } catch (error) {
        element.textContent = "Shrnutí se nepodařilo načíst. Otevři stránku gramatiky pomocí odkazu níže.";
        console.error("Shrnutí gramatiky se nepodařilo načíst.", error);
      }
    });
  };
  const mount = (id, topic) => {
    const element = document.getElementById(id);
    if (!element) throw new Error(`Chybí blok gramatiky: ${id}`);
    element.innerHTML = markup(topic);
    loadSummaries(element);
  };
  return { content, markup, mount, loadSummaries };
})();
