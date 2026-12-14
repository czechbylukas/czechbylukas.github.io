window.CZECH_PRONOUN_DATA = {
    declensions: {
        kdo: [
            ['1. Nominativ', 'kdo'], ['2. Genitiv', 'koho'], ['3. Dativ', 'komu'],
            ['4. Akuzativ', 'koho'], ['5. Vokativ', '—'], ['6. Lokál', 'kom'], ['7. Instrumentál', 'kým']
        ],
        co: [
            ['1. Nominativ', 'co'], ['2. Genitiv', 'čeho'], ['3. Dativ', 'čemu'],
            ['4. Akuzativ', 'co'], ['5. Vokativ', '—'], ['6. Lokál', 'čem'], ['7. Instrumentál', 'čím']
        ],
        'který': [
            ['1. Nominativ', 'který', 'která', 'které', 'kteří / které / která'],
            ['2. Genitiv', 'kterého', 'které', 'kterého', 'kterých'],
            ['3. Dativ', 'kterému', 'které', 'kterému', 'kterým'],
            ['4. Akuzativ', 'kterého / který', 'kterou', 'které', 'které / která'],
            ['5. Vokativ', 'který', 'která', 'které', 'kteří / které / která'],
            ['6. Lokál', 'kterém', 'které', 'kterém', 'kterých'],
            ['7. Instrumentál', 'kterým', 'kterou', 'kterým', 'kterými']
        ],
        'jaký': [
            ['1. Nominativ', 'jaký', 'jaká', 'jaké', 'jací / jaké / jaká'],
            ['2. Genitiv', 'jakého', 'jaké', 'jakého', 'jakých'],
            ['3. Dativ', 'jakému', 'jaké', 'jakému', 'jakým'],
            ['4. Akuzativ', 'jakého / jaký', 'jakou', 'jaké', 'jaké / jaká'],
            ['5. Vokativ', 'jaký', 'jaká', 'jaké', 'jací / jaké / jaká'],
            ['6. Lokál', 'jakém', 'jaké', 'jakém', 'jakých'],
            ['7. Instrumentál', 'jakým', 'jakou', 'jakým', 'jakými']
        ],
        'čí': [
            ['1. Nominativ', 'čí', 'čí', 'čí', 'čí'],
            ['2. Genitiv', 'čího', 'čí', 'čího', 'čích'],
            ['3. Dativ', 'čímu', 'čí', 'čímu', 'čím'],
            ['4. Akuzativ', 'čího / čí', 'čí', 'čí', 'čí'],
            ['5. Vokativ', 'čí', 'čí', 'čí', 'čí'],
            ['6. Lokál', 'čím', 'čí', 'čím', 'čích'],
            ['7. Instrumentál', 'čím', 'čí', 'čím', 'čími']
        ]
    },
    base(word) {
        const words = word.toLocaleLowerCase('cs').split(/\s+/);
        if (words.some(word => ['kdo', 'koho', 'komu', 'kom', 'kým'].includes(word))) return 'kdo';
        if (words.some(word => ['co', 'čeho', 'čemu', 'čem', 'čím'].includes(word))) return 'co';
        if (words.some(word => /^kter(ý|á|é|ého|ému|ém|ým|ých|ou)$/.test(word))) return 'který';
        if (words.some(word => /^jak(ý|á|é|ého|ému|ém|ým|ých|ou)$/.test(word))) return 'jaký';
        return word === 'čí' ? 'čí' : null;
    }
};
