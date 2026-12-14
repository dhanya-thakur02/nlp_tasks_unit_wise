/* =========================
   POS TAGGING & NER PAGE DATA (mixed question types)
   type "match"  : click an item on the left, then its match on the right
   type "mcq"    : choose one option
   type "multi"  : select all options that apply
   Every tag and entity was checked with spaCy (en_core_web_sm, Penn Treebank tags).
   Entity types are shown as PER / ORG / LOC (spaCy calls cities and countries GPE).
========================= */

const PAGE = {
    name: "POS tagging and NER",
    all:  "Excellent! You can assign POS tags, spot named entities, and read BIO tags.",
    good: "Good job! Review the questions you missed and try again.",
    low:  "Keep practicing! Remember: POS tags say what job a word does, and BIO tags mark where each name begins (B), continues (I), or is not a name (O)."
};

/* Warm-up (click to select): "Marie Curie was born in Warsaw" */
const practice = {
    words: ["Marie", "Curie", "was", "born", "in", "Warsaw"],
    answer: [0, 1, 5],
    correctHtml: "The named entities are <strong>Marie Curie</strong> (a person) and <strong>Warsaw</strong> (a place).",
    wrongHtml: "A named entity is the name of a specific person, place, organization, date, and so on. Look for words that name someone or somewhere.",
    result: {
        label: "Entities found in the sentence:",
        items: [{ text: "Marie Curie → PER", hot: true }, { text: "Warsaw → LOC", hot: true }]
    }
};

const questions = [
    /* ---------- EASY ---------- */
    {
        level: "easy",
        type: "mcq",
        title: "What a POS tag tells us",
        instruction: "Choose the one correct option.",
        prompt: "What does a POS (part-of-speech) tag tell us about a word?",
        options: [
            "How many letters the word has",
            "Whether the word is spelled correctly",
            "The job the word does in the sentence, such as noun or verb",
            "Which language the word comes from"
        ],
        answer: "The job the word does in the sentence, such as noun or verb",
        explain: "A POS tag names the <strong>job a word does</strong> in its sentence, for example noun (NN), verb (VB) or adjective (JJ). " +
                 "It says nothing about spelling, length or where the word comes from."
    },
    {
        level: "easy",
        type: "match",
        reuse: false,
        title: "Match the POS tag to its name",
        instruction: "Click a tag on the left, then click its name on the right.",
        prompt: "Which name goes with each tag?",
        left: [
            { text: "NN", answer: "Noun" },
            { text: "VB", answer: "Verb (base form)" },
            { text: "JJ", answer: "Adjective" },
            { text: "RB", answer: "Adverb" },
            { text: "DT", answer: "Determiner" }
        ],
        right: ["Adverb", "Noun", "Determiner", "Adjective", "Verb (base form)"],
        explain: "<strong>NN</strong> is a noun (dog), <strong>VB</strong> a verb in its base form (eat), <strong>JJ</strong> an adjective (small), " +
                 "<strong>RB</strong> an adverb (loudly) and <strong>DT</strong> a determiner (the, a)."
    },
    {
        level: "easy",
        type: "multi",
        title: "Find the named entities",
        instruction: "Select all that apply, then check. Named entities are names of specific things, not ordinary words.",
        prompt: "Sentence: \"Satya Nadella leads Microsoft in Hyderabad\". Which of these are named entities?",
        options: ["Satya Nadella", "company", "Microsoft", "city", "Hyderabad", "quickly"],
        answers: ["Satya Nadella", "Microsoft", "Hyderabad"],
        grid: true,
        explain: "<strong>Satya Nadella</strong> (a person), <strong>Microsoft</strong> (an organization) and <strong>Hyderabad</strong> (a place) each name one specific thing. " +
                 "\"company\" and \"city\" are ordinary nouns that could refer to any company or city, and \"quickly\" is an adverb."
    },
    {
        level: "easy",
        type: "match",
        reuse: false,
        title: "Match the entity to its type",
        instruction: "Click an entity on the left, then its type on the right.",
        prompt: "What type is each entity?",
        left: [
            { text: "Satya Nadella", answer: "PER (person)" },
            { text: "Microsoft",     answer: "ORG (organization)" },
            { text: "Mumbai",        answer: "LOC (location)" },
            { text: "15 August",     answer: "DATE" },
            { text: "$50",           answer: "MONEY" }
        ],
        right: ["DATE", "PER (person)", "MONEY", "LOC (location)", "ORG (organization)"],
        explain: "<strong>Satya Nadella</strong> is a person (PER), <strong>Microsoft</strong> an organization (ORG) and <strong>Mumbai</strong> a location (LOC; spaCy calls cities and countries GPE). " +
                 "NER also covers dates like <strong>15 August</strong> and amounts like <strong>$50</strong>."
    },

    /* ---------- MEDIUM ---------- */
    {
        level: "medium",
        type: "mcq",
        title: "Same word, different tag",
        instruction: "Choose the one correct option. The tag depends on how the word is used.",
        prompt: "In which sentence is the word \"light\" an adjective (JJ)?",
        options: [
            "Turn on the <b>light</b>",
            "She carries a <b>light</b> bag",
            "We need to <b>light</b> the candle",
            "The <b>light</b> is bright"
        ],
        answer: "She carries a <b>light</b> bag",
        explain: "<strong>light</strong> is an adjective only in \"a light bag\", where it describes the bag. " +
                 "In \"the light\" it is a noun (NN), and in \"to light the candle\" it is a verb (VB). A tagger reads the neighbouring words to decide."
    },
    {
        level: "medium",
        type: "multi",
        title: "Find all the adjectives",
        instruction: "Select all that apply, then check. Adjectives (JJ) describe nouns.",
        prompt: "Sentence: \"The quick brown fox jumps over the lazy dog\". Which words are adjectives (JJ)?",
        options: ["The", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"],
        answers: ["quick", "brown", "lazy"],
        grid: true,
        explain: "<strong>quick</strong> and <strong>brown</strong> describe the fox, and <strong>lazy</strong> describes the dog. " +
                 "<strong>fox</strong> and <strong>dog</strong> are nouns, <strong>jumps</strong> is a verb, <strong>over</strong> is a preposition, and <strong>The / the</strong> are determiners."
    },
    {
        level: "medium",
        type: "match",
        reuse: false,
        title: "Match each word to its BIO tag",
        instruction: "Click a word on the left, then its BIO tag on the right. B begins a name, I continues it, O is not a name.",
        prompt: "Sentence: \"Barack Obama visited New York\"",
        left: [
            { text: "Barack",  answer: "B-PER" },
            { text: "Obama",   answer: "I-PER" },
            { text: "visited", answer: "O" },
            { text: "New",     answer: "B-LOC" },
            { text: "York",    answer: "I-LOC" }
        ],
        right: ["O", "I-LOC", "B-PER", "I-PER", "B-LOC"],
        explain: "\"Barack Obama\" is one person: <strong>Barack</strong> is the first word (B-PER) and <strong>Obama</strong> continues it (I-PER). " +
                 "<strong>visited</strong> is not part of a name, so it is <strong>O</strong>. \"New York\" is one location: <strong>New = B-LOC</strong>, <strong>York = I-LOC</strong>."
    },

    /* ---------- HARD ---------- */
    {
        level: "hard",
        type: "match",
        reuse: true,
        title: "Context decides the entity",
        instruction: "The same word can be an organization, a place, or not an entity at all. Match each highlighted word to a type. A type can be used more than once.",
        prompt: "What is the highlighted word or phrase in each sentence?",
        left: [
            { text: "<b>Apple</b> released a new phone",        answer: "ORG (organization)" },
            { text: "She ate an <b>apple</b> for lunch",        answer: "Not an entity" },
            { text: "<b>Amazon</b> announced record profits",   answer: "ORG (organization)" },
            { text: "They sailed down the <b>Amazon River</b>", answer: "LOC (location)" },
            { text: "<b>Turkey</b> borders Greece",             answer: "LOC (location)" },
            { text: "We ate <b>turkey</b> for dinner",          answer: "Not an entity" }
        ],
        right: ["Not an entity", "LOC (location)", "ORG (organization)"],
        explain: "<strong>Apple</strong> and <strong>Amazon</strong> are companies when they release or announce things (ORG). " +
                 "An <strong>apple</strong> eaten for lunch is just a noun, not a named entity. The <strong>Amazon River</strong> and the country <strong>Turkey</strong> are locations (LOC), " +
                 "while the <strong>turkey</strong> eaten for dinner is a bird. NER depends on context, not just on the word."
    },
    {
        level: "hard",
        type: "mcq",
        title: "Pick the correct BIO tags",
        instruction: "Choose the one correct option. Remember: B starts a name, I continues the same name, O is not a name.",
        prompt: "Which line gives the correct BIO tags for \"Tim Cook visited Hong Kong\"?",
        options: [
            "B-PER B-PER O B-LOC I-LOC",
            "I-PER I-PER O B-LOC I-LOC",
            "B-PER I-PER O B-LOC B-LOC",
            "B-PER I-PER O B-LOC I-LOC"
        ],
        answer: "B-PER I-PER O B-LOC I-LOC",
        explain: "\"Tim Cook\" is one person: <strong>B-PER then I-PER</strong>. Two B-PER tags would mean two different people. " +
                 "A name can never start with I-. \"visited\" is <strong>O</strong>. \"Hong Kong\" is one location: <strong>B-LOC then I-LOC</strong>. " +
                 "Two B-LOC tags would mean two separate places."
    },
    {
        level: "hard",
        type: "multi",
        title: "Find every I- word",
        instruction: "Select all that apply, then check. An I- tag goes on every word of a name except its first word.",
        prompt: "Sentence: \"Satya Nadella visited Bank of America in New York\". Which words get an I- tag (I-PER, I-ORG or I-LOC)?",
        options: ["Satya", "Nadella", "visited", "Bank", "of", "America", "in", "New", "York"],
        answers: ["Nadella", "of", "America", "York"],
        grid: true,
        explain: "There are three names: <strong>Satya Nadella</strong> (PER), <strong>Bank of America</strong> (ORG) and <strong>New York</strong> (LOC). " +
                 "The first word of each (Satya, Bank, New) gets B-, and every later word gets I-: <strong>Nadella, of, America, York</strong>. " +
                 "Notice that \"of\" is inside the organization's name. <strong>visited</strong> and <strong>in</strong> are not names, so they get O."
    }
];

/* =========================
   MIXED QUESTION ENGINE
   Supports three question types:
   match - click an item on the left, then its match on the right (with connecting lines)
   mcq   - choose one option
   multi - select all options that apply
   Expects these globals from the data section above:
   practice, questions, PAGE
========================= */

const LEVEL_LABEL = { easy: "Easy", medium: "Medium", hard: "Hard" };
const TYPE_LABEL = { match: "Match the column", mcq: "Multiple choice", multi: "Select all that apply" };
const LINE_COLORS = ["#5b57d9", "#d97a1f", "#1f9d8b", "#c23b8a", "#3a7bd5", "#8a6d1f", "#7a4fd0", "#4a5568", "#b5483a", "#2a8f9d"];
const practiceAnswer = new Set(practice.answer);
let practiceSelection = new Set();

let currentQuestionIndex = 0;
let activeLeft = null;                                   // match: left item waiting for its match
let questionResults = new Array(questions.length).fill(null);

// answers[q]: match -> array (left index -> chosen right index or null); mcq -> index or null; multi -> Set of indexes
let answers = questions.map(q =>
    q.type === "match" ? q.left.map(() => null) : q.type === "mcq" ? null : new Set()
);
// key[q]: match -> array of correct right indexes; mcq -> correct index; multi -> Set of correct indexes
const key = questions.map(q =>
    q.type === "match" ? q.left.map(l => q.right.indexOf(l.answer))
    : q.type === "mcq" ? q.options.indexOf(q.answer)
    : new Set(q.answers.map(a => q.options.indexOf(a)))
);

/* =========================
   HELPERS
========================= */

function plain(html) {
    const d = document.createElement("div");
    d.innerHTML = html;
    return d.textContent;
}

function makeChip(text, onClick) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "word-chip";
    chip.textContent = text;
    chip.setAttribute("aria-pressed", "false");
    chip.addEventListener("click", onClick);
    return chip;
}

function setChipSelected(chip, isSelected) {
    chip.classList.toggle("selected", isSelected);
    chip.setAttribute("aria-pressed", isSelected ? "true" : "false");
}

function sameSet(a, b) {
    return a.size === b.size && [...a].every(v => b.has(v));
}

/* =========================
   WARM-UP (click to select)
========================= */

function renderPractice() {
    const container = document.getElementById("practiceSentence");
    container.innerHTML = "";
    practiceSelection = new Set();

    practice.words.forEach((word, index) => {
        const chip = makeChip(word, () => {
            if (practiceSelection.has(index)) practiceSelection.delete(index);
            else practiceSelection.add(index);
            setChipSelected(chip, practiceSelection.has(index));
        });
        container.appendChild(chip);
    });
}

function checkPractice() {
    const feedback = document.getElementById("practiceFeedback");
    const result = document.getElementById("practiceResult");
    const isCorrect = sameSet(practiceSelection, practiceAnswer);

    feedback.className = isCorrect ? "feedback show correct" : "feedback show wrong";
    feedback.innerHTML = isCorrect
        ? "<strong>🎉 Correct!</strong><br>" + practice.correctHtml
        : "<strong>❌ Not quite.</strong><br>" + practice.wrongHtml;

    result.className = "practice-result show";
    result.innerHTML = `
        <div class="result-label">${practice.result.label}</div>
        <div class="result-chips">
            ${practice.result.items.map(t => `<span class="result-chip${t.hot ? " changed" : ""}">${t.text}</span>`).join("")}
        </div>
    `;

    document.querySelectorAll("#practiceSentence .word-chip").forEach((chip, index) => {
        chip.classList.remove("correct", "missed", "wrong-selected");
        if (practiceAnswer.has(index)) {
            chip.classList.add(practiceSelection.has(index) ? "correct" : "missed");
        } else if (practiceSelection.has(index)) {
            chip.classList.add("wrong-selected");
        }
    });
}

/* =========================
   PROGRESS STRIP
========================= */

function buildProgressStrip() {
    const strip = document.getElementById("progressStrip");
    strip.innerHTML = "";
    questions.forEach((q, i) => {
        const seg = document.createElement("button");
        seg.type = "button";
        seg.className = "progress-seg seg-" + q.level;
        seg.textContent = i + 1;
        seg.addEventListener("click", () => {
            currentQuestionIndex = i;
            activeLeft = null;
            renderQuestion();
        });
        strip.appendChild(seg);
    });
}

function updateProgressStrip() {
    document.querySelectorAll("#progressStrip .progress-seg").forEach((seg, i) => {
        const r = questionResults[i];
        seg.classList.toggle("seg-correct", r === true);
        seg.classList.toggle("seg-wrong", r === false);
        seg.classList.toggle("seg-current", i === currentQuestionIndex);
        const status = r === true ? "correct" : r === false ? "incorrect" : "not checked";
        seg.setAttribute("aria-label", `Question ${i + 1}, ${LEVEL_LABEL[questions[i].level]}, ${TYPE_LABEL[questions[i].type]}, ${status}`);
        if (i === currentQuestionIndex) seg.setAttribute("aria-current", "step");
        else seg.removeAttribute("aria-current");
    });
}

/* =========================
   QUESTION RENDERING
========================= */

function renderQuestion() {
    const q = questions[currentQuestionIndex];
    const area = document.getElementById("taskArea");
    area.innerHTML = "";

    document.getElementById("currentQuestion").textContent = currentQuestionIndex + 1;
    document.getElementById("questionInstruction").textContent = q.instruction;

    const box = document.getElementById("questionBox");
    box.innerHTML = "";
    const meta = document.createElement("div");
    meta.className = "question-meta";
    const title = document.createElement("span");
    title.className = "question-title";
    title.textContent = q.title;
    const level = document.createElement("span");
    level.className = "level level-" + q.level;
    level.textContent = LEVEL_LABEL[q.level];
    const type = document.createElement("span");
    type.className = "type-pill";
    type.textContent = TYPE_LABEL[q.type];
    meta.append(title, level, type);
    const prompt = document.createElement("div");
    prompt.className = "question-prompt";
    prompt.textContent = q.prompt;
    box.append(meta, prompt);

    if (q.type === "match") renderMatchBoard(q, area);
    else renderOptions(q, area);

    resetFeedback();
    if (questionResults[currentQuestionIndex] !== null) showFeedback(true);

    refreshQuestion();
    updateNavigationButtons();
    updateProgressStrip();
    requestAnimationFrame(refreshQuestion);
}

/* ----- option cards (mcq and multi) ----- */

function renderOptions(q, area) {
    const list = document.createElement("div");
    list.className = "opt-list" + (q.grid ? " grid" : "");
    list.id = "optList";
    list.setAttribute("role", q.type === "mcq" ? "radiogroup" : "group");
    list.setAttribute("aria-label", q.type === "mcq" ? "Choose one option" : "Select all that apply");

    q.options.forEach((text, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "opt";
        btn.dataset.index = i;
        btn.setAttribute("role", q.type === "mcq" ? "radio" : "checkbox");
        const mark = document.createElement("span");
        mark.className = q.type === "mcq" ? "opt-key" : "opt-box";
        mark.setAttribute("aria-hidden", "true");
        if (q.type === "mcq") mark.textContent = String.fromCharCode(65 + i);
        const label = document.createElement("span");
        label.className = "opt-text";
        label.innerHTML = text;
        btn.append(mark, label);
        btn.addEventListener("click", () => onOptionClick(i));
        list.appendChild(btn);
    });
    area.appendChild(list);

    if (q.type === "multi") {
        const legend = document.createElement("p");
        legend.className = "opt-legend";
        legend.id = "optLegend";
        legend.textContent = "There can be more than one correct option. Select every one that applies.";
        area.appendChild(legend);
    }
}

function onOptionClick(i) {
    const q = questions[currentQuestionIndex];
    if (q.type === "mcq") {
        answers[currentQuestionIndex] = i;
    } else {
        const set = answers[currentQuestionIndex];
        if (set.has(i)) set.delete(i); else set.add(i);
    }
    onAnswerChanged();
}

/* ----- match board ----- */

function renderMatchBoard(q, area) {
    const board = document.createElement("div");
    board.className = "match-board";
    board.id = "matchBoard";

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "match-lines");
    svg.setAttribute("aria-hidden", "true");
    svg.id = "matchLines";

    const cols = document.createElement("div");
    cols.className = "match-cols";

    const leftCol = document.createElement("div");
    leftCol.className = "match-col";
    q.left.forEach((item, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "match-item match-left";
        btn.dataset.index = i;
        const leftLabel = document.createElement("span");
        leftLabel.className = "match-label";
        leftLabel.innerHTML = item.text;
        btn.appendChild(leftLabel);
        btn.addEventListener("click", () => onLeftClick(i));
        leftCol.appendChild(btn);
    });

    const gap = document.createElement("div");
    gap.className = "match-gap";

    const rightCol = document.createElement("div");
    rightCol.className = "match-col";
    q.right.forEach((text, j) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "match-item match-right";
        btn.dataset.index = j;
        const label = document.createElement("span");
        label.className = "match-label";
        label.innerHTML = text;
        const dots = document.createElement("span");
        dots.className = "match-dots";
        btn.append(label, dots);
        btn.addEventListener("click", () => onRightClick(j));
        rightCol.appendChild(btn);
    });

    cols.append(leftCol, gap, rightCol);
    board.append(svg, cols);

    const tools = document.createElement("div");
    tools.className = "match-tools";
    const hint = document.createElement("span");
    hint.id = "matchHint";
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "link-button";
    clear.textContent = "Clear matches";
    clear.addEventListener("click", clearMatches);
    tools.append(hint, clear);

    area.append(board, tools);
}

function onLeftClick(i) {
    activeLeft = activeLeft === i ? null : i;
    refreshQuestion();
}

function onRightClick(j) {
    const q = questions[currentQuestionIndex];
    const sel = answers[currentQuestionIndex];
    if (activeLeft === null) {
        document.getElementById("matchHint").textContent = "Click an item on the left first, then its match on the right.";
        return;
    }
    if (!q.reuse) {
        sel.forEach((v, k) => { if (v === j && k !== activeLeft) sel[k] = null; });
    }
    sel[activeLeft] = j;
    activeLeft = null;
    onAnswerChanged();
}

function clearMatches() {
    answers[currentQuestionIndex] = questions[currentQuestionIndex].left.map(() => null);
    activeLeft = null;
    onAnswerChanged();
}

/* ----- shared change handling and drawing ----- */

function onAnswerChanged() {
    // Changing an answer after checking clears the old result so it can be checked again.
    if (questionResults[currentQuestionIndex] !== null) {
        questionResults[currentQuestionIndex] = null;
        resetFeedback();
        updateProgressStrip();
    }
    refreshQuestion();
}

function refreshQuestion() {
    const q = questions[currentQuestionIndex];
    if (q.type === "match") refreshMatch();
    else refreshOptions();
}

function refreshOptions() {
    const q = questions[currentQuestionIndex];
    const list = document.getElementById("optList");
    if (!list) return;
    const checked = questionResults[currentQuestionIndex] !== null;
    const ans = answers[currentQuestionIndex];
    const k = key[currentQuestionIndex];

    list.querySelectorAll(".opt").forEach((btn, i) => {
        const selected = q.type === "mcq" ? ans === i : ans.has(i);
        const isRight = q.type === "mcq" ? k === i : k.has(i);
        btn.classList.toggle("is-selected", selected && !checked);
        btn.classList.toggle("is-correct", checked && selected && isRight || (checked && q.type === "mcq" && isRight));
        btn.classList.toggle("is-wrong", checked && selected && !isRight);
        btn.classList.toggle("is-missed", checked && q.type === "multi" && !selected && isRight);
        btn.setAttribute("aria-checked", selected ? "true" : "false");
    });

    const status = document.getElementById("selectionStatus");
    if (q.type === "mcq") {
        status.textContent = ans === null ? "Choose one option" : `Option ${String.fromCharCode(65 + ans)} selected`;
    } else {
        status.textContent = `${ans.size} option${ans.size === 1 ? "" : "s"} selected`;
    }
}

function refreshMatch() {
    const board = document.getElementById("matchBoard");
    if (!board) return;
    const q = questions[currentQuestionIndex];
    const sel = answers[currentQuestionIndex];
    const k = key[currentQuestionIndex];
    const checked = questionResults[currentQuestionIndex] !== null;
    const lefts = [...board.querySelectorAll(".match-left")];
    const rights = [...board.querySelectorAll(".match-right")];

    lefts.forEach((btn, i) => {
        const matched = sel[i] !== null;
        btn.classList.toggle("is-active", activeLeft === i);
        btn.classList.toggle("is-matched", matched);
        btn.classList.toggle("is-correct", checked && matched && sel[i] === k[i]);
        btn.classList.toggle("is-wrong", checked && matched && sel[i] !== k[i]);
        btn.style.setProperty("--c", LINE_COLORS[i % LINE_COLORS.length]);
        btn.setAttribute("aria-pressed", activeLeft === i ? "true" : "false");
        btn.setAttribute("aria-label", plain(q.left[i].text) + (matched ? ", matched with " + plain(q.right[sel[i]]) : ", not matched yet"));
    });

    rights.forEach((btn, j) => {
        const dots = btn.querySelector(".match-dots");
        dots.innerHTML = "";
        sel.forEach((v, i) => {
            if (v === j) {
                const dot = document.createElement("i");
                dot.style.background = LINE_COLORS[i % LINE_COLORS.length];
                dots.appendChild(dot);
            }
        });
        btn.classList.toggle("is-used", sel.includes(j));
    });

    drawLines(board, lefts, rights, sel, k, checked);

    const done = sel.filter(v => v !== null).length;
    const status = document.getElementById("selectionStatus");
    status.textContent = activeLeft !== null
        ? `Selected "${plain(q.left[activeLeft].text)}". Now click its match on the right.`
        : `${done} of ${q.left.length} matched`;
    const hint = document.getElementById("matchHint");
    if (hint) hint.textContent = "Click an item on the left, then its match on the right. Click a left item again to change its match.";
}

function drawLines(board, lefts, rights, sel, k, checked) {
    const svg = document.getElementById("matchLines");
    const b = board.getBoundingClientRect();
    svg.setAttribute("width", b.width);
    svg.setAttribute("height", b.height);
    svg.innerHTML = "";

    // spread the end points when several lines land on the same right item
    const seen = {};
    const counts = {};
    sel.forEach(v => { if (v !== null) counts[v] = (counts[v] || 0) + 1; });

    sel.forEach((j, i) => {
        if (j === null) return;
        const lb = lefts[i].getBoundingClientRect();
        const rb = rights[j].getBoundingClientRect();
        const n = seen[j] = (seen[j] === undefined ? 0 : seen[j] + 1);
        const spread = (n - (counts[j] - 1) / 2) * 6;
        const x1 = lb.right - b.left, y1 = lb.top + lb.height / 2 - b.top;
        const x2 = rb.left - b.left,  y2 = rb.top + rb.height / 2 - b.top + spread;
        const mid = (x1 + x2) / 2;
        const ok = checked && j === k[i];
        const bad = checked && !ok;
        const color = ok ? "#2e9d5b" : bad ? "#d6455a" : LINE_COLORS[i % LINE_COLORS.length];

        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`);
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", color);
        path.setAttribute("stroke-width", "3");
        path.setAttribute("stroke-linecap", "round");
        if (bad) path.setAttribute("stroke-dasharray", "6 5");
        svg.appendChild(path);

        [[x1, y1], [x2, y2]].forEach(([cx, cy]) => {
            const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            c.setAttribute("cx", cx); c.setAttribute("cy", cy); c.setAttribute("r", 4.5);
            c.setAttribute("fill", color);
            svg.appendChild(c);
        });
    });
}

window.addEventListener("resize", () => requestAnimationFrame(refreshQuestion));

/* =========================
   CHECKING
========================= */

function checkAnswer() {
    const q = questions[currentQuestionIndex];
    const ans = answers[currentQuestionIndex];
    const k = key[currentQuestionIndex];
    const feedback = document.getElementById("feedback");
    let ok;

    if (q.type === "match") {
        if (ans.some(v => v === null)) {
            feedback.className = "feedback show wrong";
            feedback.innerHTML = "<strong>Match every item on the left first.</strong><br>Click an item on the left, then its match on the right, then check again.";
            return;
        }
        ok = ans.every((v, i) => v === k[i]);
    } else if (q.type === "mcq") {
        if (ans === null) {
            feedback.className = "feedback show wrong";
            feedback.innerHTML = "<strong>Choose an option first.</strong><br>Pick the option you think is correct, then check again.";
            return;
        }
        ok = ans === k;
    } else {
        if (ans.size === 0) {
            feedback.className = "feedback show wrong";
            feedback.innerHTML = "<strong>Select at least one option first.</strong><br>Pick every option that applies, then check again.";
            return;
        }
        ok = sameSet(ans, k);
    }

    questionResults[currentQuestionIndex] = ok;
    showFeedback(false);
    updateProgressStrip();
    refreshQuestion();
}

function showFeedback(isSaved) {
    const q = questions[currentQuestionIndex];
    const feedback = document.getElementById("feedback");
    const explain = document.getElementById("explainBox");
    const ok = questionResults[currentQuestionIndex] === true;
    const ans = answers[currentQuestionIndex];
    const k = key[currentQuestionIndex];

    feedback.className = ok ? "feedback show correct" : "feedback show wrong";
    if (ok) {
        feedback.innerHTML = isSaved
            ? "<strong>🎉 Correct!</strong><br>You answered this question correctly."
            : "<strong>🎉 Correct!</strong><br>" + (q.type === "match" ? "Every match is right." : q.type === "mcq" ? "That is the correct option." : "You selected exactly the right options.");
    } else if (q.type === "match") {
        const wrong = ans.filter((v, i) => v !== k[i]).length;
        feedback.innerHTML = `<strong>❌ Not quite.</strong><br>${wrong} of ${q.left.length} matches are wrong (shown as red dashed lines). Read the correct matches below, then change your matches to try again.`;
    } else if (q.type === "mcq") {
        feedback.innerHTML = "<strong>❌ Not quite.</strong><br>The correct option is shown in green. Read the explanation below, then try again.";
    } else {
        feedback.innerHTML = "<strong>❌ Not quite.</strong><br>Green options are correct. Red dashed options should not be selected, and green dashed options are ones you missed. Read the explanation below, then try again.";
    }

    let html = "<strong>Why:</strong> " + q.explain;
    if (!ok && q.type === "match") {
        html += '<div class="answer-key"><strong>Correct matches</strong><ul>' +
            q.left.map(l => `<li><span>${l.text}</span><span class="key-arrow">→</span><span>${l.answer}</span></li>`).join("") +
            "</ul></div>";
    }
    explain.className = "explain-box show";
    explain.innerHTML = html;
}

function resetFeedback() {
    const feedback = document.getElementById("feedback");
    const explain = document.getElementById("explainBox");
    feedback.className = "feedback";
    feedback.innerHTML = "";
    explain.className = "explain-box";
    explain.innerHTML = "";
}

/* =========================
   NAVIGATION & FINISH
========================= */

function nextQuestion() {
    if (currentQuestionIndex < questions.length - 1) {
        currentQuestionIndex++;
        activeLeft = null;
        renderQuestion();
    }
}

function previousQuestion() {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        activeLeft = null;
        renderQuestion();
    }
}

function updateNavigationButtons() {
    const previousButton = document.getElementById("previousButton");
    const nextButton = document.getElementById("nextButton");
    previousButton.disabled = currentQuestionIndex === 0;

    if (currentQuestionIndex === questions.length - 1) {
        nextButton.textContent = "Finish Task ✓";
        nextButton.onclick = finishTask;
    } else {
        nextButton.textContent = "Next →";
        nextButton.onclick = nextQuestion;
    }
}

function finishTask() {
    const score = questionResults.filter(r => r === true).length;
    const total = questions.length;
    const taskCard = document.querySelector(".task-card");

    const levelScores = ["easy", "medium", "hard"].map(level => {
        const idx = questions.map((q, i) => q.level === level ? i : -1).filter(i => i !== -1);
        const got = idx.filter(i => questionResults[i] === true).length;
        return `<li><span><span class="level level-${level}">${LEVEL_LABEL[level]}</span></span><span>${got} / ${idx.length}</span></li>`;
    }).join("");

    const recap = questions.map((q, i) => {
        const status = questionResults[i] === true
            ? '<span class="ok">Correct</span>'
            : questionResults[i] === false
                ? '<span class="no">Incorrect</span>'
                : '<span class="no">Not checked</span>';
        return `<li><span>${i + 1}. ${q.title}</span>${status}</li>`;
    }).join("");

    taskCard.innerHTML = `
        <div class="final-score">
            <div class="score-icon">🎉</div>
            <h2>Task Completed!</h2>
            <p>You completed all ${total} ${PAGE.name} challenges.</p>
            <div class="score-circle">${score}/${total}</div>
            <ul class="recap">${levelScores}</ul>
            <ul class="recap">${recap}</ul>
            <p class="score-message">
                ${score === total
                    ? PAGE.all
                    : score >= Math.ceil(total * 0.7)
                    ? PAGE.good
                    : PAGE.low
                }
            </p>
            <button onclick="restartQuiz()">Try Again</button>
        </div>
    `;
}

function restartQuiz() {
    location.reload();
}

document.addEventListener("DOMContentLoaded", function () {
    document.getElementById("totalQuestions").textContent = questions.length;
    renderPractice();
    buildProgressStrip();
    renderQuestion();
});
