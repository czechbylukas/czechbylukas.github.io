(() => {
    const tense = document.body.dataset.tense;
    if (!['present', 'future'].includes(tense)) throw new Error(`Unknown tense: ${tense}`);

    // Infinitive, level, six present forms, and optionally the past-tense verb whose photograph is reused.
    const present = [
        ['být', 1, 'jsem|jsi|je|jsme|jste|jsou'],
        ['dělat', 1, 'dělám|děláš|dělá|děláme|děláte|dělají'],
        ['psát', 1, 'píšu/píši|píšeš|píše|píšeme|píšete|píšou/píší'],
        ['kupovat', 1, 'kupuju/kupuji|kupuješ|kupuje|kupujeme|kupujete|kupujou/kupují'],
        ['rozumět', 1, 'rozumím|rozumíš|rozumí|rozumíme|rozumíte|rozumějí/rozumí'],
        ['plavat', 1, 'plavu|plaveš|plave|plaveme|plavete|plavou'],
        ['pracovat', 1, 'pracuju/pracuji|pracuješ|pracuje|pracujeme|pracujete|pracujou/pracují'],
        ['dívat se', 1, 'dívám|díváš|dívá|díváme|díváte|dívají'],
        ['spát', 1, 'spím|spíš|spí|spíme|spíte|spí'],
        ['vařit', 1, 'vařím|vaříš|vaří|vaříme|vaříte|vaří'],
        ['odpočívat', 1, 'odpočívám|odpočíváš|odpočívá|odpočíváme|odpočíváte|odpočívají'],
        ['studovat', 1, 'studuju/studuji|studuješ|studuje|studujeme|studujete|studujou/studují'],
        ['učit se', 1, 'učím|učíš|učí|učíme|učíte|učí'],
        ['telefonovat', 1, 'telefonuju/telefonuji|telefonuješ|telefonuje|telefonujeme|telefonujete|telefonujou/telefonují'],
        ['zpívat', 1, 'zpívám|zpíváš|zpívá|zpíváme|zpíváte|zpívají'],
        ['mluvit', 1, 'mluvím|mluvíš|mluví|mluvíme|mluvíte|mluví'],
        ['cestovat', 2, 'cestuju/cestuji|cestuješ|cestuje|cestujeme|cestujete|cestujou/cestují'],
        ['řídit', 2, 'řídím|řídíš|řídí|řídíme|řídíte|řídí'],
        ['čekat', 2, 'čekám|čekáš|čeká|čekáme|čekáte|čekají'],
        ['slavit', 2, 'slavím|slavíš|slaví|slavíme|slavíte|slaví'],
        ['hrát', 2, 'hraju/hraji|hraješ|hraje|hrajeme|hrajete|hrajou/hrají'],
        ['pít', 2, 'piju/piji|piješ|pije|pijeme|pijete|pijou/pijí'],
        ['jíst', 2, 'jím|jíš|jí|jíme|jíte|jedí/jí'],
        ['mít', 2, 'mám|máš|má|máme|máte|mají'],
        ['jít', 2, 'jdu|jdeš|jde|jdeme|jdete|jdou'],
        ['číst', 2, 'čtu|čteš|čte|čteme|čtete|čtou'],
        ['chtít', 2, 'chci|chceš|chce|chceme|chcete|chtějí'],
        ['plánovat', 3, 'plánuju/plánuji|plánuješ|plánuje|plánujeme|plánujete|plánujou/plánují'],
        ['vysvětlovat', 3, 'vysvětluju/vysvětluji|vysvětluješ|vysvětluje|vysvětlujeme|vysvětlujete|vysvětlujou/vysvětlují', 'vysvětlit'],
        ['doporučovat', 3, 'doporučuju/doporučuji|doporučuješ|doporučuje|doporučujeme|doporučujete|doporučujou/doporučují', 'doporučit'],
        ['rozhodovat se', 3, 'rozhoduju/rozhoduji|rozhoduješ|rozhoduje|rozhodujeme|rozhodujete|rozhodujou/rozhodují', 'rozhodnout se'],
        ['vyjednávat', 4, 'vyjednávám|vyjednáváš|vyjednává|vyjednáváme|vyjednáváte|vyjednávají'],
        ['přesvědčovat', 4, 'přesvědčuju/přesvědčuji|přesvědčuješ|přesvědčuje|přesvědčujeme|přesvědčujete|přesvědčujou/přesvědčují', 'přesvědčit'],
        ['přizpůsobovat se', 4, 'přizpůsobuju/přizpůsobuji|přizpůsobuješ|přizpůsobuje|přizpůsobujeme|přizpůsobujete|přizpůsobujou/přizpůsobují', 'přizpůsobit se'],
        ['vyhodnocovat', 4, 'vyhodnocuju/vyhodnocuji|vyhodnocuješ|vyhodnocuje|vyhodnocujeme|vyhodnocujete|vyhodnocujou/vyhodnocují', 'vyhodnotit'],
        ['zprostředkovávat', 5, 'zprostředkovávám|zprostředkováváš|zprostředkovává|zprostředkováváme|zprostředkováváte|zprostředkovávají', 'zprostředkovat'],
        ['zdůvodňovat', 5, 'zdůvodňuju/zdůvodňuji|zdůvodňuješ|zdůvodňuje|zdůvodňujeme|zdůvodňujete|zdůvodňujou/zdůvodňují', 'zdůvodnit'],
        ['zohledňovat', 5, 'zohledňuju/zohledňuji|zohledňuješ|zohledňuje|zohledňujeme|zohledňujete|zohledňujou/zohledňují', 'zohlednit'],
        ['specifikovat', 5, 'specifikuju/specifikuji|specifikuješ|specifikuje|specifikujeme|specifikujete|specifikujou/specifikují'],
        ['zpochybňovat', 6, 'zpochybňuju/zpochybňuji|zpochybňuješ|zpochybňuje|zpochybňujeme|zpochybňujete|zpochybňujou/zpochybňují', 'zpochybnit'],
        ['reflektovat', 6, 'reflektuju/reflektuji|reflektuješ|reflektuje|reflektujeme|reflektujete|reflektujou/reflektují'],
        ['interpretovat', 6, 'interpretuju/interpretuji|interpretuješ|interpretuje|interpretujeme|interpretujete|interpretujou/interpretují'],
        ['formulovat', 6, 'formuluju/formuluji|formuluješ|formuluje|formulujeme|formulujete|formulujou/formulují']
    ];
    const perfective = [
        ['navštívit', 2, 'navštívím|navštívíš|navštíví|navštívíme|navštívíte|navštíví'],
        ['vysvětlit', 3, 'vysvětlím|vysvětlíš|vysvětlí|vysvětlíme|vysvětlíte|vysvětlí'],
        ['doporučit', 3, 'doporučím|doporučíš|doporučí|doporučíme|doporučíte|doporučí'],
        ['rozhodnout se', 3, 'rozhodnu|rozhodneš|rozhodne|rozhodneme|rozhodnete|rozhodnou'],
        ['přesvědčit', 4, 'přesvědčím|přesvědčíš|přesvědčí|přesvědčíme|přesvědčíte|přesvědčí'],
        ['přizpůsobit se', 4, 'přizpůsobím|přizpůsobíš|přizpůsobí|přizpůsobíme|přizpůsobíte|přizpůsobí'],
        ['vyhodnotit', 4, 'vyhodnotím|vyhodnotíš|vyhodnotí|vyhodnotíme|vyhodnotíte|vyhodnotí'],
        ['zprostředkovat', 5, 'zprostředkuju/zprostředkuji|zprostředkuješ|zprostředkuje|zprostředkujeme|zprostředkujete|zprostředkujou/zprostředkují'],
        ['zdůvodnit', 5, 'zdůvodním|zdůvodníš|zdůvodní|zdůvodníme|zdůvodníte|zdůvodní'],
        ['zohlednit', 5, 'zohledním|zohledníš|zohlední|zohledníme|zohledníte|zohlední'],
        ['zpochybnit', 6, 'zpochybním|zpochybníš|zpochybní|zpochybníme|zpochybníte|zpochybní']
    ];
    const auxiliary = ['budu', 'budeš', 'bude', 'budeme', 'budete', 'budou'];
    const sources = new Map(window.CZECH_GRAMMAR_DB.verbs.map(verb => [verb.infinitive.toLocaleLowerCase('cs'), verb]));
    sources.set('být', { translation: 'to be', image: window.exerciseImageUrl('photo-1500648767791-00dcc994a43e') });
    const slug = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-');

    function makeVerb([infinitive, level, forms, sourceName], aspect) {
        const source = sources.get(sourceName || infinitive);
        if (!source) throw new Error(`Missing photograph and translation for ${infinitive}.`);
        const reflexive = infinitive.endsWith(' se') ? 'se' : '';
        const base = reflexive ? infinitive.slice(0, -3) : infinitive;
        const conjugation = forms.split('|').map(form => form.split('/'));
        let answers = conjugation;
        if (tense === 'future' && aspect === 'imperfective') {
            if (infinitive === 'jít') {
                answers = ['půjdu', 'půjdeš', 'půjde', 'půjdeme', 'půjdete', 'půjdou'].map(form => [form]);
            } else if (infinitive === 'být') {
                answers = auxiliary.map(form => [form]);
            } else {
                answers = auxiliary.map(form => [`${form} ${base}`]);
            }
            if (infinitive === 'plavat') {
                ['poplavu', 'poplaveš', 'poplave', 'poplaveme', 'poplavete', 'poplavou']
                    .forEach((form, index) => answers[index].push(form));
            }
        }
        return {
            id: slug(infinitive), infinitive, english: source.translation, level, image: source.image,
            aspect, reflexive, forms: answers
        };
    }

    const verbs = present.map(row => makeVerb(row, 'imperfective'));
    if (tense === 'future') verbs.push(...perfective.map(row => makeVerb(row, 'perfective')));
    window.VERB_DATABASE = { verbs };
})();
