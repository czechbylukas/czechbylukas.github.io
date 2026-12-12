window.COLOUR_DATABASE = {
    levels: {
        1: {
            name: 'A1 – Začátečník', icon: '🌱',
            colours: [
                { id: 'bily', czech: 'bílý', english: 'white', hex: '#f8fafc' },
                { id: 'cerny', czech: 'černý', english: 'black', hex: '#111827' },
                { id: 'cerveny', czech: 'červený', english: 'red', hex: '#dc2626' },
                { id: 'modry', czech: 'modrý', english: 'blue', hex: '#2563eb' },
                { id: 'zeleny', czech: 'zelený', english: 'green', hex: '#16a34a' },
                { id: 'zluty', czech: 'žlutý', english: 'yellow', hex: '#facc15' }
            ]
        },
        2: {
            name: 'A2 – Mírně pokročilý', icon: '🌿',
            colours: [
                { id: 'oranzovy', czech: 'oranžový', english: 'orange', hex: '#f97316' },
                { id: 'ruzovy', czech: 'růžový', english: 'pink', hex: '#ec4899' },
                { id: 'fialovy', czech: 'fialový', english: 'purple', hex: '#9333ea' },
                { id: 'hnedy', czech: 'hnědý', english: 'brown', hex: '#854d0e' },
                { id: 'sedy', czech: 'šedý', english: 'grey', hex: '#6b7280' },
                { id: 'svetle-modry', czech: 'světle modrý', english: 'light blue', hex: '#93c5fd' },
                { id: 'tmave-modry', czech: 'tmavě modrý', english: 'dark blue', hex: '#1e3a8a' }
            ]
        },
        3: {
            name: 'B1 – Středně pokročilý', icon: '🌳',
            colours: [
                { id: 'bezovy', czech: 'béžový', english: 'beige', hex: '#d6c6a5' },
                { id: 'zlaty', czech: 'zlatý', english: 'golden', hex: '#d4af37' },
                { id: 'stribrny', czech: 'stříbrný', english: 'silver', hex: '#c0c0c0' },
                { id: 'tyrkysovy', czech: 'tyrkysový', english: 'turquoise', hex: '#2dd4bf' },
                { id: 'kremovy', czech: 'krémový', english: 'cream-coloured', hex: '#fffdd0' },
                { id: 'svetle-zeleny', czech: 'světle zelený', english: 'light green', hex: '#86efac' }
            ]
        },
        4: {
            name: 'B2 – Vyšší střední', icon: '🦅',
            colours: [
                { id: 'vinovy', czech: 'vínový', english: 'burgundy', hex: '#722f37' },
                { id: 'olivovy', czech: 'olivový', english: 'olive green', hex: '#808000' },
                { id: 'lososovy', czech: 'lososový', english: 'salmon pink', hex: '#fa8072' },
                { id: 'merunkovy', czech: 'meruňkový', english: 'apricot', hex: '#fbceb1' },
                { id: 'cihlovy', czech: 'cihlový', english: 'brick red', hex: '#b04a3a' },
                { id: 'medeny', czech: 'měděný', english: 'copper-coloured', hex: '#b87333' }
            ]
        },
        5: {
            name: 'C1 – Pokročilý', icon: '👑',
            colours: [
                { id: 'blankytny', czech: 'blankytný', english: 'sky blue', hex: '#60a5fa' },
                { id: 'smaragdovy', czech: 'smaragdový', english: 'emerald green', hex: '#059669' },
                { id: 'rubinovy', czech: 'rubínový', english: 'ruby red', hex: '#9b111e' },
                { id: 'jantarovy', czech: 'jantarový', english: 'amber', hex: '#d97706' },
                { id: 'antracitovy', czech: 'antracitový', english: 'anthracite grey', hex: '#383e42' },
                { id: 'snehobily', czech: 'sněhobílý', english: 'snow-white', hex: '#fffafa' }
            ]
        },
        6: {
            name: 'C2 – Mistr', icon: '🐉',
            colours: [
                { id: 'azurovy', czech: 'azurový', english: 'azure', hex: '#007fff' },
                { id: 'nachovy', czech: 'nachový', english: 'crimson', hex: '#9f1239' },
                { id: 'okrovy', czech: 'okrový', english: 'ochre', hex: '#cc7722' },
                { id: 'safirovy', czech: 'safírový', english: 'sapphire blue', hex: '#0f52ba' },
                { id: 'perletovy', czech: 'perleťový', english: 'pearly', hex: '#eae6df' },
                { id: 'uhlovy', czech: 'uhlový', english: 'charcoal-coloured', hex: '#36454f' }
            ]
        }
    }
};

window.colourSwatch = function(colour) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="${colour.hex}"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};
