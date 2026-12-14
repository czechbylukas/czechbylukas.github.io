// Only the explicitly listed lemmas use these paradigms; unknown nouns are never guessed.
(() => {
    const data = window.CZECH_NOUN_DATA;
    const nouns = {};
    const rows = text => text.trim().split('\n').map(line => line.trim().split('|'));
    const variants = (value, transform) => value.split(' / ').map(transform).join(' / ');

    function add(lemma, gender, singular, plural, note) {
        if (nouns[lemma]) throw new Error(`Duplicate noun paradigm: ${lemma}`);
        for (const forms of [singular, plural]) {
            if (forms !== null && (forms.length !== 7 || forms.some(form => typeof form !== 'string' || !form.trim()))) {
                throw new Error(`Incomplete noun paradigm: ${lemma}`);
            }
        }
        if (!singular && !plural) throw new Error(`Missing noun numbers: ${lemma}`);
        nouns[lemma] = { gender, singular, plural };
        if (note) nouns[lemma].note = note;
    }

    for (const [lemma, dative, genitivePlural] of rows(`
        polovina|polovině|polovin
        třetina|třetině|třetin
        čtvrtina|čtvrtině|čtvrtin
        voda|vodě|vod
        káva|kávě|káv
        polévka|polévce|polévek
        příloha|příloze|příloh
        objednávka|objednávce|objednávek
        hodnota|hodnotě|hodnot
        surovina|surovině|surovin
        odchylka|odchylce|odchylek
        lampa|lampě|lamp
        pračka|pračce|praček
        myčka|myčce|myček
        zásuvka|zásuvce|zásuvek
        údržba|údržbě|údržeb
        smlouva|smlouvě|smluv
        doba|době|dob
        odměna|odměně|odměn
        doložka|doložce|doložek
        struktura|struktuře|struktur
        hudba|hudbě|hudeb
        kniha|knize|knih
        procházka|procházce|procházek
        hra|hře|her
        zahrada|zahradě|zahrad
        výstava|výstavě|výstav
        turistika|turistice|turistik
        sbírka|sbírce|sbírek
        aktivita|aktivitě|aktivit
        tvorba|tvorbě|tvoreb
        mapa|mapě|map
        letenka|letence|letenek
        podmínka|podmínce|podmínek
        taxa|taxe|tax
        hlava|hlavě|hlav
        lékárna|lékárně|lékáren
        horečka|horečce|horeček
        léčba|léčbě|léčeb
        prohlídka|prohlídce|prohlídek
        diagnóza|diagnóze|diagnóz
        prognóza|prognóze|prognóz
        cena|ceně|cen
        karta|kartě|karet
        taška|tašce|tašek
        bota|botě|bot
        sleva|slevě|slev
        účtenka|účtence|účtenek
        pokladna|pokladně|pokladen
        kabinka|kabince|kabinek
        prodavačka|prodavačce|prodavaček
        záruka|záruce|záruk
        metoda|metodě|metod
        vada|vadě|vad
        reklama|reklamě|reklam
        adresa|adrese|adres
        lhůta|lhůtě|lhůt
        správa|správě|správ
        škola|škole|škol
        tužka|tužce|tužek
        hodina|hodině|hodin
        zkouška|zkoušce|zkoušek
        třída|třídě|tříd
        univerzita|univerzitě|univerzit
        knihovna|knihovně|knihoven
        přihláška|přihlášce|přihlášek
        výuka|výuce|výuk
        zima|zimě|zim
        bouřka|bouřce|bouřek
        teplota|teplotě|teplot
        mlha|mlze|mlh
        přeháňka|přeháňce|přeháněk
        srážka|srážce|srážek
        vlna|vlně|vln
        výstraha|výstraze|výstrah
        zpráva|zprávě|zpráv
        volba|volbě|voleb
        vláda|vládě|vlád
        strana|straně|stran
        debata|debatě|debat
        legislativa|legislativě|legislativ
        politika|politice|politik
        důvěra|důvěře|důvěr
        rodina|rodině|rodin
        matka|matce|matek
        sestra|sestře|sester
        manželka|manželce|manželek
        babička|babičce|babiček
        kamarádka|kamarádce|kamarádek
        svatba|svatbě|svateb
        výchova|výchově|výchov
        podpora|podpoře|podpor
        solidarita|solidaritě|solidarit
        sprcha|sprše|sprch
        přestávka|přestávce|přestávek
        hygiena|hygieně|hygien
        rovnováha|rovnováze|rovnováh
        minuta|minutě|minut
        prodleva|prodlevě|prodlev
        zastávka|zastávce|zastávek
        jízdenka|jízdence|jízdenek
        křižovatka|křižovatce|křižovatek
        objížďka|objížďce|objížděk
        zácpa|zácpě|zácp
        výluka|výluce|výluk
        infrastruktura|infrastruktuře|infrastruktur
        doprava|dopravě|doprav
        mobilita|mobilitě|mobilit
        koupelna|koupelně|koupelen
        řeka|řece|řek
        hora|hoře|hor
        květina|květině|květin
        příroda|přírodě|přírod
        ochrana|ochraně|ochran
        změna|změně|změn
        stopa|stopě|stop
    `)) {
        // Feminine žena-type: dative and genitive plural are lexical principal parts.
        const stem = lemma.slice(0, -1);
        add(lemma, 'F',
            [lemma, `${stem}y`, dative, `${stem}u`, `${stem}o`, dative, `${stem}ou`],
            [`${stem}y`, genitivePlural, `${stem}ám`, `${stem}y`, `${stem}y`, `${stem}ách`, `${stem}ami`]);
    }

    for (const [lemma, genitivePlural] of rows(`
        židle|židlí
        snídaně|snídaní
        večeře|večeří
        rezervace|rezervací
        alergie|alergií
        ingredience|ingrediencí
        lednice|lednic
        lžíce|lžic
        police|polic
        rekreace|rekreací
        recepce|recepcí
        nemocnice|nemocnic
        dokumentace|dokumentací
        rehabilitace|rehabilitací
        kontraindikace|kontraindikací
        reklamace|reklamací
        kopie|kopií
        kvalifikace|kvalifikací
        akreditace|akreditací
        metodologie|metodologií
        inverze|inverzí
        participace|participací
        chronologie|chronologií
        rekonstrukce|rekonstrukcí
        kauce|kaucí
        energie|energií
        recyklace|recyklací
        emise|emisí
        intolerance|intolerancí
        deprivace|deprivací
    `)) {
        const stem = lemma.slice(0, -1);
        add(lemma, 'F',
            [lemma, lemma, `${stem}i`, `${stem}i`, lemma, `${stem}i`, `${stem}í`],
            [lemma, genitivePlural, `${stem}ím`, lemma, lemma, `${stem}ích`, `${stem}emi`]);
    }

    for (const lemma of `
        pravděpodobnost trvanlivost vlastnost účinnost životnost domácnost
        zkušenost zodpovědnost tvořivost činnost bolest velikost dostupnost
        odpovědnost žádost platnost vlhkost oblačnost společnost veřejnost
        rovnost soudržnost angažovanost nerovnost povinnost pravidelnost
        náročnost posloupnost souvislost přednost obslužnost bezpečnost
        rozmanitost udržitelnost transparentnost
    `.trim().split(/\s+/)) {
        add(lemma, 'F',
            [lemma, `${lemma}i`, `${lemma}i`, lemma, `${lemma}i`, `${lemma}i`, `${lemma}í`],
            [`${lemma}i`, `${lemma}í`, `${lemma}em`, `${lemma}i`, `${lemma}i`, `${lemma}ech`, `${lemma}mi`]);
    }

    for (const [lemma, genitive, locative, vocative, locativePlural] of rows(`
        dvojnásobek|dvojnásobku|dvojnásobku|dvojnásobku|dvojnásobcích
        průměr|průměru|průměru|průměre|průměrech
        zlomek|zlomku|zlomku|zlomku|zlomcích
        poměr|poměru|poměru|poměre|poměrech
        podíl|podílu|podílu|podíle|podílech
        násobek|násobku|násobku|násobku|násobcích
        medián|mediánu|mediánu|mediáne|mediánech
        rozptyl|rozptylu|rozptylu|rozptyle|rozptylech
        chléb|chleba|chlebu|chlebe|chlebech
        sýr|sýra|sýru|sýre|sýrech
        lístek|lístku|lístku|lístku|lístcích
        účet|účtu|účtu|účte|účtech
        předkrm|předkrmu|předkrmu|předkrme|předkrmech
        zážitek|zážitku|zážitku|zážitku|zážitcích
        stůl|stolu|stole / stolu|stole|stolech
        hrnek|hrnku|hrnku|hrnku|hrncích
        ručník|ručníku|ručníku|ručníku|ručnících
        úklid|úklidu|úklidu|úklide|úklidech
        prostředek|prostředku|prostředku|prostředku|prostředcích
        kohoutek|kohoutku|kohoutku|kohoutku|kohoutcích
        náklad|nákladu|nákladu|náklade|nákladech
        pohovor|pohovoru|pohovoru|pohovore|pohovorech
        plat|platu|platu|plate|platech
        životopis|životopisu|životopisu|životopise|životopisech
        úvazek|úvazku|úvazku|úvazku|úvazcích
        vztah|vztahu|vztahu|vztahu|vztazích
        film|filmu|filmu|filme|filmech
        sport|sportu|sportu|sporte|sportech
        výlet|výletu|výletu|výlete|výletech
        soubor|souboru|souboru|soubore|souborech
        hotel|hotelu|hotelu|hotele|hotelech / hotelích
        pas|pasu|pasu|pase|pasech
        kufr|kufru|kufru|kufre|kufrech
        příjezd|příjezdu|příjezdu|příjezde|příjezdech
        odjezd|odjezdu|odjezdu|odjezde|odjezdech
        přestup|přestupu|přestupu|přestupe|přestupech
        doklad|dokladu|dokladu|doklade|dokladech
        ruch|ruchu|ruchu|ruchu|ruších
        řád|řádu|řádu|řáde|řádech
        přístup|přístupu|přístupu|přístupe|přístupech
        lék|léku|léku|léku|lécích
        recept|receptu|receptu|recepte|receptech
        příznak|příznaku|příznaku|příznaku|příznacích
        účinek|účinku|účinku|účinku|účincích
        stav|stavu|stavu|stave|stavech
        souhlas|souhlasu|souhlasu|souhlase|souhlasech
        obchod|obchodu|obchodě / obchodu|obchode|obchodech
        spor|sporu|sporu|spore|sporech
        úřad|úřadu|úřadě / úřadu|úřade|úřadech
        podpis|podpisu|podpisu|podpise|podpisech
        termín|termínu|termínu|termíne|termínech
        pobyt|pobytu|pobytu|pobyte|pobytech
        poplatek|poplatku|poplatku|poplatku|poplatcích
        sešit|sešitu|sešitě / sešitu|sešite|sešitech
        úkol|úkolu|úkolu|úkole|úkolech
        předmět|předmětu|předmětu|předměte|předmětech
        obor|oboru|oboru|obore|oborech
        plán|plánu|plánu|pláne|plánech
        sníh|sněhu|sněhu|sněhu|snězích
        vítr|větru|větru|větře|větrech
        mrak|mraku|mraku|mraku|mracích
        mráz|mrazu|mrazu|mraze|mrazech
        tlak|tlaku|tlaku|tlaku|tlacích
        úhrn|úhrnu|úhrnu|úhrne|úhrnech
        jev|jevu|jevu|jeve|jevech
        zákon|zákona|zákoně / zákonu|zákone|zákonech
        rozvod|rozvodu|rozvodu|rozvode|rozvodech
        večer|večera|večeru|večere|večerech
        oběd|oběda|obědě / obědu|oběde|obědech
        budík|budíku|budíku|budíku|budících
        režim|režimu|režimu|režime|režimech
        rozvrh|rozvrhu|rozvrhu|rozvrhu|rozvrzích
        život|života|životě / životu|živote|životech
        styl|stylu|stylu|style|stylech
        víkend|víkendu|víkendu|víkende|víkendech
        interval|intervalu|intervalu|intervale|intervalech
        odstup|odstupu|odstupu|odstupe|odstupech
        předstih|předstihu|předstihu|předstihu|předstizích
        horizont|horizontu|horizontu|horizonte|horizontech
        autobus|autobusu|autobusu|autobuse|autobusech
        vlak|vlaku|vlaku|vlaku|vlacích
        chodník|chodníku|chodníku|chodníku|chodnících
        pruh|pruhu|pruhu|pruhu|pruzích
        systém|systému|systému|systéme|systémech
        provoz|provozu|provozu|provoze|provozech
        dům|domu|domě / domu|dome|domech
        byt|bytu|bytě / bytu|byte|bytech
        nájem|nájmu|nájmu|nájme|nájmech
        balkon|balkonu|balkoně / balkonu|balkone|balkonech
        výtah|výtahu|výtahu|výtahu|výtazích
        pronájem|pronájmu|pronájmu|pronájme|pronájmech
        protokol|protokolu|protokolu|protokole|protokolech
        strom|stromu|stromě / stromu|strome|stromech
        les|lesa|lese / lesu|lese|lesích
        odpad|odpadu|odpadu|odpade|odpadech
        ekosystém|ekosystému|ekosystému|ekosystéme|ekosystémech
    `)) {
        const stem = genitive.slice(0, -1);
        add(lemma, 'M_INANIM',
            [lemma, genitive, `${stem}u`, lemma, vocative, locative, `${stem}em`],
            [`${stem}y`, `${stem}ů`, `${stem}ům`, `${stem}y`, `${stem}y`, locativePlural, `${stem}y`]);
    }

    for (const [lemma, stem] of rows(`
        čaj|čaj
        talíř|talíř
        vysavač|vysavač
        spotřebič|spotřebič
        koš|koš
        počítač|počítač
        rozvoj|rozvoj
        pokoj|pokoj
        klíč|klíč
        formulář|formulář
        měsíc|měsíc
        výdaj|výdaj
    `)) {
        add(lemma, 'M_INANIM',
            [lemma, `${stem}e`, `${stem}i`, lemma, `${stem}i`, `${stem}i`, `${stem}em`],
            [`${stem}e`, `${stem}ů`, `${stem}ům`, `${stem}e`, `${stem}e`, `${stem}ích`, `${stem}i`]);
    }

    for (const [lemma, genitivePlural, locative, locativePlural] of rows(`
        procento|procent|procentu|procentech
        číslo|čísel|čísle / číslu|číslech
        mléko|mlék|mléce / mléku|mlékách / mlécích
        jablko|jablek|jablku|jablkách
        okno|oken|okně / oknu|oknech
        prostěradlo|prostěradel|prostěradle / prostěradlu|prostěradlech
        kino|kin|kině / kinu|kinech
        divadlo|divadel|divadle / divadlu|divadlech
        zavazadlo|zavazadel|zavazadle / zavazadlu|zavazadlech
        jméno|jmen|jméně / jménu|jménech
        teplo|tepel|teple / teplu|teplech
        město|měst|městě / městu|městech
        právo|práv|právu|právech
        zastupitelstvo|zastupitelstev|zastupitelstvu|zastupitelstvech
        pásmo|pásem|pásmu|pásmech
        auto|aut|autě / autu|autech
        patro|pater|patře / patru|patrech
        inkaso|inkas|inkasu|inkasech
        družstvo|družstev|družstvu|družstvech
        jezero|jezer|jezeře / jezeru|jezerech
        sucho|such|suchu|suchách
    `)) {
        const stem = lemma.slice(0, -1);
        add(lemma, 'N',
            [lemma, `${stem}a`, `${stem}u`, lemma, lemma, locative, `${stem}em`],
            [`${stem}a`, genitivePlural, `${stem}ům`, `${stem}a`, `${stem}a`, locativePlural, `${stem}y`]);
    }

    for (const lemma of `
        zaokrouhlení dochucení stravování kvašení odvápnění třídění
        hospodaření povolání zaměstnání řízení vyjednávání vytížení
        fotografování plavání malování představení dobrovolnictví sběratelství
        vyžití vyjádření zázemí ubytování pojištění zařízení plnění
        objednání vyšetření očkování onemocnění vrácení dodání odstoupení
        řešení příjmení potvrzení rozhodnutí odvolání odůvodnění
        vzdělání vysvědčení vzdělávání hodnocení oteplení ochlazení náledí
        zastoupení soužití dojíždění plánování pondělí čtvrtletí výročí
        období nádraží zpoždění spojení stěhování vyúčtování společenství
        prostředí znečištění hospodářství bydlení
    `.trim().split(/\s+/)) {
        add(lemma, 'N',
            [lemma, lemma, lemma, lemma, lemma, lemma, `${lemma}m`],
            [lemma, lemma, `${lemma}m`, lemma, lemma, `${lemma}ch`, `${lemma}mi`]);
    }

    for (const [lemma, stem, plural, vocative] of rows(`
        číšník|číšník|číšníci|číšníku
        šéf|šéf|šéfové|šéfe
        zaměstnavatel|zaměstnavatel|zaměstnavatelé|zaměstnavateli
        lékař|lékař|lékaři / lékařové|lékaři
        spotřebitel|spotřebitel|spotřebitelé|spotřebiteli
        úředník|úředník|úředníci|úředníku
        učitel|učitel|učitelé|učiteli
        student|student|studenti|studente
        soused|soused|sousedé / sousedi|sousede
        dědeček|dědečk|dědečkové|dědečku
        partner|partner|partneři|partnere
        rodič|rodič|rodiče|rodiči
        pronajímatel|pronajímatel|pronajímatelé|pronajímateli
        vlastník|vlastník|vlastníci|vlastníku
    `)) {
        const soft = ['zaměstnavatel', 'lékař', 'spotřebitel', 'učitel', 'rodič', 'pronajímatel'].includes(lemma);
        const genitive = `${stem}${soft ? 'e' : 'a'}`;
        const oblique = `${stem}${soft ? 'i' : 'u'} / ${stem}ovi`;
        const accusativePlural = `${stem}${soft ? 'e' : 'y'}`;
        const locativePlural = `${stem}${soft || stem.endsWith('k') ? 'ích' : 'ech'}`;
        // k alternates with c before the locative-plural ending.
        const locative = stem.endsWith('k') ? `${stem.slice(0, -1)}cích` : locativePlural;
        add(lemma, 'M_ANIM',
            [lemma, genitive, oblique, genitive, vocative, oblique, `${stem}em`],
            [plural, `${stem}ů`, `${stem}ům`, accusativePlural, plural, locative, `${stem}${soft ? 'i' : 'y'}`]);
    }

    const explicit = [
        ['práce', 'F', 'práce|práce|práci|práci|práce|práci|prací', 'práce|prací|pracím|práce|práce|pracích|pracemi'],
        ['postel', 'F', 'postel|postele|posteli|postel|posteli|posteli|postelí', 'postele|postelí|postelím|postele|postele|postelích|postelemi'],
        ['kancelář', 'F', 'kancelář|kanceláře|kanceláři|kancelář|kanceláři|kanceláři|kanceláří', 'kanceláře|kanceláří|kancelářím|kanceláře|kanceláře|kancelářích|kancelářemi'],
        ['výpověď', 'F', 'výpověď|výpovědi|výpovědi|výpověď|výpovědi|výpovědi|výpovědí', 'výpovědi|výpovědí|výpovědím|výpovědi|výpovědi|výpovědích|výpovědmi / výpověďmi'],
        ['náplň', 'F', 'náplň|náplně|náplni|náplň|náplni|náplni|náplní', 'náplně|náplní|náplním|náplně|náplně|náplních|náplněmi'],
        ['ruka', 'F', 'ruka|ruky|ruce|ruku|ruko|ruce|rukou', 'ruce|rukou|rukám|ruce|ruce|rukou / rukách|rukama'],
        ['kašel', 'M_INANIM', 'kašel|kašle|kašli|kašel|kašli|kašli|kašlem', 'kašle|kašlů|kašlům|kašle|kašle|kašlích|kašli'],
        ['péče', 'F', 'péče|péče|péči|péči|péče|péči|péčí', null],
        ['moc', 'F', 'moc|moci|moci|moc|moci|moci|mocí', 'moci|mocí|mocem / mocím|moci|moci|mocech / mocích|mocemi'],
        ['obec', 'F', 'obec|obce|obci|obec|obci|obci|obcí', 'obce|obcí|obcím|obce|obce|obcích|obcemi'],
        ['předpověď', 'F', 'předpověď|předpovědi|předpovědi|předpověď|předpovědi|předpovědi|předpovědí', 'předpovědi|předpovědí|předpovědím|předpovědi|předpovědi|předpovědích|předpověďmi'],
        ['země', 'F', 'země|země|zemi|zemi|země|zemi|zemí', 'země|zemí|zemím|země|země|zemích|zeměmi'],
        ['člověk', 'M_ANIM', 'člověk|člověka|člověku / člověkovi|člověka|člověče|člověku / člověkovi|člověkem', 'lidé / lidi|lidí|lidem|lidi|lidé / lidi|lidech|lidmi'],
        ['občan', 'M_ANIM', 'občan|občana|občanu / občanovi|občana|občane|občanu / občanovi|občanem', 'občané|občanů|občanům|občany|občané|občanech|občany'],
        ['otec', 'M_ANIM', 'otec|otce|otci / otcovi|otce|otče|otci / otcovi|otcem', 'otcové|otců|otcům|otce|otcové|otcích|otci'],
        ['bratr', 'M_ANIM', 'bratr|bratra|bratru / bratrovi|bratra|bratře|bratru / bratrovi|bratrem', 'bratři / bratrové|bratrů|bratrům|bratry|bratři / bratrové|bratrech / bratřích|bratry'],
        ['dítě', 'N', 'dítě|dítěte|dítěti|dítě|dítě|dítěti|dítětem', 'děti|dětí|dětem|děti|děti|dětech|dětmi'],
        ['sourozenec', 'M_ANIM', 'sourozenec|sourozence|sourozenci / sourozencovi|sourozence|sourozenče|sourozenci / sourozencovi|sourozencem', 'sourozenci|sourozenců|sourozencům|sourozence|sourozenci|sourozencích|sourozenci'],
        ['kolega', 'M_ANIM', 'kolega|kolegy|kolegovi|kolegu|kolego|kolegovi|kolegou', 'kolegové|kolegů|kolegům|kolegy|kolegové|kolezích|kolegy'],
        ['průvodce', 'M_ANIM', 'průvodce|průvodce|průvodci / průvodcovi|průvodce|průvodce|průvodci / průvodcovi|průvodcem', 'průvodci / průvodcové|průvodců|průvodcům|průvodce|průvodci / průvodcové|průvodcích|průvodci'],
        ['nájemce', 'M_ANIM', 'nájemce|nájemce|nájemci / nájemcovi|nájemce|nájemce|nájemci / nájemcovi|nájemcem', 'nájemci / nájemcové|nájemců|nájemcům|nájemce|nájemci / nájemcové|nájemcích|nájemci'],
        ['den', 'M_INANIM', 'den|dne / dnu|dni / dnu|den|dni / dne|dni / dnu|dnem', 'dny / dni|dní / dnů|dnům|dny|dny / dni|dnech|dny'],
        ['týden', 'M_INANIM', 'týden|týdne|týdnu / týdni|týden|týdne / týdni|týdnu / týdni|týdnem', 'týdny|týdnů|týdnům|týdny|týdny|týdnech|týdny'],
        ['rok', 'M_INANIM', 'rok|roku|roku|rok|roku|roce / roku|rokem', 'roky / léta|roků / let|rokům / létům|roky / léta|roky / léta|rocích / letech / létech|roky / léty'],
        ['datum', 'N', 'datum|data|datu|datum|datum|datu|datem', 'data|dat|datům|data|data|datech|daty'],
        ['stipendium', 'N', 'stipendium|stipendia|stipendiu|stipendium|stipendium|stipendiu|stipendiem', 'stipendia|stipendií|stipendiím|stipendia|stipendia|stipendiích|stipendii'],
        ['déšť', 'M_INANIM', 'déšť|deště|dešti|déšť|dešti|dešti|deštěm', 'deště|dešťů|dešťům|deště|deště|deštích|dešti'],
        ['půlnoc', 'F', 'půlnoc|půlnoci|půlnoci|půlnoc|půlnoci|půlnoci|půlnocí', 'půlnoci|půlnocí|půlnocím|půlnoci|půlnoci|půlnocích|půlnocemi'],
        ['tramvaj', 'F', 'tramvaj|tramvaje|tramvaji|tramvaj|tramvaji|tramvaji|tramvají', 'tramvaje|tramvají|tramvajím|tramvaje|tramvaje|tramvajích|tramvajemi'],
        ['kuchyně', 'F', 'kuchyně / kuchyň|kuchyně|kuchyni|kuchyni / kuchyň|kuchyně / kuchyni|kuchyni|kuchyní', 'kuchyně|kuchyní / kuchyň|kuchyním|kuchyně|kuchyně|kuchyních|kuchyněmi'],
        ['slunce', 'N', 'slunce|slunce|slunci|slunce|slunce|slunci|sluncem', 'slunce|sluncí|sluncím|slunce|slunce|sluncích|slunci'],
        ['moře', 'N', 'moře|moře|moři|moře|moře|moři|mořem', 'moře|moří|mořím|moře|moře|mořích|moři'],
        ['pole', 'N', 'pole|pole|poli|pole|pole|poli|polem', 'pole|polí|polím|pole|pole|polích|poli'],
        ['nástupiště', 'N', 'nástupiště|nástupiště|nástupišti|nástupiště|nástupiště|nástupišti|nástupištěm', 'nástupiště|nástupišť|nástupištím|nástupiště|nástupiště|nástupištích|nástupišti'],
        ['zvíře', 'N', 'zvíře|zvířete|zvířeti|zvíře|zvíře|zvířeti|zvířetem', 'zvířata|zvířat|zvířatům|zvířata|zvířata|zvířatech|zvířaty'],
        ['povodeň', 'F', 'povodeň|povodně|povodni|povodeň|povodni|povodni|povodní', 'povodně|povodní|povodním|povodně|povodně|povodních|povodněmi'],
        ['níže', 'F', 'níže|níže|níži|níži|níže|níži|níží', 'níže|níží|nížím|níže|níže|nížích|nížemi'],
        ['dělba', 'F', 'dělba|dělby|dělbě|dělbu|dělbo|dělbě|dělbou', 'dělby|děleb|dělbám|dělby|dělby|dělbách|dělbami'],
        ['dveře', 'F', null, 'dveře|dveří|dveřím|dveře|dveře|dveřích|dveřmi'],
        ['peníze', 'M_INANIM', null, 'peníze|peněz|penězům|peníze|peníze|penězích|penězi'],
        ['zboží', 'N', 'zboží|zboží|zboží|zboží|zboží|zboží|zbožím', null]
    ];
    for (const [lemma, gender, singular, plural] of explicit) {
        const note = !singular ? 'Pomnožné podstatné jméno – jednotné číslo se nepoužívá.'
            : !plural ? 'V tomto významu se používá jednotné číslo.' : undefined;
        add(lemma, gender, singular?.split('|') || null, plural?.split('|') || null, note);
    }

    function adjective(lemma, gender, number) {
        const soft = lemma.endsWith('í');
        if (!soft && !lemma.endsWith('ý')) throw new Error(`Unknown adjective paradigm: ${lemma}`);
        const stem = lemma.slice(0, -1);
        let endings;
        if (number === 'plural') {
            endings = soft ? ['í', 'ích', 'ím', 'í', 'í', 'ích', 'ími']
                : gender === 'N' ? ['á', 'ých', 'ým', 'á', 'á', 'ých', 'ými']
                    : gender === 'M_ANIM' ? ['í', 'ých', 'ým', 'é', 'í', 'ých', 'ými']
                        : ['é', 'ých', 'ým', 'é', 'é', 'ých', 'ými'];
        } else if (gender === 'F') {
            endings = soft ? ['í', 'í', 'í', 'í', 'í', 'í', 'í']
                : ['á', 'é', 'é', 'ou', 'á', 'é', 'ou'];
        } else if (gender === 'N') {
            endings = soft ? ['í', 'ího', 'ímu', 'í', 'í', 'ím', 'ím']
                : ['é', 'ého', 'ému', 'é', 'é', 'ém', 'ým'];
        } else {
            endings = soft ? ['í', 'ího', 'ímu', gender === 'M_ANIM' ? 'ího' : 'í', 'í', 'ím', 'ím']
                : ['ý', 'ého', 'ému', gender === 'M_ANIM' ? 'ého' : 'ý', 'ý', 'ém', 'ým'];
        }
        return endings.map(ending => stem + ending);
    }

    for (const [lemma, adjectiveLemma, gender] of [
        ['dovolená', 'dovolený', 'F'], ['spropitné', 'spropitný', 'N'], ['příbuzný', 'příbuzný', 'M_ANIM']
    ]) {
        add(lemma, gender, adjective(adjectiveLemma, gender, 'singular'), adjective(adjectiveLemma, gender, 'plural'));
    }

    for (const [lemma, head] of [
        ['boty', 'bota'], ['rodiče', 'rodič'], ['lidé', 'člověk']
    ]) nouns[lemma] = nouns[head];
    for (const [lemma, head] of [['volby', 'volba'], ['zprávy', 'zpráva'], ['srážky', 'srážka']]) {
        nouns[lemma] = {
            gender: 'F', singular: null, plural: nouns[head].plural,
            note: 'V tomto významu se používá množné číslo.'
        };
    }

    // Explicit phrase plans: only the head and listed agreeing adjectives inflect.
    // Complements in the last column stay in the governed case (e.g. péče o dítě).
    for (const [phrase, head, modifiers = '', complement = ''] of rows(`
        desetinné číslo|číslo|desetinný
        směrodatná odchylka|odchylka|směrodatný
        jídelní lístek|lístek|jídelní
        potravinová intolerance|intolerance|potravinový
        výživová hodnota|hodnota|výživový
        organoleptické vlastnosti|vlastnost|organoleptický
        gastronomický zážitek|zážitek|gastronomický
        udržitelné stravování|stravování|udržitelný
        prací prostředek|prostředek|prací
        odpadkový koš|koš|odpadkový
        vodovodní kohoutek|kohoutek|vodovodní
        energetická účinnost|účinnost|energetický
        třídění odpadu|třídění||odpadu
        hospodaření s energií|hospodaření||s energií
        provozní náklady|náklad|provozní
        udržitelná domácnost|domácnost|udržitelný
        pracovní smlouva|smlouva|pracovní
        pracovní doba|doba|pracovní
        pracovní úvazek|úvazek|pracovní
        pracovní náplň|náplň|pracovní
        výběrové řízení|řízení|výběrový
        pracovněprávní vztah|vztah|pracovněprávní
        profesní rozvoj|rozvoj|profesní
        zkušební doba|doba|zkušební
        kolektivní vyjednávání|vyjednávání|kolektivní
        pracovní vytížení|vytížení|pracovní
        konkurenční doložka|doložka|konkurenční
        organizační struktura|struktura|organizační
        volnočasová aktivita|aktivita|volnočasový
        ochotnické divadlo|divadlo|ochotnický
        umělecká tvorba|tvorba|umělecký
        odpočinková činnost|činnost|odpočinkový
        amatérský soubor|soubor|amatérský
        kulturní vyžití|vyžití|kulturní
        tvůrčí vyjádření|vyjádření|tvůrčí
        volnočasové zázemí|zázemí|volnočasový
        snídaně v ceně|snídaně||v ceně
        cestovní pojištění|pojištění|cestovní
        storno podmínky|podmínka|=storno
        ubytovací zařízení|zařízení|ubytovací
        pobytová taxa|taxa|pobytový
        cestovní doklad|doklad|cestovní
        nepředvídané výdaje|výdaj|nepředvídaný
        platební podmínky|podmínka|platební
        náhradní ubytování|ubytování|náhradní
        cestovní ruch|ruch|cestovní
        reklamační řád|řád|reklamační
        pojistné plnění|plnění|pojistný
        bezbariérový přístup|přístup|bezbariérový
        zdravotní pojištění|pojištění|zdravotní
        chronické onemocnění|onemocnění|chronický
        vedlejší účinek|účinek|vedlejší
        preventivní prohlídka|prohlídka|preventivní
        zdravotnická dokumentace|dokumentace|zdravotnický
        zdravotní stav|stav|zdravotní
        odborné vyšetření|vyšetření|odborný
        informovaný souhlas|souhlas|informovaný
        zdravotní péče|péče|zdravotní
        dlouhodobá prognóza|prognóza|dlouhodobý
        platební metoda|metoda|platební
        odstoupení od smlouvy|odstoupení||od smlouvy
        kupní cena|cena|kupní
        výrobní vada|vada|výrobní
        klamavá reklama|reklama|klamavý
        mimosoudní řešení sporu|řešení|mimosoudní|sporu
        odpovědnost za vady|odpovědnost||za vady
        cenová transparentnost|transparentnost|cenový
        správní řízení|řízení|správní
        ověřená kopie|kopie|ověřený
        plná moc|moc|plný
        příslušný úřad|úřad|příslušný
        správní poplatek|poplatek|správní
        právní moc|moc|právní
        opravný prostředek|prostředek|opravný
        veřejná správa|správa|veřejný
        studijní obor|obor|studijní
        přijímací řízení|řízení|přijímací
        odborná kvalifikace|kvalifikace|odborný
        celoživotní vzdělávání|vzdělávání|celoživotní
        studijní plán|plán|studijní
        závěrečná práce|práce|závěrečný
        akademická obec|obec|akademický
        výzkumná metodologie|metodologie|výzkumný
        rovný přístup ke vzdělání|přístup|rovný|ke vzdělání
        nárazový vítr|vítr|nárazový
        tlaková níže|níže|tlakový
        vlna veder|vlna||veder
        meteorologická výstraha|výstraha|meteorologický
        dlouhodobý průměr|průměr|dlouhodobý
        atmosférický tlak|tlak|atmosférický
        teplotní inverze|inverze|teplotní
        srážkový úhrn|úhrn|srážkový
        extrémní meteorologický jev|jev|extrémní meteorologický
        politická strana|strana|politický
        občanská společnost|společnost|občanský
        veřejná debata|debata|veřejný
        sociální soudržnost|soudržnost|sociální
        veřejná politika|politika|veřejný
        občanská angažovanost|angažovanost|občanský
        dělba moci|dělba||moci
        politická participace|participace|politický
        institucionální důvěra|důvěra|institucionální
        sociální nerovnost|nerovnost|sociální
        mezigenerační vztah|vztah|mezigenerační
        vzájemná podpora|podpora|vzájemný
        péče o dítě|péče||o dítě
        rodinné zázemí|zázemí|rodinný
        partnerské soužití|soužití|partnerský
        rodičovská odpovědnost|odpovědnost|rodičovský
        náhradní rodinná péče|péče|náhradní rodinný
        mezigenerační solidarita|solidarita|mezigenerační
        příbuzenský vztah|vztah|příbuzenský
        domácí práce|práce|domácí
        každodenní režim|režim|každodenní
        pracovní povinnost|povinnost|pracovní
        časový rozvrh|rozvrh|časový
        osobní hygiena|hygiena|osobní
        časová náročnost|náročnost|časový
        spánkový režim|režim|spánkový
        plánování času|plánování||času
        pracovní a osobní život|život|pracovní =a osobní
        časové vytížení|vytížení|časový
        spánková deprivace|deprivace|spánkový
        udržitelný životní styl|styl|udržitelný životní
        časové pásmo|pásmo|časový
        kalendářní rok|rok|kalendářní
        časový odstup|odstup|časový
        časová posloupnost|posloupnost|časový
        časové období|období|časový
        průběžný termín|termín|průběžný
        časová souvislost|souvislost|časový
        dlouhodobý horizont|horizont|dlouhodobý
        časová prodleva|prodleva|časový
        jízdní řád|řád|jízdní
        zpáteční jízdenka|jízdenka|zpáteční
        dopravní spojení|spojení|dopravní
        dopravní zácpa|zácpa|dopravní
        přednost v jízdě|přednost||v jízdě
        dopravní infrastruktura|infrastruktura|dopravní
        jízdní pruh|pruh|jízdní
        přepravní podmínky|podmínka|přepravní
        veřejná doprava|doprava|veřejný
        dopravní obslužnost|obslužnost|dopravní
        integrovaný dopravní systém|systém|integrovaný dopravní
        udržitelná mobilita|mobilita|udržitelný
        bezpečnost silničního provozu|bezpečnost||silničního provozu
        nájemní smlouva|smlouva|nájemní
        bytové družstvo|družstvo|bytový
        výpovědní lhůta|lhůta|výpovědní
        společenství vlastníků|společenství||vlastníků
        předávací protokol|protokol|předávací
        vlastnické právo|právo|vlastnický
        bytová politika|politika|bytový
        dostupnost bydlení|dostupnost||bydlení
        životní prostředí|prostředí|životní
        ochrana přírody|ochrana||přírody
        obnovitelná energie|energie|obnovitelný
        tříděný odpad|odpad|tříděný
        biologická rozmanitost|rozmanitost|biologický
        klimatická změna|změna|klimatický
        uhlíková stopa|stopa|uhlíkový
        oběhové hospodářství|hospodářství|oběhový
        ochrana biodiverzity|ochrana||biodiverzity
    `)) {
        const noun = nouns[head];
        if (!noun) throw new Error(`Missing phrase head: ${phrase} / ${head}`);
        const forms = {};
        for (const number of ['singular', 'plural']) {
            forms[number] = noun[number] && noun[number].map((form, index) => {
                const prefix = modifiers.split(' ').filter(Boolean).map(modifier =>
                    modifier.startsWith('=') ? modifier.slice(1) : adjective(modifier, noun.gender, number)[index]);
                return variants(form, variant => [...prefix, variant, complement].filter(Boolean).join(' '));
            });
        }
        add(phrase, noun.gender, forms.singular, forms.plural, noun.note);
    }

    data.thematic = nouns;
    for (const [id, word] of Object.entries(data.words)) {
        if (!nouns[word.czech]) throw new Error(`Missing thematic noun declension: ${id}`);
        word.noun = word.czech;
    }
})();
