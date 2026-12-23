// Registry of all B1 grammar topics, in display order.
// status: "ready" = live lesson page, "review" = lesson page awaiting teacher review (live, shown as "Připravuje se" in admin), "wip" = work in progress (rendered by wip/index.html).
// pairs: match-game pairs for topics that have a full page.

export const topics = [
    {
        id: "present", n: 1, title: "Přítomný čas", status: "ready",
        href: "01-present-tense/index.html"
    },
    {
        id: "aspect", n: 2, title: "Vid: dokonavá a nedokonavá slovesa", status: "review",
        href: "02-aspect/index.html",
        pairs: [
            { left: "psát", right: "napsat" }, { left: "číst", right: "přečíst" },
            { left: "dělat", right: "udělat" }, { left: "vařit", right: "uvařit" },
            { left: "kupovat", right: "koupit" }
        ]
    },
    {
        id: "future", n: 3, title: "Budoucí čas", status: "review",
        href: "03-future/index.html",
        pairs: [
            { left: "pracovat", right: "budu pracovat" }, { left: "napsat", right: "napíšu" },
            { left: "jít", right: "půjdu" }, { left: "jet", right: "pojedu" },
            { left: "učit se", right: "budu se učit" }
        ]
    },
    {
        id: "nominative-plural", n: 4, title: "Nominativ plurálu", status: "review",
        href: "04-nominative-plural/index.html",
        pairs: [
            { left: "nový student", right: "noví studenti" }, { left: "starý dům", right: "staré domy" },
            { left: "dobrá kniha", right: "dobré knihy" }, { left: "malé město", right: "malá města" },
            { left: "cizí muž", right: "cizí muži" }
        ]
    },
    { id: "minuly-cas", n: 5, title: "Minulý čas", status: "wip", overview: true },
    { id: "kondicional", n: 6, title: "Kondicionál", status: "wip", overview: true },
    { id: "akuzativ-opakovani", n: 7, title: "Akuzativ (opakování)", status: "wip", overview: true },
    { id: "imperativ", n: 8, title: "Imperativ", status: "wip" },
    { id: "prima-a-nepriama-rec", n: 9, title: "Přímá a nepřímá řeč", status: "wip" },
    { id: "genitiv-opakovani", n: 10, title: "Genitiv (opakování)", status: "wip" },
    { id: "cislovky", n: 11, title: "Číslovky", status: "wip" },
    { id: "datum-a-letopocet", n: 12, title: "Datum a letopočet", status: "wip" },
    { id: "shoda-prisudku-minuly-cas", n: 13, title: "Shoda přísudku s podmětem – minulý čas", status: "wip" },
    { id: "lokal-opakovani", n: 14, title: "Lokál (opakování)", status: "wip" },
    { id: "pluralia-tantum", n: 15, title: "Pluralia tantum", status: "wip" },
    { id: "dativ-a-vokativ-opakovani", n: 16, title: "Dativ a vokativ (opakování)", status: "wip" },
    { id: "deklinace-turista", n: 17, title: "Deklinace – turista", status: "wip" },
    { id: "deklinace-soudce", n: 18, title: "Deklinace – soudce", status: "wip" },
    { id: "instrumental-a-prechylovani", n: 19, title: "Instrumentál a přechylování (opakování)", status: "wip" },
    { id: "adverbia", n: 20, title: "Adverbia", status: "wip" },
    { id: "adjektiva", n: 21, title: "Adjektiva", status: "wip" },
    { id: "deklinace-ruce-nohy-oci-usi", n: 22, title: "Deklinace ruce, nohy, oči, uši", status: "wip" },
    { id: "komparace-adjektiv", n: 23, title: "Komparace adjektiv (stupňování přídavných jmen)", status: "wip" },
    { id: "posesivni-adjektiva-singular", n: 24, title: "Posesivní adjektiva (singulár)", status: "wip" },
    { id: "zajmeno-ktery", n: 25, title: "Zájmeno který, která, které", status: "wip" },
    { id: "stupnovani-adverbii", n: 26, title: "Stupňování adverbií", status: "wip" },
    { id: "substantiva-muzeum-centrum", n: 27, title: "Substantiva typu muzeum, centrum", status: "wip" },
    { id: "posesivni-adjektiva-plural", n: 28, title: "Posesivní adjektiva (plurál)", status: "wip" },
    { id: "reflexivni-pasivum", n: 29, title: "Reflexivní pasivum", status: "wip" },
    { id: "slozene-pasivum", n: 30, title: "Složené pasivum", status: "wip" },
    { id: "spojky-a-spojovaci-vyrazy", n: 31, title: "Spojky a spojovací výrazy", status: "wip" }
];
