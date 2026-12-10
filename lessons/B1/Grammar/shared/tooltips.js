// English hover tooltips for Czech grammar text.
// Each page passes a dictionary keyed by the visible Czech text of a block (whitespace collapsed).
// Blocks without a translation are left untouched.
const BLOCKS = "main.page-content :is(h1, h2, h3, p, li, th, td, .grammar-rule)";

const normalize = text => text.replace(/\s+/g, " ").trim();

// Intro, games and section headings shared by every grammar topic page.
export const commonGrammarTranslations = {
    "Úvod": "Introduction",
    "V této lekci si krok za krokem vysvětlíme důležité pravidlo české gramatiky na úrovni B1. Nejprve si prostudujte pravidla a tabulky, potom si ověřte porozumění v příkladech a interaktivních hrách.": "In this lesson we explain an important rule of Czech grammar at B1 level step by step. First study the rules and tables, then check your understanding with examples and interactive games.",
    "Cvičení": "Exercises",
    "Test a hry": "Test & Games",
    "Po studiu gramatiky si vyberte hru dole a otestujte si znalosti.": "After studying the grammar, choose a game below to test your knowledge."
};

export function initTooltips(translations) {
    const bridge = document.getElementById("translation-bridge");
    if (!bridge) return;

    document.querySelectorAll(BLOCKS).forEach(element => {
        const english = translations[normalize(element.textContent)];
        if (!english) return;
        element.classList.add("tr-hover");
        element.dataset.en = english;
    });

    document.addEventListener("mouseover", event => {
        const target = event.target.closest(".tr-hover");
        if (!target) return;
        bridge.textContent = target.dataset.en;
        bridge.classList.add("visible");
    });

    document.addEventListener("mouseout", event => {
        const target = event.target.closest(".tr-hover");
        if (!target || target.contains(event.relatedTarget)) return;
        bridge.classList.remove("visible");
    });
}
