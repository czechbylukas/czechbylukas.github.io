window.COLOUR_DATABASE = {
    levels: window.CZECH_ADJECTIVE_DATA.levels
};

window.colourSwatch = function(colour) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="${colour.hex}"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};
