const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadUI() {
    const elements = new Map();
    function createElement(tag) {
        return {
            tag, children: [], dataset: {}, attributes: {},
            classList: { toggle() {} },
            setAttribute(key, value) { this.attributes[key] = value; },
            getAttribute(key) { return this.attributes[key]; },
            append(...children) {
                for (const child of children) {
                    child.parentElement = this;
                    this.children = this.children.filter(item => item !== child);
                    this.children.push(child);
                }
            },
            appendChild(child) { this.append(child); },
            replaceChildren() { this.children = []; },
            before(child) { elements.set(child.id, child); }
        };
    }
    elements.set('levelCards', createElement('div'));
    elements.set('demoCardsGrid', createElement('div'));
    const writes = [];
    const context = {
        Event,
        document: {
            getElementById: id => elements.get(id),
            createElement,
            createTextNode: text => ({ textContent: text })
        },
        isPracticeWordKnown: () => false,
        isPracticeSelectionsReady: () => true,
        setPracticeWordKnown: (...args) => writes.push(args)
    };
    context.window = context;
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'quiz_ui.js'), 'utf8'), context);
    return { ui: context.QuizUI, elements, writes };
}

test('shared level selection labels CEFR levels and inserts instructions only once', () => {
    const { ui, elements } = loadUI();
    let selected;
    ui.renderLevelCards([1, 2, 3, 4, 5, 6], '', level => { selected = level; });
    const buttons = elements.get('levelCards').children;
    ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].forEach((level, index) => {
        assert.ok(buttons[index].innerHTML.includes(level));
        buttons[index].onclick();
        assert.equal(selected, index + 1);
    });
    const instructions = elements.get('quizSelectionInstructions');
    assert.ok(instructions.textContent.includes('která už znáte i která se chcete naučit'));
    assert.ok(instructions.textContent.includes('Nezaškrtnutá slova'));
    ui.renderLevelCards([1], '', () => {});
    assert.equal(elements.get('quizSelectionInstructions'), instructions);
});

test('Czech keypad inserts at the cursor, replaces selection and supports uppercase', () => {
        const { ui } = loadUI();
        const { wrapper, input } = ui.createTypingControls('Answer', 'Check', true);
        const keyboard = wrapper.children[0];
        const keys = keyboard.children[1].children;
        const uppercase = keyboard.children[2];
        assert.equal(keys.map(key => key.textContent).join(''), 'áčďéěíňóřšťúůýž');
        input.isConnected = true;
        input.value = 'ma';
        input.selectionStart = input.selectionEnd = 1;
        input.setRangeText = function (letter, start, end) {
            this.value = this.value.slice(0, start) + letter + this.value.slice(end);
            this.selectionStart = this.selectionEnd = start + letter.length;
        };
        let events = 0;
        input.dispatchEvent = event => { assert.equal(event.type, 'input'); events++; };
        input.focus = () => {};
        keys[1].onclick();
        assert.equal(input.value, 'mča');
        input.selectionStart = 1;
        input.selectionEnd = 2;
        uppercase.onclick();
        assert.equal(uppercase.attributes['aria-pressed'], 'true');
        keys[4].onclick();
        assert.equal(input.value, 'mĚa');
        assert.equal(events, 2);
        input.disabled = true;
        keys[0].onclick();
        assert.equal(input.value, 'mĚa');
        assert.ok(keys.every(key => key.type === 'button'));
});

test('word selection keeps selection and details separate with a larger labeled target', () => {
    const { ui, elements, writes } = loadUI();
    let opened = 0;
    let changed = 0;
    const card = ui.createWordCard({
        type: 'verb', id: 'delat', word: 'dělat', translation: 'to do',
        image: 'test.svg', defaultKnown: false,
        onOpen: () => { opened++; },
        onChange: () => { changed++; }
    });
    elements.get('demoCardsGrid').appendChild(card);
    const label = card.children[0];
    const checkbox = label.children[0];
    assert.ok(label.className.includes('min-h-[44px]') && label.className.includes('min-w-[44px]'));
    assert.ok(checkbox.className.includes('h-7 w-7'));
    assert.equal(checkbox.attributes['aria-label'], 'Zařadit do kvízu: dělat');
    let stopped = false;
    label.onclick({ stopPropagation() { stopped = true; } });
    assert.equal(stopped, true);
    assert.equal(opened, 0);
    checkbox.checked = true;
    checkbox.onchange();
    assert.deepEqual(writes, [['verb', 'delat', true]]);
    assert.equal(changed, 1);
    assert.equal(card.dataset.known, 'true');
    card.onclick();
    assert.equal(opened, 1);
});
