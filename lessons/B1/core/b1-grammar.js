window.B1Grammar = (() => {
  const baseUrl = document.currentScript.src;
  const topics = {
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
      summary: "V minulém čase se příčestí shoduje s podmětem v rodě a čísle: psal, psala, psalo; psali, psaly. V 1. a 2. osobě přidáme pomocné sloveso být (já jsem psal, ty jsi psala, my jsme psali); ve 3. osobě se běžně nepoužívá (on psal, oni psali). Zápor tvoříme předponou ne-: nepsal, nepsala.",
      url: null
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
    questions: {
      title: "Stručně ke gramatice: tvoření otázek",
      summary: "Z odpovědi poznáme, na co se ptát: „V centru.“ → „Kde nakupuješ?“; „Za dvě stě korun.“ → „Kolik to stálo?“ Tázací slovo stojí obvykle na začátku (kdo, co, kde, kam, kdy, jak, proč, kolik, který). Otázka zjišťovací se ptá na ano/ne: „Máte účtenku?“ V minulém čase hlídej tvar a obvyklé druhé místo pomocného slovesa a krátkých slov: „Kde sis koupil boty?“",
      url: null
    },
    accusative: {
      title: "Stručně ke gramatice: 4. pád (akuzativ)",
      summary: "Čtvrtým pádem vyjadřujeme přímý předmět: koho, co? U mužských životných podstatných jmen se často mění zakončení (krocan → krocana), u ženských jmen na -a obvykle -a → -u (polévka → polévku) a u středních jmen zůstává tvar stejný (maso → maso). Ve 4. pádě se mění také přídavná jména a zájmena: dobrou polévku, vidím ji, znám tě. Číslovky se řídí rodem a číslem podstatného jména (jednu porci, dva knedlíky, dvě jablka). Po číslovkách pět a více a po výrazech množství bývá počítané jméno v 2. pádě: pět knedlíků, kilo rajčat.",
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
    return `<h2 class="text-lg font-bold text-sky-200">${escape(grammar.title)}</h2><p class="mt-2 text-sm leading-6 text-slate-300">${escape(grammar.summary)}</p>${link}`;
  };
  const mount = (id, topic) => {
    const element = document.getElementById(id);
    if (!element) throw new Error(`Chybí blok gramatiky: ${id}`);
    element.innerHTML = markup(topic);
  };
  return { content, markup, mount };
})();
