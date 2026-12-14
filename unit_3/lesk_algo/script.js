/* =========================
   VISUALS: bracketed parse trees and dependency arc diagrams (SVG)
   treeSvg("(S (NP (N dogs)) (VP (V bark)))", {pick:true, label:"..."})
   depSvg({words:[...], arcs:[[head, dependent, "label", hot?], ...], root: index}, {pick:true})
   With {pick:true} nodes/words become clickable (data-key attributes).
========================= */

function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

function parseBracket(str) {
    const toks = str.match(/\(|\)|[^\s()]+/g);
    let i = 0;
    function node() {
        i++;                                   // "("
        const label = toks[i++];
        const kids = [];
        while (toks[i] !== ")") {
            if (toks[i] === "(") kids.push(node());
            else kids.push({ word: toks[i++] });
        }
        i++;                                   // ")"
        return { label, kids };
    }
    return node();
}

function treeSvg(bracket, opts) {
    opts = opts || {};
    const root = parseBracket(bracket);
    const LH = 56, TOP = 26;
    const words = [];
    let maxD = 0;

    (function walk(n, d) {
        if (n.word !== undefined) { n.leafIndex = words.length; words.push(n); return; }
        n.depth = d; maxD = Math.max(maxD, d);
        n.kids.forEach(k => { if (k.word !== undefined) k.parentLen = n.label.length; walk(k, d + 1); });
    })(root, 0);

    // horizontal positions of the words
    let cursor = 0;
    words.forEach(w => {
        w.w = Math.max(58, w.word.length * 11 + 26, (w.parentLen || 0) * 11 + 34);
        w.x = cursor + w.w / 2;
        cursor += w.w + 8;
    });
    const W = cursor;
    const wordY = TOP + (maxD + 1) * LH;
    const H = wordY + 26;

    (function place(n) {
        if (n.word !== undefined) return;
        n.kids.forEach(place);
        const first = n.kids[0], last = n.kids[n.kids.length - 1];
        n.x = (first.x + last.x) / 2;
        n.y = TOP + n.depth * LH;
        n.yield = n.kids.map(k => k.word !== undefined ? k.word : k.yield).join(" ");
    })(root);

    let lines = "", pills = "";
    (function draw(n) {
        if (n.word !== undefined) return;
        n.kids.forEach(k => {
            if (k.word !== undefined) lines += `<line x1="${n.x}" y1="${n.y + 13}" x2="${k.x}" y2="${wordY - 13}"/>`;
            else lines += `<line x1="${n.x}" y1="${n.y + 13}" x2="${k.x}" y2="${k.y - 13}"/>`;
            draw(k);
        });
        const pw = Math.max(38, n.label.length * 11 + 20);
        const key = `${n.label}|${n.yield}`;
        const inner = `<rect class="pill" x="${n.x - pw / 2}" y="${n.y - 13}" width="${pw}" height="26" rx="13"/><text class="nt" x="${n.x}" y="${n.y + 5.5}">${esc(n.label)}</text>`;
        pills += opts.pick
            ? `<g class="tnode" data-key="${esc(key)}" data-label="${esc(n.label)} (${esc(n.yield)})" tabindex="0" role="button" aria-label="${esc(n.label)}: ${esc(n.yield)}">${inner}</g>`
            : inner;
    })(root);

    words.forEach(w => {
        pills += `<rect class="pill-t" x="${w.x - w.w / 2}" y="${wordY - 13}" width="${w.w}" height="26" rx="13"/><text class="tm" x="${w.x}" y="${wordY + 5.5}">${esc(w.word)}</text>`;
    });

    const label = opts.label || "Parse tree: " + words.map(w => w.word).join(" ");
    return `<svg class="tree-svg auto" style="max-width:${Math.round(W)}px" viewBox="0 0 ${Math.round(W)} ${H}" role="img" aria-label="${esc(label)}">${lines}${pills}</svg>`;
}

function depSvg(spec, opts) {
    opts = opts || {};
    const words = spec.words, arcs = spec.arcs || [];
    const root = spec.root;
    

    let cursor = 0;
    const ws = words.map(t => {
        const w = Math.max(54, t.length * 10 + 24);
        const x = cursor + w / 2;
        cursor += w + 6;
        return { t, w, x };
    });
    const W = cursor;

    const hOf = (a) => 26 + 24 * Math.abs(a[0] - a[1]);
    const maxH = arcs.length ? Math.max(...arcs.map(hOf)) : 0;
    const ROOT_LEN = Math.max(46, maxH + 36);        // ROOT label sits above every arc
    const topSpace = ROOT_LEN + 34;
    const baseY = topSpace + 30;
    const H = baseY + 26;
    const y0 = baseY - 14;                     // top edge of the word pills

    // spread the start points of arcs that leave the same head
    const offsets = {};
    ["L", "R"].forEach(side => {
        const byHead = {};
        arcs.forEach((a, i) => {
            const goesRight = a[1] > a[0];
            if ((side === "R") !== goesRight) return;
            (byHead[a[0]] = byHead[a[0]] || []).push(i);
        });
        Object.values(byHead).forEach(list => {
            list.sort((p, q) => Math.abs(arcs[p][0] - arcs[p][1]) - Math.abs(arcs[q][0] - arcs[q][1]));
            list.forEach((idx, k) => { offsets[idx] = (side === "R" ? 1 : -1) * (6 + 12 * k); });
        });
    });

    let svg = "";
    arcs.forEach((a, i) => {
        const [h, d, lab, hot] = a;
        const x1 = ws[h].x + (offsets[i] || 0), x2 = ws[d].x;
        const H0 = hOf(a);
        const cls = hot ? "dep-arc hot" : "dep-arc";
        const text = hot ? "?" : lab;
        const tw = Math.max(30, text.length * 8 + 12);
        const mid = (x1 + x2) / 2, ty = y0 - H0;
        svg += `<g class="${cls}"><path d="M ${x1} ${y0} C ${x1} ${y0 - H0 * 1.33}, ${x2} ${y0 - H0 * 1.33}, ${x2} ${y0}"/>` +
               `<polygon points="${x2 - 5},${y0 - 9} ${x2 + 5},${y0 - 9} ${x2},${y0}"/>` +
               `<rect x="${mid - tw / 2}" y="${ty - 10}" width="${tw}" height="19" rx="9"/><text x="${mid}" y="${ty + 4}">${esc(text)}</text></g>`;
    });

    if (root !== undefined) {
        const rx = ws[root].x;
        svg += `<g class="dep-arc root"><line x1="${rx}" y1="${y0 - ROOT_LEN}" x2="${rx}" y2="${y0 - 9}"/>` +
               `<polygon points="${rx - 5},${y0 - 9} ${rx + 5},${y0 - 9} ${rx},${y0}"/>` +
               `<rect x="${rx - 25}" y="${y0 - ROOT_LEN - 18}" width="50" height="19" rx="9"/><text x="${rx}" y="${y0 - ROOT_LEN - 4}">ROOT</text></g>`;
    }

    ws.forEach((w, i) => {
        const inner = `<rect class="pill-t" x="${w.x - w.w / 2}" y="${baseY - 14}" width="${w.w}" height="28" rx="14"/><text class="tm" x="${w.x}" y="${baseY + 5.5}">${esc(w.t)}</text>`;
        svg += opts.pick
            ? `<g class="tnode dword" data-key="${i}" data-label="${esc(w.t)}" tabindex="0" role="button" aria-label="${esc(w.t)}">${inner}</g>`
            : inner;
    });

    const label = opts.label || "Dependency diagram: " + words.join(" ");
    return `<svg class="dep-svg auto" style="max-width:${Math.round(W)}px" viewBox="0 0 ${Math.round(W)} ${H}" role="img" aria-label="${esc(label)}">${svg}</svg>`;
}

/* Fill any <div data-tree="..."> or <div data-dep='{...}'> placed in the HTML */
function renderStaticVisuals() {
    document.querySelectorAll("[data-tree]").forEach(el => {
        el.innerHTML = treeSvg(el.dataset.tree, { label: el.getAttribute("aria-label") || undefined });
    });
    document.querySelectorAll("[data-dep]").forEach(el => {
        el.innerHTML = depSvg(JSON.parse(el.dataset.dep), { label: el.getAttribute("aria-label") || undefined });
    });
}

/* =========================
   SUPERVISED & UNSUPERVISED WSD PAGE DATA
   types: mcq, match, bucket, label, type, multi, order
   The Naive Bayes scores were checked in code: 0.6 x 0.5 = 0.3 ; 0.6 x 0.5 x 0.4 = 0.12 ; 0.4 x 0.05 x 0.02 = 0.0004.
========================= */

const PAGE = {
    name: "supervised and unsupervised WSD",
    all:  "Excellent! You know how supervised, unsupervised and bootstrapping WSD work, and you can score a sense with Naive Bayes.",
    good: "Good job! Review the questions you missed and try again.",
    low:  "Keep practicing! Remember: supervised WSD learns from sense-tagged sentences, unsupervised WSD groups contexts without labels, and Naive Bayes multiplies the prior by each word's probability."
};

const probTable = (rows, cols) =>
    '<div class="gloss-box"><table class="prob-table"><tr>' + cols.map(c => '<th>' + c + '</th>').join("") + '</tr>' +
    rows.map(r => '<tr>' + r.map((c, i) => '<td' + (i ? ' class="num"' : '') + '>' + c + '</td>').join("") + '</tr>').join("") + '</table></div>';

/* Warm-up (click to select) */
const practice = {
    words: ["She", "caught", "a", "huge", "bass", "near", "the", "lake"],
    answer: [3, 5],
    correctHtml: "<strong>huge</strong> is the word just before <em>bass</em> (position −1) and <strong>near</strong> is the word just after it (position +1). Words at fixed positions are called collocational features.",
    wrongHtml: "Look at the two words directly next to <em>bass</em>: one on its left and one on its right.",
    result: {
        label: "Collocational features of bass:",
        items: [{ text: "−1: huge", hot: true }, { text: "+1: near", hot: true }]
    }
};

const questions = [
    /* ---------- EASY ---------- */
    {
        level: "easy",
        type: "mcq",
        title: "Training data",
        instruction: "Choose the one correct option.",
        prompt: "What does a supervised WSD system need for training?",
        options: [
            "Sentences where each target word is tagged with its correct sense",
            "Only a dictionary of glosses",
            "Raw text with no labels at all",
            "A list of stopwords"
        ],
        answer: "Sentences where each target word is tagged with its correct sense",
        explain: "Supervised WSD is classification. It learns from <strong>sense-tagged</strong> examples, for instance from the SemCor corpus, and then predicts the sense of new occurrences."
    },
    {
        level: "easy",
        type: "match",
        title: "Kinds of approach",
        instruction: "Click an approach on the left, then how it works on the right.",
        prompt: "Match each approach to how it works.",
        left: [
            { text: "Supervised",       answer: "Learns from sentences tagged with the correct sense" },
            { text: "Unsupervised",     answer: "Groups contexts together without any sense labels" },
            { text: "Semi-supervised",  answer: "Starts from a few labelled seeds plus lots of raw text" },
            { text: "Knowledge-based",  answer: "Uses a dictionary or WordNet, with no training" }
        ],
        right: [
            "Starts from a few labelled seeds plus lots of raw text",
            "Uses a dictionary or WordNet, with no training",
            "Learns from sentences tagged with the correct sense",
            "Groups contexts together without any sense labels"
        ],
        explain: "The approaches differ in <strong>how much labelled data</strong> they need: a lot (supervised), a few seeds (semi-supervised), none (unsupervised), or none but a dictionary (knowledge-based)."
    },
    {
        level: "easy",
        type: "bucket",
        title: "Two kinds of feature",
        instruction: "Drag each card into the right bucket, or click a card and then a bucket.",
        prompt: "Sort these descriptions into bag-of-words features and collocational features.",
        trayLabel: "Descriptions",
        buckets: ["Bag-of-words feature", "Collocational feature"],
        items: [
            { text: "Any word within 5 positions of the target, order ignored",   bucket: "Bag-of-words feature" },
            { text: "The word immediately to the left of the target",              bucket: "Collocational feature" },
            { text: "The set of context words, with their positions thrown away", bucket: "Bag-of-words feature" },
            { text: "The word two positions after the target",                     bucket: "Collocational feature" },
            { text: "Counts of which context words appear in a window",            bucket: "Bag-of-words feature" },
            { text: "The two words just before the target, as a fixed pair",       bucket: "Collocational feature" }
        ],
        explain: "A <strong>bag-of-words</strong> feature only asks which words occur nearby, and ignores where. A <strong>collocational</strong> feature records which word sits at an exact position, such as the word right before the target."
    },
    {
        level: "easy",
        type: "label",
        title: "Tag the neighbours",
        instruction: "Pick a tag, then click the word it belongs to.",
        prompt: "The target word is \"bass\". Tag its left neighbour (position −1) and its right neighbour (position +1).",
        tokens: ["He", "plays", "bass", "guitar", "in", "a", "band"],
        labels: [
            { id: "left",  text: "word at −1 (left)",  tag: "−1" },
            { id: "right", text: "word at +1 (right)", tag: "+1" }
        ],
        answerLabels: { 1: "left", 3: "right" },
        hint: "Pick a tag, then click a word. Only the two neighbours of \"bass\" need a tag.",
        explain: "The word just before <em>bass</em> is <strong>plays</strong> (−1) and the word just after is <strong>guitar</strong> (+1). A classifier can learn that this pair of neighbours points to the music sense."
    },

    /* ---------- MEDIUM ---------- */
    {
        level: "medium",
        type: "type",
        title: "A Naive Bayes score",
        instruction: "Type a number, then check your answer.",
        prompt: "Naive Bayes scores a sense as P(sense) × P(word | sense). The context word is \"lake\". What is the score of the fish sense?",
        context: probTable([["fish", "0.6", "0.5"], ["music", "0.4", "0.05"]], ["Sense", "P(sense)", "P(lake | sense)"]),
        input: { kind: "number", label: "Score for fish", placeholder: "0.00", tolerance: 0.005 },
        answer: 0.3,
        explain: "Score(fish) = 0.6 × 0.5 = <strong>0.3</strong>. Score(music) = 0.4 × 0.05 = 0.02, so the fish sense wins."
    },
    {
        level: "medium",
        type: "mcq",
        title: "Unsupervised output",
        instruction: "Choose the one correct option.",
        prompt: "An unsupervised WSD method (word sense induction) is run on many sentences containing \"bass\". What does it produce?",
        options: [
            "Groups of similar contexts, which stand for senses but have no names",
            "A list of WordNet senses for bass",
            "The correct sense tag for every sentence",
            "A table of part-of-speech tags"
        ],
        answer: "Groups of similar contexts, which stand for senses but have no names",
        explain: "Without labels, the system can only <strong>cluster</strong> contexts that look alike. Each cluster is treated as one sense, but a person must still decide what it means."
    },
    {
        level: "medium",
        type: "multi",
        title: "Drawbacks of supervised WSD",
        instruction: "Select every correct option.",
        prompt: "Which of these are real drawbacks of supervised WSD?",
        options: [
            "Sense-tagged training data is expensive to create",
            "It cannot use the words around the target",
            "It struggles with senses that never appear in the training data",
            "It needs no training data",
            "A separate model is usually needed for each target word"
        ],
        answers: [
            "Sense-tagged training data is expensive to create",
            "It struggles with senses that never appear in the training data",
            "A separate model is usually needed for each target word"
        ],
        explain: "Supervised WSD is accurate but costly: people must tag thousands of examples, rare senses are missed, and each word needs its own classifier. This is called the <strong>knowledge acquisition bottleneck</strong>."
    },

    /* ---------- HARD ---------- */
    {
        level: "hard",
        type: "type",
        title: "Two context words",
        instruction: "Type a number, then check your answer.",
        prompt: "Now there are two context words, \"lake\" and \"caught\". Naive Bayes multiplies the prior and both probabilities. What is the score of the fish sense?",
        context: probTable([["fish", "0.6", "0.5", "0.4"], ["music", "0.4", "0.05", "0.02"]], ["Sense", "P(sense)", "P(lake | sense)", "P(caught | sense)"]),
        input: { kind: "number", label: "Score for fish", placeholder: "0.000", tolerance: 0.0005, hint: "Type a decimal such as 0.12." },
        answer: 0.12,
        explain: "Score(fish) = 0.6 × 0.5 × 0.4 = <strong>0.12</strong>. Score(music) = 0.4 × 0.05 × 0.02 = 0.0004. The fish sense wins by a very large margin."
    },
    {
        level: "hard",
        type: "order",
        title: "Bootstrapping",
        instruction: "Click the steps in order, first step first.",
        prompt: "Put the steps of Yarowsky-style bootstrapping in order.",
        start: "Start: <b>lots of unlabelled sentences</b>",
        options: [
            "Use the classifier to label more contexts",
            "Label every context that contains a seed",
            "Repeat until no new contexts can be labelled",
            "Start with a few seed examples for each sense",
            "Train a classifier on the newly labelled contexts"
        ],
        correctOrder: [
            "Start with a few seed examples for each sense",
            "Label every context that contains a seed",
            "Train a classifier on the newly labelled contexts",
            "Use the classifier to label more contexts",
            "Repeat until no new contexts can be labelled"
        ],
        explain: "Bootstrapping grows a small labelled set into a large one: <strong>seeds</strong> label a few contexts, a classifier learns from them, labels more, and the loop repeats."
    },
    {
        level: "hard",
        type: "match",
        title: "Key ideas",
        instruction: "Click a term on the left, then its meaning on the right.",
        prompt: "Match each idea to what it says.",
        left: [
            { text: "One sense per collocation", answer: "A fixed pairing such as <b>sea bass</b> almost always signals one sense" },
            { text: "One sense per discourse",   answer: "Within one document, a word usually keeps the same sense" },
            { text: "Seed",                      answer: "A few hand-labelled starting examples" },
            { text: "Sense induction",           answer: "Discovering senses by clustering contexts" }
        ],
        right: [
            "A few hand-labelled starting examples",
            "Discovering senses by clustering contexts",
            "A fixed pairing such as <b>sea bass</b> almost always signals one sense",
            "Within one document, a word usually keeps the same sense"
        ],
        explain: "Yarowsky's two observations make bootstrapping work: a collocation like <em>sea bass</em> points to one sense, and one document rarely mixes senses of the same word. <strong>Sense induction</strong> is the unsupervised version, with no seeds at all."
    }
];

/* =========================
   MIXED QUESTION ENGINE
   Supports four question types:
   match - click an item on the left, then its match on the right (with connecting lines)
   mcq   - choose one option
   multi - select all options that apply
   order - click the steps in the correct order (numbers appear as you click)
   pick  - click a node in a parse tree or a word in a dependency diagram
   bucket - sort cards into labelled buckets (drag and drop, or click a card then a bucket)
   type  - type a number or a short answer
   label - choose a tag, then click the words that carry it (sense tags, semantic roles)
   Any question may also carry a reference box (q.context) shown above the answer area.
   Expects these globals from the data section above:
   practice, questions, PAGE
========================= */

const LEVEL_LABEL = { easy: "Easy", medium: "Medium", hard: "Hard" };
const TYPE_LABEL = { match: "Match the column", mcq: "Multiple choice", multi: "Select all that apply", order: "Put in order", pick: "Click to answer", bucket: "Drag into buckets", type: "Type the answer", label: "Label the words" };
const LINE_COLORS = ["#5b57d9", "#d97a1f", "#1f9d8b", "#c23b8a", "#3a7bd5", "#8a6d1f", "#7a4fd0", "#4a5568", "#b5483a", "#2a8f9d"];
const practiceAnswer = new Set(practice.answer);
let practiceSelection = new Set();

let currentQuestionIndex = 0;
let activeLeft = null;                                   // match: left item waiting for its match
let questionResults = new Array(questions.length).fill(null);

// answers[q]: match -> array (left index -> chosen right index or null); mcq -> index or null; multi -> Set of indexes
let answers = questions.map(q =>
    q.type === "match" ? q.left.map(() => null) : q.type === "mcq" ? null : q.type === "order" ? [] : q.type === "pick" ? null : q.type === "bucket" ? q.items.map(() => null) : q.type === "type" ? "" : q.type === "label" ? {} : new Set()
);
// key[q]: match -> array of correct right indexes; mcq -> correct index; multi -> Set of correct indexes
const key = questions.map(q =>
    q.type === "match" ? q.left.map(l => q.right.indexOf(l.answer))
    : q.type === "mcq" ? q.options.indexOf(q.answer)
    : q.type === "order" ? q.correctOrder.map(t => q.options.indexOf(t))
    : q.type === "pick" ? String(q.answerNode)
    : q.type === "bucket" ? q.items.map(it => q.buckets.indexOf(it.bucket))
    : q.type === "type" ? String(q.answer)
    : q.type === "label" ? q.answerLabels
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

    if (q.context) {
        const ctx = document.createElement("div");
        ctx.className = "q-context";
        ctx.innerHTML = q.context;
        area.appendChild(ctx);
    }

    if (q.type === "match") renderMatchBoard(q, area);
    else if (q.type === "order") renderOrder(q, area);
    else if (q.type === "pick") renderPick(q, area);
    else if (q.type === "bucket") renderBucket(q, area);
    else if (q.type === "type") renderType(q, area);
    else if (q.type === "label") renderLabel(q, area);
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
    list.className = "opt-list" + (q.grid ? " grid" : "") + (q.mono ? " mono" : "");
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

/* ----- click a node / word in a diagram ----- */

function renderPick(q, area) {
    const wrap = document.createElement("div");
    wrap.className = "pick-wrap";
    wrap.id = "pickWrap";
    wrap.innerHTML = q.visual.kind === "tree"
        ? treeSvg(q.visual.tree, { pick: true, label: q.visual.label })
        : depSvg(q.visual, { pick: true, label: q.visual.label });
    area.appendChild(wrap);

    wrap.querySelectorAll("[data-key]").forEach(el => {
        el.addEventListener("click", () => onPickClick(el.dataset.key));
        el.addEventListener("keydown", e => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPickClick(el.dataset.key); }
        });
    });

    const tools = document.createElement("div");
    tools.className = "match-tools";
    const hint = document.createElement("span");
    hint.textContent = q.visual.kind === "tree"
        ? "Click a node (a purple label) in the tree. Click another one to change your answer."
        : "Click a word in the sentence. Click another one to change your answer.";
    tools.appendChild(hint);
    area.appendChild(tools);
}

function onPickClick(k) {
    answers[currentQuestionIndex] = k;
    onAnswerChanged();
}

function refreshPick() {
    const wrap = document.getElementById("pickWrap");
    if (!wrap) return;
    const ans = answers[currentQuestionIndex];
    const k = key[currentQuestionIndex];
    const checked = questionResults[currentQuestionIndex] !== null;
    let chosenLabel = "";
    wrap.querySelectorAll("[data-key]").forEach(el => {
        const selected = el.dataset.key === ans;
        const right = el.dataset.key === k;
        if (selected) chosenLabel = el.dataset.label;
        el.classList.toggle("is-selected", selected && !checked);
        el.classList.toggle("is-correct", checked && right);
        el.classList.toggle("is-wrong", checked && selected && !right);
        el.setAttribute("aria-pressed", selected ? "true" : "false");
    });
    document.getElementById("selectionStatus").textContent = ans === null ? "Click your answer in the diagram" : "Selected: " + chosenLabel;
}

/* ----- sort cards into buckets ----- */

let activeItem = null;

function renderBucket(q, area) {
    activeItem = null;
    const board = document.createElement("div");
    board.className = "bucket-board";
    board.id = "bucketBoard";

    const trayWrap = document.createElement("div");
    const trayLabel = document.createElement("div");
    trayLabel.className = "zone-label";
    trayLabel.textContent = q.trayLabel || "Items to sort";
    const tray = document.createElement("div");
    tray.className = "tray bucket-zone";
    tray.id = "bucketTray";
    tray.dataset.bucket = "-1";
    trayWrap.append(trayLabel, tray);

    const row = document.createElement("div");
    row.className = "bucket-row";
    q.buckets.forEach((name, b) => {
        const box = document.createElement("div");
        box.className = "bucket bucket-zone bucket-c" + (b % 4);
        box.dataset.bucket = b;
        const title = document.createElement("div");
        title.className = "bucket-title";
        title.innerHTML = name;
        const drop = document.createElement("div");
        drop.className = "bucket-drop";
        box.append(title, drop);
        row.appendChild(box);
    });
    board.append(trayWrap, row);
    area.appendChild(board);

    board.querySelectorAll(".bucket-zone").forEach(zone => {
        zone.addEventListener("click", e => {
            if (e.target.closest(".item-card")) return;
            onZoneClick(Number(zone.dataset.bucket));
        });
        zone.addEventListener("dragover", e => { e.preventDefault(); zone.classList.add("drag-over"); });
        zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));
        zone.addEventListener("drop", e => {
            e.preventDefault();
            zone.classList.remove("drag-over");
            const i = Number(e.dataTransfer.getData("text/plain"));
            if (!Number.isNaN(i)) placeItem(i, Number(zone.dataset.bucket));
        });
    });

    const tools = document.createElement("div");
    tools.className = "match-tools";
    const hint = document.createElement("span");
    hint.textContent = "Drag a card into a bucket, or click a card and then click a bucket. Click a card in a bucket to move it again.";
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "link-button";
    clear.textContent = "Reset cards";
    clear.addEventListener("click", () => { answers[currentQuestionIndex] = q.items.map(() => null); activeItem = null; onAnswerChanged(); });
    tools.append(hint, clear);
    area.appendChild(tools);
}

function onItemClick(i) {
    activeItem = activeItem === i ? null : i;
    refreshBucket();
}

function onZoneClick(b) {
    if (activeItem === null) return;
    const i = activeItem;
    activeItem = null;
    placeItem(i, b);
}

function placeItem(i, b) {
    answers[currentQuestionIndex][i] = b < 0 ? null : b;
    onAnswerChanged();
}

function refreshBucket() {
    const q = questions[currentQuestionIndex];
    const board = document.getElementById("bucketBoard");
    if (!board) return;
    const ans = answers[currentQuestionIndex];
    const k = key[currentQuestionIndex];
    const checked = questionResults[currentQuestionIndex] !== null;

    const tray = document.getElementById("bucketTray");
    const drops = board.querySelectorAll(".bucket-drop");
    tray.innerHTML = "";
    drops.forEach(d => { d.innerHTML = ""; });

    q.items.forEach((item, i) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "item-card";
        card.draggable = true;
        card.dataset.index = i;
        card.innerHTML = item.text;
        const placed = ans[i] !== null;
        card.classList.toggle("is-active", activeItem === i);
        card.classList.toggle("is-correct", checked && placed && ans[i] === k[i]);
        card.classList.toggle("is-wrong", checked && placed && ans[i] !== k[i]);
        card.addEventListener("click", () => onItemClick(i));
        card.addEventListener("dragstart", e => { e.dataTransfer.setData("text/plain", String(i)); e.dataTransfer.effectAllowed = "move"; });
        (placed ? drops[ans[i]] : tray).appendChild(card);
    });

    tray.classList.toggle("is-empty", !ans.some(v => v === null));
    const n = ans.filter(v => v !== null).length;
    document.getElementById("selectionStatus").textContent = `${n} of ${q.items.length} cards sorted`;
}

/* ----- type a number or a short answer ----- */

function parseNumber(s) {
    s = String(s).trim().replace(/,/g, "");
    if (/%$/.test(s)) { const p = parseNumber(s.slice(0, -1)); return Number.isNaN(p) ? NaN : p / 100; }
    const m = s.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
    if (m) return Number(m[1]) / Number(m[2]);
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return Number(s);
}

function typeIsCorrect(q, s) {
    if (q.input.kind === "number") {
        const v = parseNumber(s);
        return !Number.isNaN(v) && Math.abs(v - Number(q.answer)) <= (q.input.tolerance || 0);
    }
    const norm = t => String(t).trim().toLowerCase().replace(/\s+/g, " ");
    return (q.accept || [q.answer]).some(a => norm(a) === norm(s));
}

function renderType(q, area) {
    const wrap = document.createElement("div");
    wrap.className = "type-box";
    const label = document.createElement("label");
    label.setAttribute("for", "typeInput");
    label.textContent = q.input.label || "Your answer";
    const row = document.createElement("div");
    row.className = "type-row";
    const input = document.createElement("input");
    input.id = "typeInput";
    input.type = "text";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.inputMode = q.input.kind === "number" ? "decimal" : "text";
    input.placeholder = q.input.placeholder || "";
    input.value = answers[currentQuestionIndex];
    input.addEventListener("input", () => { answers[currentQuestionIndex] = input.value; onAnswerChanged(); });
    input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); checkAnswer(); } });
    row.appendChild(input);
    if (q.input.unit) {
        const unit = document.createElement("span");
        unit.className = "type-unit";
        unit.textContent = q.input.unit;
        row.appendChild(unit);
    }
    wrap.append(label, row);
    area.appendChild(wrap);

    const tools = document.createElement("div");
    tools.className = "match-tools";
    const hint = document.createElement("span");
    hint.textContent = q.input.hint || (q.input.kind === "number" ? "Type a number (a fraction such as 1/5 also works), then check." : "Type your answer, then check.");
    tools.appendChild(hint);
    area.appendChild(tools);
}

function refreshType() {
    const q = questions[currentQuestionIndex];
    const input = document.getElementById("typeInput");
    if (!input) return;
    const checked = questionResults[currentQuestionIndex] !== null;
    input.classList.toggle("is-correct", checked && questionResults[currentQuestionIndex] === true);
    input.classList.toggle("is-wrong", checked && questionResults[currentQuestionIndex] === false);
    const has = answers[currentQuestionIndex].trim() !== "";
    document.getElementById("selectionStatus").textContent = has ? "Answer entered" : "Type your answer";
}

/* ----- label the words ----- */

let activeLabel = null;

function renderLabel(q, area) {
    activeLabel = q.labels[0].id;

    const palette = document.createElement("div");
    palette.className = "palette";
    palette.id = "labelPalette";
    const plabel = document.createElement("span");
    plabel.className = "zone-label";
    plabel.textContent = "Tag:";
    palette.appendChild(plabel);
    q.labels.forEach((l, j) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pal lab-" + (j % 6);
        b.dataset.id = l.id;
        b.innerHTML = l.text;
        b.addEventListener("click", () => { activeLabel = l.id; refreshLabel(); });
        palette.appendChild(b);
    });
    area.appendChild(palette);

    const sent = document.createElement("div");
    sent.className = "label-sentence";
    sent.id = "labelSentence";
    q.tokens.forEach((t, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tok-btn";
        b.dataset.index = i;
        const text = document.createElement("span");
        text.className = "tok-text";
        text.textContent = t;
        const tag = document.createElement("span");
        tag.className = "tok-tag";
        b.append(text, tag);
        b.addEventListener("click", () => onTokenClick(i));
        sent.appendChild(b);
    });
    area.appendChild(sent);

    const tools = document.createElement("div");
    tools.className = "match-tools";
    const hint = document.createElement("span");
    hint.textContent = q.hint || "Pick a tag, then click the words that carry it. Click a tagged word again to remove its tag.";
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "link-button";
    clear.textContent = "Clear tags";
    clear.addEventListener("click", () => { answers[currentQuestionIndex] = {}; onAnswerChanged(); });
    tools.append(hint, clear);
    area.appendChild(tools);
}

function onTokenClick(i) {
    const map = answers[currentQuestionIndex];
    if (map[i] === activeLabel) delete map[i];
    else map[i] = activeLabel;
    onAnswerChanged();
}

function labelsMatch(a, b) {
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every(i => a[i] === b[i]);
}

function refreshLabel() {
    const q = questions[currentQuestionIndex];
    const sent = document.getElementById("labelSentence");
    if (!sent) return;
    const map = answers[currentQuestionIndex];
    const k = key[currentQuestionIndex];
    const checked = questionResults[currentQuestionIndex] !== null;
    const indexOfLabel = id => q.labels.findIndex(l => l.id === id);

    document.querySelectorAll("#labelPalette .pal").forEach(b => b.classList.toggle("is-active", b.dataset.id === activeLabel));

    sent.querySelectorAll(".tok-btn").forEach(btn => {
        const i = Number(btn.dataset.index);
        const got = map[i], want = k[i];
        const tag = btn.querySelector(".tok-tag");
        btn.className = "tok-btn";
        tag.textContent = "";
        if (got) {
            const j = indexOfLabel(got);
            btn.classList.add("has-label", "lab-" + (j % 6));
            tag.textContent = q.labels[j].tag || plain(q.labels[j].text);
        }
        if (checked) {
            if (got && got === want) btn.classList.add("is-correct");
            else if (got) btn.classList.add("is-wrong");
            else if (want) btn.classList.add("is-missed");
        }
    });
    document.getElementById("selectionStatus").textContent = `${Object.keys(map).length} word${Object.keys(map).length === 1 ? "" : "s"} tagged`;
}

/* ----- put in order ----- */

function renderOrder(q, area) {
    if (q.start) {
        const start = document.createElement("div");
        start.className = "order-start";
        start.innerHTML = q.start;
        area.appendChild(start);
    }

    const list = document.createElement("div");
    list.className = "opt-list order-list";
    list.id = "optList";
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", "Click the steps in order");

    q.options.forEach((text, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "opt";
        btn.dataset.index = i;
        const mark = document.createElement("span");
        mark.className = "opt-key";
        mark.setAttribute("aria-hidden", "true");
        const label = document.createElement("span");
        label.className = "opt-text";
        label.innerHTML = text;
        btn.append(mark, label);
        btn.addEventListener("click", () => onOrderClick(i));
        list.appendChild(btn);
    });
    area.appendChild(list);

    const tools = document.createElement("div");
    tools.className = "match-tools";
    const hint = document.createElement("span");
    hint.id = "orderHint";
    hint.textContent = "Click the steps in order, first step first. Click a numbered step again to remove it.";
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "link-button";
    clear.textContent = "Reset order";
    clear.addEventListener("click", clearOrder);
    tools.append(hint, clear);
    area.appendChild(tools);
}

function onOrderClick(i) {
    const seq = answers[currentQuestionIndex];
    const pos = seq.indexOf(i);
    if (pos === -1) seq.push(i);
    else seq.splice(pos, 1);
    onAnswerChanged();
}

function clearOrder() {
    answers[currentQuestionIndex] = [];
    onAnswerChanged();
}

function refreshOrder() {
    const q = questions[currentQuestionIndex];
    const list = document.getElementById("optList");
    if (!list) return;
    const seq = answers[currentQuestionIndex];
    const k = key[currentQuestionIndex];
    const checked = questionResults[currentQuestionIndex] !== null;

    list.querySelectorAll(".opt").forEach((btn, i) => {
        const pos = seq.indexOf(i);
        const placed = pos !== -1;
        const right = placed && k[pos] === i;
        btn.querySelector(".opt-key").textContent = placed ? pos + 1 : "";
        btn.classList.toggle("is-selected", placed && !checked);
        btn.classList.toggle("is-correct", checked && right);
        btn.classList.toggle("is-wrong", checked && placed && !right);
        btn.setAttribute("aria-label", plain(q.options[i]) + (placed ? ", step " + (pos + 1) : ", not placed yet"));
    });

    document.getElementById("selectionStatus").textContent = `${seq.length} of ${q.options.length} steps placed`;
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
    else if (q.type === "order") refreshOrder();
    else if (q.type === "pick") refreshPick();
    else if (q.type === "bucket") refreshBucket();
    else if (q.type === "type") refreshType();
    else if (q.type === "label") refreshLabel();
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
    } else if (q.type === "bucket") {
        if (ans.some(v => v === null)) {
            feedback.className = "feedback show wrong";
            feedback.innerHTML = "<strong>Sort every card first.</strong><br>Drag each card into a bucket, then check again.";
            return;
        }
        ok = ans.every((v, i) => v === k[i]);
    } else if (q.type === "type") {
        if (ans.trim() === "") {
            feedback.className = "feedback show wrong";
            feedback.innerHTML = "<strong>Type an answer first.</strong><br>Enter your answer in the box, then check again.";
            return;
        }
        ok = typeIsCorrect(q, ans);
    } else if (q.type === "label") {
        if (Object.keys(ans).length === 0) {
            feedback.className = "feedback show wrong";
            feedback.innerHTML = "<strong>Tag at least one word first.</strong><br>Pick a tag, click the words, then check again.";
            return;
        }
        ok = labelsMatch(ans, k);
    } else if (q.type === "pick") {
        if (ans === null) {
            feedback.className = "feedback show wrong";
            feedback.innerHTML = "<strong>Click an answer first.</strong><br>Click your answer in the diagram, then check again.";
            return;
        }
        ok = ans === k;
    } else if (q.type === "order") {
        if (ans.length < q.options.length) {
            feedback.className = "feedback show wrong";
            feedback.innerHTML = "<strong>Place every step first.</strong><br>Click all the steps in order, then check again.";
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
            : "<strong>🎉 Correct!</strong><br>" + (q.type === "match" ? "Every match is right." : q.type === "order" ? "Every step is in the right place." : q.type === "pick" ? "You clicked the right spot." : q.type === "bucket" ? "Every card is in the right bucket." : q.type === "type" ? "That is the right answer." : q.type === "label" ? "Every word is tagged correctly." : q.type === "mcq" ? "That is the correct option." : "You selected exactly the right options.");
    } else if (q.type === "match") {
        const wrong = ans.filter((v, i) => v !== k[i]).length;
        feedback.innerHTML = `<strong>❌ Not quite.</strong><br>${wrong} of ${q.left.length} matches are wrong (shown as red dashed lines). Read the correct matches below, then change your matches to try again.`;
    } else if (q.type === "bucket") {
        const wrong = ans.filter((v, i) => v !== k[i]).length;
        feedback.innerHTML = `<strong>❌ Not quite.</strong><br>${wrong} of ${q.items.length} cards are in the wrong bucket (red dashed). Read the correct sorting below, then move the cards and try again.`;
    } else if (q.type === "type") {
        feedback.innerHTML = "<strong>❌ Not quite.</strong><br>That is not the expected answer. Read the explanation below, then change your answer and try again.";
    } else if (q.type === "label") {
        feedback.innerHTML = "<strong>❌ Not quite.</strong><br>Green words are tagged correctly, red dashed words have the wrong tag, and green dashed words are ones you missed. Read the correct tags below, then try again.";
    } else if (q.type === "pick") {
        feedback.innerHTML = "<strong>❌ Not quite.</strong><br>Your choice is shown in red and the correct answer in green. Read the explanation below, then click again.";
    } else if (q.type === "order") {
        const wrong = ans.filter((v, i) => v !== k[i]).length;
        feedback.innerHTML = `<strong>❌ Not quite.</strong><br>${wrong} of ${q.options.length} steps are in the wrong place (red dashed). Read the correct order below, then reset and try again.`;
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
    if (!ok && q.type === "bucket") {
        html += '<div class="answer-key"><strong>Correct sorting</strong><ul>' +
            q.buckets.map((name, b) => `<li class="key-block"><b>${name}</b><div>${q.items.filter(it => q.buckets.indexOf(it.bucket) === b).map(it => it.text).join("<br>")}</div></li>`).join("") +
            "</ul></div>";
    }
    if (!ok && q.type === "type") {
        html += `<div class="answer-key"><strong>Correct answer:</strong> <code>${q.answerText || q.answer}</code></div>`;
    }
    if (!ok && q.type === "label") {
        html += '<div class="answer-key"><strong>Correct tags</strong><ul>' +
            Object.keys(k).map(i => `<li><span><b>${q.tokens[i]}</b></span><span class="key-arrow">→</span><span>${q.labels.find(l => l.id === k[i]).text}</span></li>`).join("") +
            "</ul></div>";
    }
    if (!ok && q.type === "order") {
        html += '<div class="answer-key"><strong>Correct order</strong><ol class="key-steps">' +
            q.correctOrder.map((t, i) => `<li><span>${t}</span>${q.rules ? `<span class="key-rule">${q.rules[i]}</span>` : ""}</li>`).join("") +
            "</ol></div>";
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
    if (typeof renderStaticVisuals === "function") renderStaticVisuals();
    renderPractice();
    buildProgressStrip();
    renderQuestion();
});
