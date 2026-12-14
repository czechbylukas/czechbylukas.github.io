import { cases, nouns, adjectives, pronouns, pronounRules, numerals, numeralRules } from "./forms.js";

function textElement(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
}

function hover(element, english) {
    element.classList.add("tr-hover");
    element.dataset.en = english;
    return element;
}

function makeTable(headers, rows, labelId) {
    const wrapper = document.createElement("div");
    wrapper.className = "table-wrapper";
    const table = document.createElement("table");
    table.setAttribute("aria-labelledby", labelId);
    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    headers.forEach(header => {
        const cell = textElement("th", header);
        cell.scope = "col";
        headerRow.append(cell);
    });
    head.append(headerRow);
    const body = document.createElement("tbody");
    rows.forEach(row => {
        const tr = document.createElement("tr");
        row.forEach((text, index) => {
            const cell = textElement(index === 0 ? "th" : "td", text);
            if (index === 0) cell.scope = "row";
            tr.append(cell);
        });
        body.append(tr);
    });
    table.append(head, body);
    wrapper.append(table);
    return wrapper;
}

function renderParadigm(container, prefix, paradigm, useCases = true) {
    const item = document.createElement("section");
    item.className = "overview-table";
    item.dataset.reviewKey = `${prefix}:${paradigm.id}`;
    const heading = textElement("h3", paradigm.title);
    heading.id = `${prefix}-${paradigm.id}`;
    item.append(heading);
    if (paradigm.gender) item.append(textElement("p", `Rod: ${paradigm.gender}`));
    const headers = useCases ? ["Pád", ...paradigm.headers] : paradigm.headers;
    const rows = useCases ? paradigm.rows.map((row, index) => [cases[index], ...row]) : paradigm.rows;
    item.append(makeTable(headers, rows, heading.id));
    if (paradigm.note) item.append(textElement("p", paradigm.note));
    container.append(item);
}

export function renderMasterOverview() {
    nouns.forEach(paradigm => renderParadigm(document.getElementById("noun-tables"), "noun", paradigm));
    adjectives.forEach(paradigm => renderParadigm(document.getElementById("adjective-tables"), "adjective", paradigm));
    pronouns.forEach(paradigm => renderParadigm(document.getElementById("pronoun-tables"), "pronoun", paradigm));
    renderParadigm(document.getElementById("pronoun-tables"), "pronoun", pronounRules, false);
    numerals.forEach(paradigm => renderParadigm(document.getElementById("numeral-tables"), "numeral", paradigm));
    renderParadigm(document.getElementById("numeral-tables"), "numeral", numeralRules, false);
}

const nounEnglish = {
    mesto: ["town", "towns"], more: ["sea", "seas"], kure: ["chicken", "chickens"],
    staveni: ["building", "buildings"], zena: ["woman", "women"], ruze: ["rose", "roses"],
    pisen: ["song", "songs"], kost: ["bone", "bones"], pan: ["gentleman", "gentlemen"],
    hrad: ["castle", "castles"], muz: ["man", "men"], stroj: ["machine", "machines"],
    predseda: ["chairperson", "chairpersons"], soudce: ["judge", "judges"]
};
const genderEnglish = {
    "Střední": "Neuter", "Ženský": "Feminine", "Mužský životný": "Masculine animate",
    "Mužský neživotný": "Masculine inanimate"
};

export function renderNominativePluralOverview(container) {
    const heading = hover(textElement("h3", "Přehled nominativu plurálu"), "Nominative plural overview");
    heading.id = "plural-overview";
    const wrapper = makeTable(["Rod", "mladý", "jarní", "Podstatná jména"], [], heading.id);
    const table = wrapper.querySelector("table");
    table.className = "nominative-summary";
    table.tBodies[0].remove();
    const headerTranslations = ["Gender", "young – nominative plural", "spring (adjective) – nominative plural", "Nouns – nominative plural"];
    table.querySelectorAll("thead th").forEach((cell, index) => hover(cell, headerTranslations[index]));
    const genders = ["Mužský životný", "Mužský neživotný", "Ženský", "Střední"];
    genders.forEach((gender, genderIndex) => {
        const group = nouns.filter(paradigm => paradigm.gender === gender);
        const body = document.createElement("tbody");
        group.forEach((paradigm, index) => {
            const row = document.createElement("tr");
            if (index === 0) {
                const genderCell = hover(textElement("th", gender), genderEnglish[gender]);
                genderCell.scope = "rowgroup";
                genderCell.rowSpan = group.length;
                row.append(genderCell);
                adjectives.slice(0, 2).forEach((adjective, adjectiveIndex) => {
                    const english = adjectiveIndex === 0 ? "young" : "spring";
                    const cell = hover(textElement("td", adjective.rows[0][genderIndex + 4]), `${english} (${genderEnglish[gender].toLowerCase()}, nominative plural)`);
                    cell.rowSpan = group.length;
                    cell.classList.add("plural-form");
                    row.append(cell);
                });
            }
            row.append(hover(textElement("td", paradigm.rows[0][1]), `${nounEnglish[paradigm.id][1]} (nominative plural)`));
            body.append(row);
        });
        table.append(body);
    });
    container.append(heading, wrapper);
}
