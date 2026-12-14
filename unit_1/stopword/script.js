/* =========================
   STOPWORD DATA
========================= */

const stopwords = new Set([
    "a", "an", "and", "are", "as", "at", "be", "been", "being", "but",
    "by", "for", "from", "had", "has", "have", "he", "her", "hers", "him",
    "his", "how", "i", "if", "in", "into", "is", "it", "its", "me", "my",
    "of", "on", "or", "our", "ours", "she", "so", "some", "than", "that",
    "the", "their", "theirs", "them", "there", "these", "they", "this", "those",
    "to", "was", "we", "were", "what", "when", "where", "which", "who", "whom",
    "why", "will", "with", "you", "your", "yours"
]);

const practiceSentence = ["The", "cat", "is", "sitting", "on", "the", "mat"];
let practiceSelection = new Set();

const questions = [
    { sentence: ["The", "student", "is", "reading", "a", "book"], stopwords: [0, 2, 4] },
    { sentence: ["I", "am", "learning", "NLP", "in", "the", "classroom"], stopwords: [0, 1, 4, 5] },
    { sentence: ["The", "model", "is", "trained", "on", "a", "dataset"], stopwords: [0, 2, 4, 5] },
    { sentence: ["We", "are", "working", "with", "natural", "language", "data"], stopwords: [0, 1, 3] },
    { sentence: ["She", "is", "studying", "the", "basics", "of", "NLP"], stopwords: [0, 1, 3, 5] }
];

let currentQuestionIndex = 0;
let studentSelections = new Array(questions.length).fill(null).map(() => new Set());
let questionResults = new Array(questions.length).fill(null);

function createWordChip(word, index, selectionSet, container, type = "task") {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "word-chip";
    chip.textContent = word;
    chip.dataset.index = index;

    if (selectionSet.has(index)) chip.classList.add("selected");

    chip.addEventListener("click", () => {
        if (selectionSet.has(index)) selectionSet.delete(index);
        else selectionSet.add(index);
        chip.classList.toggle("selected", selectionSet.has(index));

        if (type === "task") updateSelectionStatus();
    });

    container.appendChild(chip);
}

/* =========================
   TRY IT YOURSELF
========================= */

function renderPractice() {
    const container = document.getElementById("practiceSentence");
    container.innerHTML = "";
    practiceSelection = new Set();

    practiceSentence.forEach((word, index) => {
        createWordChip(word, index, practiceSelection, container, "practice");
    });
}

function checkPractice() {
    const feedback = document.getElementById("practiceFeedback");
    const result = document.getElementById("practiceResult");
    const correct = new Set(
        practiceSentence
            .map((word, index) => stopwords.has(word.toLowerCase()) ? index : -1)
            .filter(index => index !== -1)
    );

    const selected = [...practiceSelection].sort((a, b) => a - b);
    const expected = [...correct].sort((a, b) => a - b);
    const isCorrect = selected.length === expected.length && selected.every((v, i) => v === expected[i]);

    feedback.className = isCorrect ? "feedback show correct" : "feedback show wrong";
    feedback.innerHTML = isCorrect
        ? `<strong>🎉 Correct!</strong><br>You identified all the stopwords.`
        : `<strong>❌ Not quite.</strong><br>Look again at the common function words in the sentence and try again.`;

    result.className = "practice-result show";
    result.innerHTML = `
        <div class="result-label">After removing the selected stopwords:</div>
        <div class="result-chips">
            ${practiceSentence.filter((_, index) => !correct.has(index)).map(word => `<span class="result-chip">${word}</span>`).join("")}
        </div>
    `;

    const chips = document.querySelectorAll("#practiceSentence .word-chip");
    chips.forEach((chip, index) => {
        chip.classList.remove("correct", "missed", "wrong-selected");
        if (correct.has(index)) {
            chip.classList.add(practiceSelection.has(index) ? "correct" : "missed");
        } else if (practiceSelection.has(index)) {
            chip.classList.add("wrong-selected");
        }
    });
}

/* =========================
   TASK
========================= */

function renderQuestion() {
    const question = questions[currentQuestionIndex];
    const container = document.getElementById("taskWords");
    container.innerHTML = "";

    document.getElementById("questionBox").textContent =
        `"${question.sentence.join(" ")}."`;
    document.getElementById("currentQuestion").textContent = currentQuestionIndex + 1;

    question.sentence.forEach((word, index) => {
        createWordChip(word, index, studentSelections[currentQuestionIndex], container, "task");
    });

    const feedback = document.getElementById("feedback");
    feedback.className = "feedback";
    feedback.innerHTML = "";

    if (questionResults[currentQuestionIndex] !== null) {
        showSavedFeedback();
        markTaskAnswer();
    }

    updateSelectionStatus();
    updateNavigationButtons();
}

function updateSelectionStatus() {
    const count = studentSelections[currentQuestionIndex].size;
    document.getElementById("selectionStatus").textContent =
        `${count} word${count === 1 ? "" : "s"} selected`;
}

function getCorrectSelection() {
    return new Set(questions[currentQuestionIndex].stopwords);
}

function checkAnswer() {
    const selected = studentSelections[currentQuestionIndex];
    const correct = getCorrectSelection();
    const selectedArray = [...selected].sort((a, b) => a - b);
    const correctArray = [...correct].sort((a, b) => a - b);
    const isCorrect = selectedArray.length === correctArray.length &&
        selectedArray.every((value, index) => value === correctArray[index]);

    questionResults[currentQuestionIndex] = isCorrect;

    const feedback = document.getElementById("feedback");
    feedback.className = isCorrect ? "feedback show correct" : "feedback show wrong";
    feedback.innerHTML = isCorrect
        ? `<strong>🎉 Correct!</strong><br>Excellent! You identified all the stopwords in the sentence.`
        : `<strong>❌ Not quite.</strong><br>Some words are missing or selected that should not be selected. Look at the words that mainly serve a grammatical/function role and try again.`;

    markTaskAnswer();
}

function markTaskAnswer() {
    const selected = studentSelections[currentQuestionIndex];
    const correct = getCorrectSelection();
    const chips = document.querySelectorAll("#taskWords .word-chip");

    chips.forEach((chip, index) => {
        chip.classList.remove("correct", "missed", "wrong-selected");
        if (correct.has(index)) {
            chip.classList.add(selected.has(index) ? "correct" : "missed");
        } else if (selected.has(index)) {
            chip.classList.add("wrong-selected");
        }
    });
}

function showSavedFeedback() {
    const feedback = document.getElementById("feedback");
    if (questionResults[currentQuestionIndex] === true) {
        feedback.className = "feedback show correct";
        feedback.innerHTML = `<strong>🎉 Correct!</strong><br>You answered this question correctly.`;
    } else {
        feedback.className = "feedback show wrong";
        feedback.innerHTML = `<strong>❌ Incorrect.</strong><br>Review your selected words and try again.`;
    }
}

function nextQuestion() {
    if (currentQuestionIndex < questions.length - 1) {
        currentQuestionIndex++;
        renderQuestion();
    }
}

function previousQuestion() {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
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
    const score = questionResults.filter(result => result === true).length;
    const taskCard = document.querySelector(".task-card");

    taskCard.innerHTML = `
        <div class="final-score">
            <div class="score-icon">🎉</div>
            <h2>Task Completed!</h2>
            <p>You completed all ${questions.length} stopword identification challenges.</p>
            <div class="score-circle">${score}/${questions.length}</div>
            <p class="score-message">
                ${score === questions.length
                    ? "Excellent! You have mastered the basics of stopword identification."
                    : score >= 3
                    ? "Good job! Review the questions you found difficult and try again."
                    : "Keep practicing! Focus on identifying common function words."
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
    renderPractice();
    renderQuestion();
});
