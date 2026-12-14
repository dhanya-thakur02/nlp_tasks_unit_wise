/* =========================
   TRY IT YOURSELF
========================= */

function tokenizeText() {

    const input = document
        .getElementById("userSentence")
        .value
        .trim();

    const output = document
        .getElementById("tokenOutput");


    if (input === "") {

        output.innerHTML =
            "Please enter a sentence first.";

        return;
    }


    /* Split words and punctuation */

    const tokens =
        input.match(/\w+|[^\w\s]/g);


    output.innerHTML = `
        <strong>Tokens:</strong>

        <div class="tokens result-tokens">
            ${tokens
                .map(token => `<span>${token}</span>`)
                .join("")}
        </div>
    `;
}


/* =========================
   TOKENIZATION QUESTIONS
========================= */

const questions = [

    {
        sentence:
            "Artificial Intelligence is changing the world!",

        answer: [
            "Artificial",
            "Intelligence",
            "is",
            "changing",
            "the",
            "world",
            "!"
        ]
    },

    {
        sentence:
            "I love Natural Language Processing.",

        answer: [
            "I",
            "love",
            "Natural",
            "Language",
            "Processing",
            "."
        ]
    },

    {
        sentence:
            "Hello, how are you today?",

        answer: [
            "Hello",
            ",",
            "how",
            "are",
            "you",
            "today",
            "?"
        ]
    },

    {
        sentence:
            "NLP helps computers understand human language.",

        answer: [
            "NLP",
            "helps",
            "computers",
            "understand",
            "human",
            "language",
            "."
        ]
    },

    {
        sentence:
            "Machine learning is fun, isn't it?",

        answer: [
            "Machine",
            "learning",
            "is",
            "fun",
            ",",
            "isn",
            "'",
            "t",
            "it",
            "?"
        ]
    }

];


/* =========================
   PROGRESS VARIABLES
========================= */

let currentQuestionIndex = 0;


/* Store student answers */

let studentAnswers =
    new Array(questions.length).fill("");


/*
   Store results:

   null  = not checked
   true  = correct
   false = incorrect
*/

let questionResults =
    new Array(questions.length).fill(null);


/* =========================
   COPY QUESTION
========================= */

function copyQuestion() {

    const question =
        questions[currentQuestionIndex].sentence;


    navigator.clipboard
        .writeText(question)
        .then(function () {

            const copyButton =
                document.getElementById("copyButton");


            copyButton.textContent =
                "✓ Copied";


            setTimeout(function () {

                copyButton.textContent =
                    "📋 Copy";

            }, 1500);

        })

        .catch(function () {

            alert(
                "Unable to copy automatically. Please copy the sentence manually."
            );

        });

}


/* =========================
   LOAD QUESTION
========================= */

function loadQuestion() {

    const question =
        questions[currentQuestionIndex];


    /* Update question */

    document
        .getElementById("questionBox")
        .textContent =
        `"${question.sentence}"`;


    /* Update question counter */

    const currentQuestion =
        document.getElementById("currentQuestion");


    if (currentQuestion) {

        currentQuestion.textContent =
            currentQuestionIndex + 1;

    }


    /* Load saved student answer */

    document
        .getElementById("studentAnswer")
        .value =
        studentAnswers[currentQuestionIndex];


    /* Reset feedback */

    const feedback =
        document.getElementById("feedback");


    feedback.className =
        "feedback";


    feedback.innerHTML =
        "";


    /* Show previous feedback if already checked */

    if (
        questionResults[currentQuestionIndex] !== null
    ) {

        showSavedFeedback();

    }


    /* Update navigation buttons */

    updateNavigationButtons();

}


/* =========================
   SAVE ANSWER WHILE TYPING
========================= */

function setupAnswerSaving() {

    const answerInput =
        document.getElementById("studentAnswer");


    answerInput.addEventListener(
        "input",
        function () {

            studentAnswers[currentQuestionIndex] =
                this.value;

        }
    );

}


/* =========================
   CHECK ANSWER
========================= */

function checkAnswer() {

    const answerInput =
        document.getElementById("studentAnswer");


    const feedback =
        document.getElementById("feedback");


    const studentAnswer =
        answerInput.value.trim();


    /* Check empty answer */

    if (studentAnswer === "") {

        feedback.className =
            "feedback show wrong";


        feedback.innerHTML =
            "⚠️ Please enter your tokens before checking your answer.";

        return;

    }


    /* Save answer */

    studentAnswers[currentQuestionIndex] =
        studentAnswer;


    /*
       Split the student's answer using commas.

       Example:

       Hello, ,, world, !

       becomes:

       ["Hello", ",", "world", "!"]
    */

    const studentTokens =
        studentAnswer
            .split(",")
            .map(token => token.trim());


    const correctTokens =
        questions[currentQuestionIndex].answer;


    /* Compare student answer */

    const isCorrect =
        studentTokens.length === correctTokens.length &&
        studentTokens.every(
            (token, index) =>
                token === correctTokens[index]
        );


    /* Save result */

    questionResults[currentQuestionIndex] =
        isCorrect;


    /* Show feedback */

    if (isCorrect) {

        feedback.className =
            "feedback show correct";


        feedback.innerHTML = `
            <strong>🎉 Correct!</strong><br>
            Excellent! You identified all the tokens correctly.
        `;

    }

    else {

        feedback.className =
            "feedback show wrong";


        feedback.innerHTML = `
            <strong>❌ Not quite.</strong><br>
            Remember to separate every token using commas and treat punctuation as a separate token.
        `;

    }

}


/* =========================
   SHOW SAVED FEEDBACK
========================= */

function showSavedFeedback() {

    const feedback =
        document.getElementById("feedback");


    if (
        questionResults[currentQuestionIndex] === true
    ) {

        feedback.className =
            "feedback show correct";


        feedback.innerHTML = `
            <strong>🎉 Correct!</strong><br>
            You answered this question correctly.
        `;

    }

    else {

        feedback.className =
            "feedback show wrong";


        feedback.innerHTML = `
            <strong>❌ Incorrect.</strong><br>
            Review the words and punctuation, then try again.
        `;

    }

}


/* =========================
   NEXT QUESTION
========================= */

function nextQuestion() {

    /* Save current answer */

    studentAnswers[currentQuestionIndex] =
        document
            .getElementById("studentAnswer")
            .value;


    /* Move forward */

    if (
        currentQuestionIndex <
        questions.length - 1
    ) {

        currentQuestionIndex++;

        loadQuestion();

    }

}


/* =========================
   PREVIOUS QUESTION
========================= */

function previousQuestion() {

    /* Save current answer */

    studentAnswers[currentQuestionIndex] =
        document
            .getElementById("studentAnswer")
            .value;


    /* Move backward */

    if (currentQuestionIndex > 0) {

        currentQuestionIndex--;

        loadQuestion();

    }

}


/* =========================
   UPDATE NAVIGATION
========================= */

function updateNavigationButtons() {

    const previousButton =
        document.getElementById("previousButton");


    const nextButton =
        document.getElementById("nextButton");


    /* Disable Previous on first question */

    previousButton.disabled =
        currentQuestionIndex === 0;


    /* Last question */

    if (
        currentQuestionIndex ===
        questions.length - 1
    ) {

        nextButton.textContent =
            "Finish Task ✓";


        nextButton.onclick =
            finishTask;

    }

    else {

        nextButton.textContent =
            "Next →";


        nextButton.onclick =
            nextQuestion;

    }

}


/* =========================
   FINISH TASK
========================= */

function finishTask() {

    /*
       Save the current answer
       before calculating score
    */

    studentAnswers[currentQuestionIndex] =
        document
            .getElementById("studentAnswer")
            .value;


    /* Calculate correct answers */

    const score =
        questionResults.filter(
            result => result === true
        ).length;


    const taskCard =
        document.querySelector(".task-card");


    /* Show final result */

    taskCard.innerHTML = `

        <div class="final-score">

            <div class="score-icon">
                🎉
            </div>

            <h2>
                Task Completed!
            </h2>

            <p>
                You have completed all
                ${questions.length}
                tokenization challenges.
            </p>

            <div class="score-circle">
                ${score}/${questions.length}
            </div>

            <p class="score-message">

                ${
                    score === questions.length

                        ? "Excellent! You have mastered the basics of tokenization."

                        : score >= 3

                        ? "Good job! Review the questions you found difficult and try again."

                        : "Keep practicing! Pay close attention to words and punctuation."
                }

            </p>

            <button onclick="restartQuiz()">
                Try Again
            </button>

        </div>

    `;

}


/* =========================
   RESTART QUIZ
========================= */

function restartQuiz() {

    location.reload();

}


/* =========================
   INITIALIZE PAGE
========================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        setupAnswerSaving();

        loadQuestion();

    }
);