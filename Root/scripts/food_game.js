//Properies
const foodProperties = [
    "carbs",
    "protein",
    "fat",
    "sugar",
    "sodium"
];
const comparisonType = ["most", "least"];
//FoodItem Arrays
let shuffledFoodItems = [];
let currentRoundFoodItems = [];
let allFoodItems = [];
//Score
const bestScoreKey = 'GMSBestGameScore';
let currentScore = 0;
//Round Stuff
const maxRounds = 10;
let currentRound = 1;
let correctAnswer = null;
let currentQuestion = null;

//Cosmetic readability thing
function getReadablePropertyString(property) {
    switch (property) {
        case "carbs":
            return "Total Carbohydrates";
        case "protein":
            return "Protein";
        case "fat":
            return "Fat";
        case "sugar":
            return "Added Sugars";
        case "sodium":
            return "Sodium (Salt)";
        default:
            return "Error";
    }
}

//Setter functions
//Randomize properties
function getPropertiesForGame() {
    let propertyString
    /* Select food property (carbs, protein, fat, sugar, sodium) */
    const propertyIndex = Math.floor(Math.random() * foodProperties.length);
    const randomProperty = foodProperties[propertyIndex];

    /* Select comparison (most/least) */
    const comparisonIndex = Math.floor(Math.random() * comparisonType.length);
    const randomComparison = comparisonType[comparisonIndex];

    const readableString = getReadablePropertyString(randomProperty);

    return {
        property: randomProperty,
        comparison: randomComparison,
        readableString: readableString
    };
}


//Load JSON
async function loadFoodItems() {
    try {
        const response = await fetch('scripts/fooditems.json');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const foodItemsArray = await response.json();
        return foodItemsArray;

    } catch (error) {
        console.error("Could not load food items data:", error);
        return [];
    }
}

//Randomize helper
function shuffleFoodItems() {
    let array = [...allFoodItems];
    let currentIndex = array.length;
    let randomIndex;

    while (currentIndex !== 0) {
        randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;

        [array[currentIndex], array[randomIndex]] = [
            array[randomIndex], array[currentIndex]
        ];
    }
    shuffledFoodItems = array;
}

function pick4forRound() {
    if (shuffledFoodItems.length < 4) {
        shuffleFoodItems();
    }

    currentRoundFoodItems = shuffledFoodItems.splice(0, 4);
    return currentRoundFoodItems;
}

function getCorrectAnswer(items, property, comparison) {
    if (items.length === 0) return null;

    const checkMost = comparison === 'most';
    let correctFoodItem = items[0];
    let targetValue = items[0][property];

    for (let i = 1; i < items.length; i++) {
        const currentValue = items[i][property];

        if (checkMost) {
            if (currentValue > targetValue) {
                targetValue = currentValue;
                correctFoodItem = items[i];
            }
        } else {
            if (currentValue < targetValue) {
                targetValue = currentValue;
                correctFoodItem = items[i];
            }
        }
    }
    return correctFoodItem;
}

//Display functions
function updateDisplay() {
    const cscoreEl = document.getElementById('cscore');
    const bscoreEl = document.getElementById('bscore');
    const roundsEl = document.getElementById('rounds');
    const mostleastEl = document.getElementById('mostleast');
    const qualityEl = document.getElementById('quality');

    if (cscoreEl) cscoreEl.textContent = currentScore;
    if (bscoreEl) bscoreEl.textContent = getBestScore();
    if (roundsEl) roundsEl.textContent = `${maxRounds - currentRound + 1}`;
    if (roundsEl) {
        if (currentRound > maxRounds) {
            roundsEl.textContent = `0`;
        } else {
            roundsEl.textContent = `${maxRounds - currentRound}`;
        }
    }

    if (currentQuestion) {
        if (mostleastEl) mostleastEl.textContent = currentQuestion.comparison;
        if (qualityEl) qualityEl.textContent = currentQuestion.readableString;
    }
}

function generateSingleOption(foodItem, clickHandler) {
    const gameScreenDiv = document.getElementById("gamescreen");

    if (!gameScreenDiv) {
        console.error("The 'gamescreen' div was not found.");
        return null;
    }

    const buttonElement = document.createElement("button");

    buttonElement.className = "game-option-card flex flex-col items-center p-2 md:p-4 border gms-border-medium rounded-lg shadow-md w-[45%] sm:w-1/5 lg:w-1/5 hover:bg-[#c9e629]";

    buttonElement.innerHTML = `
        <img src="${foodItem.image}" alt="Image of ${foodItem.name}" 
             class="w-16 h-16 md:w-24 md:h-24 object-cover rounded-3xl mb-2 border gms-border-medium">
        <span class="font-semibold text-center">${foodItem.name}</span>
    `;

    buttonElement.addEventListener('click', () => {
        clickHandler(foodItem);
    });

    gameScreenDiv.appendChild(buttonElement);
}

function updateExtraText(message, isCorrect = false) {
    const extraTextEl = document.getElementById('extraText');
    if (extraTextEl) {
        extraTextEl.innerHTML = `<p class="text-center font-bold p-2 ${isCorrect ? 'text-green-600' : 'text-red-600'}">${message}</p>`;
    }
}


//Score functions
function updateBestScore(newScore) {
    const currentBest = getBestScore();
    if (newScore > currentBest) {
        try {
            localStorage.setItem(bestScoreKey, JSON.stringify(newScore));
            return newScore;
        } catch (e) {
            console.error("Could not save best score:", e);
        }
    }
    return currentBest;
}


function getBestScore() {
    const scoreString = localStorage.getItem(bestScoreKey);
    return scoreString ? JSON.parse(scoreString) : 0;
}


//Game logic functions

function handleGuess(choice) {
    let isCorrect = choice.name === correctAnswer.name;
    let message = "";

    const buttons = document.querySelectorAll('#gamescreen button');
    buttons.forEach(button => button.disabled = true)

    if (isCorrect) {
        currentScore++;
        message = "Correct! You gain a point.";
    } else {
        const readableProp = currentQuestion.readableString;
        const correctValue = correctAnswer[currentQuestion.property];
        const guessValue = choice[currentQuestion.property];
        message = `Incorrect. The ${currentQuestion.comparison} ${readableProp} was ${correctAnswer.name} (${correctValue} units).\n`;
        message += `Your guess, ${choice.name}, had ${guessValue} units.`;
    }

    updateDisplay();
    updateExtraText(message, isCorrect);

    if (currentRound < maxRounds) {
        currentRound++;
        setTimeout(startNewRound, 2000);
    } else {
        setTimeout(endGame, 2000);
    }
}


function startNewRound() {
    const extraTextElement = document.getElementById('extraText');
    if (extraTextElement) {
        extraTextElement.textContent = '';
    }
    currentRoundFoodItems = pick4forRound();

    currentQuestion = getPropertiesForGame();

    correctAnswer = getCorrectAnswer(
        currentRoundFoodItems,
        currentQuestion.property,
        currentQuestion.comparison
    );

    updateDisplay();
    document.getElementById('gamescreen').innerHTML = '';

    currentRoundFoodItems.forEach(item => {
        generateSingleOption(item, handleGuess);
    });
}

function endGame() {
    document.getElementById("gamescreen").innerHTML = '';
    const finalScore = currentScore;
    const bestScore = updateBestScore(finalScore);

    let message = `Game Over! You scored ${finalScore} out of ${maxRounds}.`;
    if (finalScore === maxRounds) {
        message += " Perfect game! 🎉";
    } else if (finalScore === bestScore) {
        message += " New Best Score! 🏆";
    } else {
        message += ` Your Best Score remains ${bestScore}.`;
    }

    updateExtraText(message, finalScore === maxRounds);


    const restartButton = document.createElement('button');
    restartButton.textContent = 'Play Again';
    restartButton.className = 'mt-4 px-4 py-2 font-bold rounded-lg shadow-md cursor-pointer gms-btn-submit border gms-border-medium block mx-auto';
    restartButton.addEventListener('click', () => {
        currentScore = 0;
        currentRound = 1;
        document.getElementById('extraText').innerHTML = '';
        shuffleFoodItems();
        startNewRound();
    });
    document.getElementById('gamescreen').appendChild(restartButton);
}

async function initializeFoodGame() {
    allFoodItems = await loadFoodItems();

    if (allFoodItems.length < 4) {
        console.error("Game cannot start - list must contain at least 4 items.");
        return;
    }

    shuffleFoodItems();
    startNewRound();
}

document.addEventListener('DOMContentLoaded', initializeFoodGame);