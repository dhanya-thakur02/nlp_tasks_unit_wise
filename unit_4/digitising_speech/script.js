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
   Click-on-the-diagram helpers for the speech pages.
   spotsSvg("tract", {label})  - side view of the vocal tract
   spotsSvg("vowels", {label}) - simplified vowel chart (3 x 3)
   Each clickable part is <g class="tnode spot" data-key data-label> so the engine's "pick" type can use it.
========================= */

function spotsSvg(name, opts) {
    opts = opts || {};
    const aria = opts.label || "Diagram";
    if (name === "tract") return tractSvg(aria);
    if (name === "spectro") return spectroSvg(aria);
    return vowelsSvg(aria);
}

function spotG(key, label, hit) {
    return '<g class="tnode spot" tabindex="0" role="button" data-key="' + key + '" data-label="' + label + '" aria-label="' + label + '">' + hit + '</g>';
}

function tractSvg(aria) {
    const spots = [
        ["nasal cavity", "nasal cavity", '<path class="hit" d="M150 156 Q205 136 282 150 Q300 160 292 174 Q250 164 214 170 L190 174 Q162 170 150 156 Z"/>'],
        ["lips", "lips", '<ellipse class="hit" cx="146" cy="203" rx="15" ry="26"/>'],
        ["teeth", "teeth", '<rect class="hit" x="164" y="176" width="18" height="60" rx="6"/>'],
        ["alveolar ridge", "alveolar ridge", '<circle class="hit" cx="193" cy="177" r="12"/>'],
        ["hard palate", "hard palate", '<path class="hit" d="M208 166 Q240 154 270 164 L270 178 Q240 170 210 180 Z"/>'],
        ["velum", "velum (soft palate)", '<path class="hit" d="M272 166 Q300 176 310 200 L296 204 Q288 188 272 180 Z"/>'],
        ["tongue", "tongue", '<path class="hit" d="M172 216 Q190 198 222 200 Q262 204 286 226 Q304 244 300 270 L250 262 Q200 252 178 226 Z"/>'],
        ["vocal folds", "vocal folds", '<rect class="hit" x="293" y="276" width="34" height="22" rx="6"/>']
    ];
    /* [text, x, y, anchor, lineFromX, lineFromY, lineToX, lineToY] */
    const labels = [
        ["nasal cavity", 262, 114, "middle", 250, 119, 238, 152],
        ["alveolar ridge", 150, 114, "middle", 160, 119, 190, 170],
        ["hard palate", 318, 148, "start", 316, 144, 262, 164],
        ["velum", 346, 196, "start", 344, 192, 304, 198],
        ["lips", 84, 206, "end", 88, 204, 134, 204],
        ["teeth", 112, 256, "end", 116, 252, 166, 232],
        ["tongue", 238, 292, "middle", 238, 278, 238, 252],
        ["vocal folds", 346, 306, "start", 344, 302, 326, 292]
    ];
    let svg = '<svg class="spot-svg tract-svg" viewBox="0 0 460 340" role="img" aria-label="' + aria + '">';
    /* head and neck */
    svg += '<path class="head" d="M330 30 C260 8 175 30 160 100 C156 118 150 128 140 140 L124 160 Q122 168 134 170 L142 178 L138 196 L138 214 Q134 224 140 234 Q144 252 160 264 L222 292 L290 336 L350 336 L352 250 C400 200 410 110 380 62 C370 40 350 34 330 30 Z"/>';
    /* nasal cavity */
    svg += '<path class="nasal" d="M150 156 Q205 136 282 150 Q300 160 292 174 Q250 164 214 170 L190 174 Q162 170 150 156 Z"/>';
    /* oral cavity */
    svg += '<path class="oral" d="M168 186 L184 186 Q190 172 204 174 Q240 162 272 172 Q300 182 308 214 Q322 228 322 262 L300 276 L180 238 L168 228 Z"/>';
    /* hard palate line and velum */
    svg += '<path class="palate" d="M184 184 Q190 170 204 172 Q240 160 272 170"/>';
    svg += '<path class="velum" d="M272 170 Q300 180 308 214 Q304 218 298 212 Q290 192 272 182 Z"/>';
    /* tongue */
    svg += '<path class="tongue" d="M172 216 Q190 198 222 200 Q262 204 286 226 Q304 244 300 270 L250 262 Q200 252 178 226 Z"/>';
    /* teeth and lips */
    svg += '<rect class="tooth" x="168" y="178" width="9" height="22" rx="3"/><rect class="tooth" x="168" y="212" width="9" height="22" rx="3"/>';
    svg += '<ellipse class="lip" cx="146" cy="190" rx="10" ry="9"/><ellipse class="lip" cx="146" cy="216" rx="10" ry="10"/>';
    /* throat, larynx and vocal folds */
    svg += '<path class="tube" d="M322 262 L322 336 M296 276 L296 336"/>';
    svg += '<path class="fold" d="M296 286 L308 289 L296 293 Z M322 286 L310 289 L322 293 Z"/>';
    /* clickable layer */
    spots.forEach(s => { svg += spotG(s[0], s[1], s[2]); });
    /* labels (shown after checking) */
    labels.forEach(l => {
        svg += '<line class="spot-label leader" x1="' + l[4] + '" y1="' + l[5] + '" x2="' + l[6] + '" y2="' + l[7] + '"/>';
        svg += '<text class="spot-label" x="' + l[1] + '" y="' + l[2] + '" text-anchor="' + l[3] + '">' + l[0] + '</text>';
    });
    svg += '</svg>';
    return svg;
}

function vowelsSvg(aria) {
    const cols = ["front", "central", "back"], rows = ["high", "mid", "low"];
    const sym = { "high-front": "i", "high-central": "ɨ", "high-back": "u", "mid-front": "e", "mid-central": "ə", "mid-back": "o", "low-front": "æ", "low-central": "a", "low-back": "ɑ" };
    const x0 = 120, y0 = 50, w = 100, h = 62;
    let svg = '<svg class="spot-svg vowel-svg" viewBox="0 0 460 280" role="img" aria-label="' + aria + '">';
    svg += '<rect class="vowel-frame" x="' + (x0 - 2) + '" y="' + (y0 - 2) + '" width="' + (3 * w + 4) + '" height="' + (3 * h + 4) + '" rx="14"/>';
    cols.forEach((c, i) => { svg += '<text class="axis" x="' + (x0 + i * w + w / 2) + '" y="36" text-anchor="middle">' + c + '</text>'; });
    rows.forEach((r, j) => { svg += '<text class="axis" x="' + (x0 - 12) + '" y="' + (y0 + j * h + h / 2 + 5) + '" text-anchor="end">' + r + '</text>'; });
    svg += '<text class="axis-note" x="' + (x0 + 1.5 * w) + '" y="' + (y0 + 3 * h + 28) + '" text-anchor="middle">tongue position: front to back, high to low</text>';
    rows.forEach((r, j) => {
        cols.forEach((c, i) => {
            const k = r + "-" + c;
            const cx = x0 + i * w, cy = y0 + j * h;
            const hit = '<rect class="hit" x="' + (cx + 4) + '" y="' + (cy + 4) + '" width="' + (w - 8) + '" height="' + (h - 8) + '" rx="10"/>';
            svg += spotG(k, r + " " + c, hit);
            svg += '<text class="spot-label vowel-sym" x="' + (cx + w / 2) + '" y="' + (cy + h / 2 + 9) + '" text-anchor="middle">' + sym[k] + '</text>';
        });
    });
    svg += '</svg>';
    return svg;
}


/* Schematic wideband spectrogram of the word "sip": /s/ noise, vowel formants, stop closure and burst. */
function spectroSvg(aria) {
    const X0 = 70, Y0 = 20, W = 370, H = 210, BOT = Y0 + H;
    const tx = t => X0 + t * 617;
    const fy = f => BOT - f * 0.02625;
    let svg = '<svg class="spot-svg spectro-svg" viewBox="0 0 540 290" role="img" aria-label="' + aria + '">';
    svg += '<defs><linearGradient id="noiseGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f3a98" stop-opacity=".7"/><stop offset="1" stop-color="#3f3a98" stop-opacity=".12"/></linearGradient></defs>';
    svg += '<rect class="spec-bg" x="' + X0 + '" y="' + Y0 + '" width="' + W + '" height="' + H + '"/>';
    [0, 2, 4, 6, 8].forEach(k => {
        const y = fy(k * 1000);
        svg += '<line class="spec-grid" x1="' + X0 + '" y1="' + y + '" x2="' + (X0 + W) + '" y2="' + y + '"/>';
        svg += '<text class="spec-tick" x="' + (X0 - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + k + '</text>';
    });
    [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].forEach(t => {
        svg += '<text class="spec-tick" x="' + tx(t) + '" y="' + (BOT + 16) + '" text-anchor="middle">' + t.toFixed(1) + '</text>';
    });
    svg += '<text class="spec-axis" x="' + (X0 + W / 2) + '" y="284" text-anchor="middle">Time (s)</text>';
    svg += '<text class="spec-axis" transform="translate(16 ' + (Y0 + H / 2) + ') rotate(-90)" text-anchor="middle">Frequency (kHz)</text>';
    /* fricative noise */
    svg += '<rect x="' + tx(0.03) + '" y="' + Y0 + '" width="' + (tx(0.22) - tx(0.03)) + '" height="' + (fy(3500) - Y0) + '" fill="url(#noiseGrad)"/>';
    let seed = 7;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let i = 0; i < 90; i++) {
        const x = tx(0.03) + rnd() * (tx(0.22) - tx(0.03) - 6), y = Y0 + rnd() * (fy(3500) - Y0 - 3);
        svg += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (3 + rnd() * 5).toFixed(1) + '" height="2" fill="#3f3a98" opacity="' + (0.12 + rnd() * 0.25).toFixed(2) + '"/>';
    }
    /* vowel: striations, formant bands */
    for (let x = tx(0.24); x < tx(0.42); x += 6.2) svg += '<line x1="' + x.toFixed(1) + '" y1="' + fy(4200) + '" x2="' + x.toFixed(1) + '" y2="' + BOT + '" stroke="#3f3a98" stroke-opacity=".13" stroke-width="1.5"/>';
    svg += '<rect x="' + tx(0.24) + '" y="' + (fy(400) - 8) + '" width="' + (tx(0.42) - tx(0.24)) + '" height="16" rx="6" fill="#3f3a98" opacity=".8"/>';
    svg += '<rect x="' + tx(0.24) + '" y="' + (fy(2000) - 8) + '" width="' + (tx(0.42) - tx(0.24)) + '" height="16" rx="6" fill="#3f3a98" opacity=".68"/>';
    svg += '<rect x="' + tx(0.24) + '" y="' + (fy(2800) - 6) + '" width="' + (tx(0.42) - tx(0.24)) + '" height="12" rx="5" fill="#3f3a98" opacity=".48"/>';
    /* burst */
    svg += '<rect x="' + tx(0.52) + '" y="' + fy(6500) + '" width="5" height="' + (BOT - fy(6500)) + '" fill="#3f3a98" opacity=".42"/>';
    /* phoneme strip */
    [["s", 0.125], ["ɪ", 0.33], ["p", 0.47]].forEach(a => { svg += '<text class="spec-phone spot-label" x="' + tx(a[1]) + '" y="' + (BOT + 36) + '" text-anchor="middle">/' + a[0] + '/</text>'; });
    /* clickable regions */
    const hit = (key, label, x, y, w, h) => spotG(key, label, '<rect class="hit" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6"/>');
    svg += hit("fricative noise", "fricative noise", tx(0.03), Y0 + 2, tx(0.22) - tx(0.03), fy(3500) - Y0 - 2);
    svg += hit("F1", "first formant (F1)", tx(0.24), fy(400) - 12, tx(0.42) - tx(0.24), 24);
    svg += hit("F2", "second formant (F2)", tx(0.24), fy(2000) - 12, tx(0.42) - tx(0.24), 24);
    svg += hit("closure gap", "silent closure", tx(0.43), Y0 + 2, tx(0.51) - tx(0.43), H - 4);
    svg += hit("burst", "burst", tx(0.515), Y0 + 2, 16, H - 4);
    /* labels shown after checking */
    const lab = (t, x, y, a) => '<text class="spot-label" x="' + x + '" y="' + y + '" text-anchor="' + a + '">' + t + '</text>';
    const lead = (x1, y1, x2, y2) => '<line class="spot-label leader" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>';
    svg += lab("fricative noise", tx(0.125), Y0 - 6, "middle");
    svg += lab("closure (silence)", tx(0.47), Y0 - 6, "middle");
    svg += lead(tx(0.54) + 4, 60, 452, 60) + lab("burst", 458, 64, "start");
    svg += lead(tx(0.42) + 2, fy(400), 452, fy(400)) + lab("F1", 458, fy(400) + 4, "start");
    svg += lead(tx(0.42) + 2, fy(2000), 452, fy(2000)) + lab("F2", 458, fy(2000) + 4, "start");
    svg += lead(tx(0.42) + 2, fy(2800), 452, fy(2800)) + lab("F3", 458, fy(2800) + 4, "start");
    svg += '</svg>';
    return svg;
}

/* =========================
   DIGITISING SPEECH PAGE DATA
   types: mcq, match, bucket, type, multi, order, label
   Checked: 2^8 = 256; 16000 x 16 = 256,000 bit/s; frames = 1 + floor((16000 - 400) / 160) = 98
========================= */

const PAGE = {
    name: "digitising speech",
    all:  "Excellent! You understand sampling, quantisation, aliasing and framing.",
    good: "Good job! Review the questions you missed and try again.",
    low:  "Keep practicing! Remember: sampling picks points in time (rate at least twice the highest frequency), quantisation rounds each sample to one of 2^bits levels, and framing cuts the signal into short 25 ms pieces."
};

/* Warm-up (click to select) */
const practice = {
    words: ["8 kHz", "16 kHz", "44.1 kHz", "4 kHz"],
    answer: [0, 1],
    correctHtml: "<strong>8 kHz</strong> is used for telephone speech and <strong>16 kHz</strong> is the usual rate for speech recognition. 44.1 kHz is for music (CDs) and 4 kHz is too low for speech.",
    wrongHtml: "Think of telephone speech and speech recognition systems.",
    result: {
        label: "Common sampling rates for speech:",
        items: [{ text: "8 kHz (telephone)", hot: true }, { text: "16 kHz (recognition)", hot: true }]
    }
};

const questions = [
    /* ---------- EASY ---------- */
    {
        level: "easy",
        type: "mcq",
        title: "Analogue to digital",
        instruction: "Choose the one correct option.",
        prompt: "Which two steps turn a continuous speech signal into numbers a computer can store?",
        options: [
            "Sampling and quantisation",
            "Framing and windowing",
            "Filtering and amplifying",
            "Encoding and decoding"
        ],
        answer: "Sampling and quantisation",
        explain: "<strong>Sampling</strong> measures the signal at regular moments in time. <strong>Quantisation</strong> rounds each measurement to one of a fixed set of values. The result is a list of numbers."
    },
    {
        level: "easy",
        type: "match",
        title: "Key terms",
        instruction: "Click a term on the left, then its meaning on the right.",
        prompt: "Match each term to its meaning.",
        left: [
            { text: "Sampling rate",  answer: "How many samples are taken each second (Hz)" },
            { text: "Bit depth",      answer: "How many bits store each sample" },
            { text: "Quantisation",   answer: "Rounding each sample to a fixed level" },
            { text: "Aliasing",       answer: "High frequencies showing up as false low ones" }
        ],
        right: [
            "How loud the sound is",
            "Rounding each sample to a fixed level",
            "How many samples are taken each second (Hz)",
            "High frequencies showing up as false low ones",
            "How many bits store each sample"
        ],
        explain: "The sampling rate controls the <strong>time</strong> detail, and the bit depth controls the <strong>amplitude</strong> detail. Aliasing is what goes wrong when the sampling rate is too low."
    },
    {
        level: "easy",
        type: "bucket",
        title: "Time axis or amplitude axis?",
        instruction: "Drag each card into the right bucket, or click a card and then a bucket.",
        prompt: "Is each action about sampling (time) or quantisation (amplitude)?",
        trayLabel: "Actions",
        buckets: ["Sampling (time)", "Quantisation (amplitude)"],
        items: [
            { text: "Taking 16,000 measurements per second",               bucket: "Sampling (time)" },
            { text: "Rounding each measurement to one of 65,536 levels",   bucket: "Quantisation (amplitude)" },
            { text: "Changing from 16 kHz to 8 kHz",                       bucket: "Sampling (time)" },
            { text: "Changing from 16-bit to 8-bit",                       bucket: "Quantisation (amplitude)" },
            { text: "Measuring the signal every 62.5 microseconds",        bucket: "Sampling (time)" },
            { text: "Storing each value as an integer from -32768 to 32767", bucket: "Quantisation (amplitude)" }
        ],
        explain: "Sampling chops up the <strong>time</strong> axis. Quantisation chops up the <strong>amplitude</strong> axis. A 16 kHz rate means one sample every 1 ÷ 16000 = 62.5 microseconds."
    },
    {
        level: "easy",
        type: "type",
        title: "Quantisation levels",
        instruction: "Type a number, then check your answer.",
        prompt: "How many different amplitude levels can 8-bit quantisation represent? (Levels = 2 to the power of the bits.)",
        input: { kind: "number", label: "Number of levels", placeholder: "0", tolerance: 0 },
        answer: 256,
        explain: "2⁸ = <strong>256</strong> levels. With 16 bits there are 2¹⁶ = 65,536 levels, so the rounding steps are much finer."
    },

    /* ---------- MEDIUM ---------- */
    {
        level: "medium",
        type: "multi",
        title: "Choosing a sampling rate",
        instruction: "Select every sampling rate that is high enough.",
        prompt: "Speech has useful energy up to 4 kHz. By the Nyquist rule (rate at least twice the highest frequency), which sampling rates can capture it?",
        options: ["4 kHz", "6 kHz", "8 kHz", "16 kHz", "44.1 kHz"],
        answers: ["8 kHz", "16 kHz", "44.1 kHz"],
        explain: "The rate must be at least 2 × 4 kHz = <strong>8 kHz</strong>. That is why telephone speech uses 8 kHz. 4 kHz and 6 kHz are below that, so high frequencies would be lost or folded back."
    },
    {
        level: "medium",
        type: "type",
        title: "Bit rate",
        instruction: "Type a number, then check your answer.",
        prompt: "Speech is recorded at 16 kHz with 16 bits per sample, mono. What is the bit rate in kilobits per second? (Bit rate = samples per second × bits per sample.)",
        input: { kind: "number", label: "Bit rate", placeholder: "0", tolerance: 0, unit: "kbps", hint: "16,000 × 16 bits, then divide by 1,000." },
        answer: 256,
        answerText: "256 kbps",
        explain: "16,000 × 16 = 256,000 bits per second = <strong>256 kbps</strong>. Telephone speech (8 kHz, 8 bits) is only 64 kbps."
    },
    {
        level: "medium",
        type: "order",
        title: "The digitising chain",
        instruction: "Click the steps in order, first step first.",
        prompt: "Put the steps of digitising speech in order.",
        start: "Start: <b>speech reaches the microphone</b>",
        options: [
            "Each sample is rounded to a fixed level (quantisation)",
            "A low-pass filter removes frequencies above half the sampling rate",
            "The microphone turns air pressure into an analogue voltage",
            "The voltage is measured at regular time steps (sampling)"
        ],
        correctOrder: [
            "The microphone turns air pressure into an analogue voltage",
            "A low-pass filter removes frequencies above half the sampling rate",
            "The voltage is measured at regular time steps (sampling)",
            "Each sample is rounded to a fixed level (quantisation)"
        ],
        explain: "The <strong>anti-aliasing filter</strong> comes before sampling. Once the signal has been sampled, frequencies that are too high can no longer be removed, because they already look like low ones."
    },

    /* ---------- HARD ---------- */
    {
        level: "hard",
        type: "type",
        title: "How many frames?",
        instruction: "Type a number, then check your answer.",
        prompt: "One second of speech at 16 kHz has 16,000 samples. It is cut into frames of 25 ms (400 samples), moving forward 10 ms (160 samples) each time. How many full frames are there? (Frames = 1 + floor((signal length − frame length) ÷ shift).)",
        input: { kind: "number", label: "Number of frames", placeholder: "0", tolerance: 0 },
        answer: 98,
        explain: "(16,000 − 400) ÷ 160 = 97.5, rounded down to 97. Adding the first frame gives 1 + 97 = <strong>98</strong> frames. Overlapping frames mean neighbouring frames share 15 ms of signal."
    },
    {
        level: "hard",
        type: "mcq",
        title: "Aliasing",
        instruction: "Choose the one correct option.",
        prompt: "A 6 kHz tone is sampled at 8 kHz with no anti-aliasing filter. At what frequency does it appear in the digital signal?",
        options: ["2 kHz", "6 kHz", "14 kHz", "4 kHz"],
        answer: "2 kHz",
        explain: "The Nyquist frequency is 8 ÷ 2 = 4 kHz. A tone above it folds back to <strong>8 − 6 = 2 kHz</strong>. The listener hears a false 2 kHz tone that was never there."
    },
    {
        level: "hard",
        type: "label",
        title: "What changes?",
        instruction: "Pick a tag, then click each change.",
        prompt: "Tag each change with its main effect on the signal.",
        tokens: ["raising the sampling rate", "raising the bit depth", "lowering the sampling rate", "using fewer bits"],
        labels: [
            { id: "hi",   text: "Captures higher frequencies",     tag: "Higher freq" },
            { id: "fine", text: "Finer amplitude steps",           tag: "Finer steps" },
            { id: "lose", text: "Loses high frequencies",          tag: "Loses highs" },
            { id: "coarse", text: "Coarser steps, more noise",     tag: "More noise" }
        ],
        answerLabels: { 0: "hi", 1: "fine", 2: "lose", 3: "coarse" },
        hint: "Sampling rate affects frequency range. Bit depth affects amplitude detail.",
        explain: "<strong>Sampling rate</strong> sets the highest frequency that can be captured (half the rate). <strong>Bit depth</strong> sets how finely the amplitude is measured, so fewer bits mean more quantisation noise."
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
const TYPE_LABEL = { match: "Match the column", mcq: "Multiple choice", multi: "Select all that apply", order: "Put in order", pick: "Click to answer", bucket: "Drag into buckets", type: "Type the answer", label: "Label the words", link: "Link the mentions" };
const LINE_COLORS = ["#5b57d9", "#d97a1f", "#1f9d8b", "#c23b8a", "#3a7bd5", "#8a6d1f", "#7a4fd0", "#4a5568", "#b5483a", "#2a8f9d"];
const practiceAnswer = new Set(practice.answer);
let practiceSelection = new Set();

let currentQuestionIndex = 0;
let activeLeft = null;                                   // match: left item waiting for its match
let questionResults = new Array(questions.length).fill(null);

// answers[q]: match -> array (left index -> chosen right index or null); mcq -> index or null; multi -> Set of indexes
let answers = questions.map(q =>
    q.type === "match" ? q.left.map(() => null) : q.type === "mcq" ? null : q.type === "order" ? [] : q.type === "pick" ? null : q.type === "bucket" ? q.items.map(() => null) : q.type === "type" ? "" : q.type === "label" ? {} : q.type === "link" ? [] : new Set()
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
    : q.type === "link" ? canonChains(q.chains)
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
    else if (q.type === "link") renderLink(q, area);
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
        : q.visual.kind === "spots"
            ? spotsSvg(q.visual.name, { label: q.visual.label })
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
        : q.visual.kind === "spots"
            ? "Click a part of the diagram. Click another one to change your answer. Labels appear after you check."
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
    wrap.classList.toggle("labels-on", checked);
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

/* ----- link the mentions ----- */

let pendingMention = null;

function parseMentions(text) {
    const parts = [], mentions = [];
    let last = 0, m;
    const re = /\{([^}]+)\}/g;
    while ((m = re.exec(text)) !== null) {
        if (m.index > last) parts.push({ text: text.slice(last, m.index) });
        parts.push({ mention: mentions.length, text: m[1] });
        mentions.push(m[1]);
        last = m.index + m[0].length;
    }
    if (last < text.length) parts.push({ text: text.slice(last) });
    return { parts, mentions };
}

function canonChains(chains) {
    return chains.map(c => c.slice().sort((a, b) => a - b)).filter(c => c.length > 1).sort((a, b) => a[0] - b[0]);
}

function chainsFromLinks(q, links) {
    const n = parseMentions(q.text).mentions.length;
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    links.forEach(([a, b]) => { parent[find(a)] = find(b); });
    const groups = {};
    for (let i = 0; i < n; i++) (groups[find(i)] = groups[find(i)] || []).push(i);
    return Object.values(groups);
}

function renderLink(q, area) {
    pendingMention = null;
    const { parts } = parseMentions(q.text);

    const box = document.createElement("div");
    box.className = "link-text";
    box.id = "linkText";
    parts.forEach(p => {
        if (p.mention === undefined) {
            const span = document.createElement("span");
            span.className = "link-plain";
            span.textContent = p.text;
            box.appendChild(span);
        } else {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "tok-btn link-mention";
            b.dataset.index = p.mention;
            const text = document.createElement("span");
            text.className = "tok-text";
            text.textContent = p.text;
            const tag = document.createElement("span");
            tag.className = "tok-tag";
            b.append(text, tag);
            b.addEventListener("click", () => onMentionClick(p.mention));
            box.appendChild(b);
        }
    });
    area.appendChild(box);

    const legend = document.createElement("div");
    legend.className = "chain-legend";
    legend.id = "chainLegend";
    area.appendChild(legend);

    const tools = document.createElement("div");
    tools.className = "match-tools";
    const hint = document.createElement("span");
    hint.textContent = q.hint || "Click one mention, then another mention that refers to the same thing. Mentions that refer to the same thing form a chain.";
    const btns = document.createElement("span");
    const undo = document.createElement("button");
    undo.type = "button";
    undo.className = "link-button";
    undo.id = "undoLink";
    undo.textContent = "Undo last link";
    undo.addEventListener("click", () => { answers[currentQuestionIndex].pop(); pendingMention = null; onAnswerChanged(); });
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "link-button";
    clear.textContent = "Clear links";
    clear.addEventListener("click", () => { answers[currentQuestionIndex] = []; pendingMention = null; onAnswerChanged(); });
    btns.append(undo, " ", clear);
    tools.append(hint, btns);
    area.appendChild(tools);
}

function onMentionClick(i) {
    const q = questions[currentQuestionIndex];
    const links = answers[currentQuestionIndex];
    if (pendingMention === null) pendingMention = i;
    else if (pendingMention === i) pendingMention = null;
    else {
        const chains = chainsFromLinks(q, links);
        const same = chains.some(c => c.includes(pendingMention) && c.includes(i));
        if (!same) links.push([pendingMention, i]);
        pendingMention = null;
    }
    onAnswerChanged();
}

function refreshLink() {
    const q = questions[currentQuestionIndex];
    const box = document.getElementById("linkText");
    if (!box) return;
    const links = answers[currentQuestionIndex];
    const k = key[currentQuestionIndex];
    const checked = questionResults[currentQuestionIndex] !== null;
    const { mentions } = parseMentions(q.text);
    const mine = canonChains(chainsFromLinks(q, links));
    const goldOf = i => k.find(c => c.includes(i)) || [i];
    const mineOf = i => mine.find(c => c.includes(i)) || [i];

    box.querySelectorAll(".link-mention").forEach(btn => {
        const i = Number(btn.dataset.index);
        const ci = mine.findIndex(c => c.includes(i));
        const tag = btn.querySelector(".tok-tag");
        btn.className = "tok-btn link-mention";
        tag.textContent = "";
        if (ci >= 0) {
            btn.classList.add("has-label", "lab-" + (ci % 6));
            tag.textContent = "chain " + (ci + 1);
        }
        if (pendingMention === i) btn.classList.add("is-pending");
        if (checked) {
            const a = mineOf(i), g = goldOf(i);
            const same = a.length === g.length && a.every((v, j) => v === g[j]);
            if (a.length > 1 && same) btn.classList.add("is-correct");
            else if (a.length > 1) btn.classList.add("is-wrong");
            else if (g.length > 1) btn.classList.add("is-missed");
        }
    });

    const legend = document.getElementById("chainLegend");
    legend.innerHTML = mine.map((c, ci) => `<span class="chain-pill lab-${ci % 6}"><b>chain ${ci + 1}</b> ${c.map(i => mentions[i]).join(" · ")}</span>`).join("");
    document.getElementById("undoLink").disabled = links.length === 0;
    document.getElementById("selectionStatus").textContent = pendingMention !== null
        ? `Selected "${mentions[pendingMention]}". Now click a mention it refers to the same thing as.`
        : `${mine.length} chain${mine.length === 1 ? "" : "s"} built`;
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
    else if (q.type === "link") refreshLink();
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
    } else if (q.type === "link") {
        if (ans.length === 0) {
            feedback.className = "feedback show wrong";
            feedback.innerHTML = "<strong>Link at least two mentions first.</strong><br>Click one mention, then another that refers to the same thing, then check again.";
            return;
        }
        ok = JSON.stringify(canonChains(chainsFromLinks(q, ans))) === JSON.stringify(k);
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
            : "<strong>🎉 Correct!</strong><br>" + (q.type === "match" ? "Every match is right." : q.type === "order" ? "Every step is in the right place." : q.type === "pick" ? "You clicked the right spot." : q.type === "bucket" ? "Every card is in the right bucket." : q.type === "type" ? "That is the right answer." : q.type === "label" ? "Every word is tagged correctly." : q.type === "link" ? "Every chain is right." : q.type === "mcq" ? "That is the correct option." : "You selected exactly the right options.");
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
    } else if (q.type === "link") {
        feedback.innerHTML = "<strong>❌ Not quite.</strong><br>Green mentions are in the right chain, red dashed mentions are linked wrongly, and green dashed mentions are ones you left out of their chain. Read the correct chains below, then change your links and try again.";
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
    if (!ok && q.type === "link") {
        const ms = parseMentions(q.text);
        html += '<div class="answer-key"><strong>Correct chains</strong><ul>' +
            k.map(c => `<li><span>${c.map(i => "<b>" + ms.mentions[i] + "</b>").join(" <span class=\"key-arrow\">=</span> ")}</span></li>`).join("") +
            "</ul>" + (ms.mentions.length ? "<div class=\"key-note\">Mentions not listed are on their own.</div>" : "") + "</div>";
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
