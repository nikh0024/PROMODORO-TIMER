const clock = document.getElementById("clock");
const startButton = document.getElementById("start");
const resetButton = document.getElementById("reset");
const progress = document.getElementById("progress");
const statusText = document.getElementById("status");
const modeButtons = document.querySelectorAll("[data-mode]");

const modeNames = [
    "Focus",
    "Short Break",
    "Long Break"
];

let currentMode = 0;
let totalTime = 25 * 60;
let timeLeft = totalTime;
let running = false;
let endTime = 0;
let sessions = 0;
let audioContext;


// Get custom timer duration

function getDuration() {
    const input = document.getElementById("d" + currentMode);
    const minutes = Number(input.value);

    return Math.max(1, Math.min(180, minutes || 25)) * 60;
}


// Update timer display

function updateDisplay() {
    const secondsLeft = Math.ceil(timeLeft);

    const minutes = Math.floor(secondsLeft / 60);
    const seconds = secondsLeft % 60;

    clock.textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");

    document.title = clock.textContent + " | FOCUS";

    progress.value = 1 - timeLeft / totalTime;

    document.getElementById("mode").textContent =
        modeNames[currentMode].toUpperCase();

    document.getElementById("count").textContent =
        sessions + " focus sessions completed";

    if (running) {
        startButton.textContent = "Pause";
    } else if (timeLeft === totalTime) {
        startButton.textContent = "Start";
    } else {
        startButton.textContent = "Resume";
    }

    modeButtons.forEach(button => {
        button.classList.toggle(
            "active",
            Number(button.dataset.mode) === currentMode
        );
    });
}


// Change timer mode

function changeMode(mode) {
    running = false;
    currentMode = mode;

    totalTime = getDuration();
    timeLeft = totalTime;

    updateDisplay();
}


// Enable audio

function enableAudio() {
    try {
        if (!audioContext) {
            audioContext = new AudioContext();
        }

        audioContext.resume();
    } catch (error) {
        console.log("Audio unavailable");
    }
}


// Play completion sound

function playSound() {
    if (!audioContext) return;

    try {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.frequency.value = 660;
        oscillator.type = "sine";

        gain.gain.setValueAtTime(
            0.15,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + 1
        );

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 1);

    } catch (error) {
        console.log("Unable to play sound");
    }
}


// Start timer

function startTimer() {
    enableAudio();

    endTime = Date.now() + timeLeft * 1000;
    running = true;

    updateDisplay();
}


// Timer logic

function tick() {
    if (!running) return;

    timeLeft = Math.max(
        0,
        (endTime - Date.now()) / 1000
    );

    if (timeLeft <= 0) {
        completeSession();
    }

    updateDisplay();
}


// Complete a session

function completeSession() {
    running = false;

    const completedMode = modeNames[currentMode];

    if (currentMode === 0) {
        sessions++;
    }

    playSound();

    let nextMode;

    if (currentMode === 0) {
        nextMode = sessions % 4 === 0 ? 2 : 1;
    } else {
        nextMode = 0;
    }

    changeMode(nextMode);

    statusText.textContent =
        completedMode + " complete! Next: " +
        modeNames[nextMode];

    sendNotification(
        completedMode + " Complete!",
        "Next session: " + modeNames[nextMode]
    );

    if (document.getElementById("auto").checked) {
        startTimer();
    }
}


// Start and pause button

startButton.addEventListener("click", () => {
    if (running) {
        tick();

        if (running) {
            running = false;
        }

        updateDisplay();
    } else {
        startTimer();
    }
});


// Reset button

resetButton.addEventListener("click", () => {
    changeMode(currentMode);
});


// Mode buttons

modeButtons.forEach(button => {
    button.addEventListener("click", () => {
        changeMode(Number(button.dataset.mode));
    });
});


// Notification permission

document.getElementById("notify")
    .addEventListener("click", async () => {

        if (!("Notification" in window)) {
            statusText.textContent =
                "Notifications are not supported.";
            return;
        }

        try {
            const permission =
                await Notification.requestPermission();

            if (permission === "granted") {
                statusText.textContent =
                    "Notifications enabled successfully!";

                sendNotification(
                    "FOCUS",
                    "Your notifications are enabled."
                );
            } else {
                statusText.textContent =
                    "Notification permission denied.";
            }
        } catch (error) {
            statusText.textContent =
                "Try running the website on localhost or HTTPS.";
        }
    });


// Send desktop notification

function sendNotification(title, message) {
    try {
        if (
            "Notification" in window &&
            Notification.permission === "granted"
        ) {
            new Notification(title, {
                body: message
            });
        }
    } catch (error) {
        console.log("Notification unavailable");
    }
}


// Full-screen mode

document.getElementById("screen")
    .addEventListener("click", async () => {

        try {
            if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch (error) {
            statusText.textContent = "Try pressing F11.";
        }
    });


// TV casting display

document.getElementById("cast")
    .addEventListener("click", async () => {

        alert(
            "Open Chrome Menu > Cast, save and share > Cast. " +
            "Select your TV."
        );

        document.body.classList.add("cast");

        try {
            await document.documentElement.requestFullscreen();
        } catch (error) {
            document.body.classList.remove("cast");
        }
    });


// Exit casting mode

document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) {
        document.body.classList.remove("cast");
    }
});


// Custom timer settings

for (let i = 0; i < 3; i++) {
    document.getElementById("d" + i)
        .addEventListener("change", () => {

            if (!running && currentMode === i) {
                changeMode(currentMode);
            }
        });
}


// Run timer

setInterval(tick, 200);

document.addEventListener("visibilitychange", tick);

updateDisplay();

document.getElementById("pip").addEventListener("click", async () => {

    if (!("documentPictureInPicture" in window)) {
        alert("Please use a supported version of Chrome or Edge.");
        return;
    }

    try {
        const pipWindow = await window.documentPictureInPicture.requestWindow({
            width: 350,
            height: 200
        });

        pipWindow.document.body.style.cssText = `
            background: #090909;
            color: #d9f99d;
            font-family: Arial, sans-serif;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
        `;

        const label = pipWindow.document.createElement("p");
        const timer = pipWindow.document.createElement("h1");
        const control = pipWindow.document.createElement("button");

        timer.style.cssText = `
            font-size: 75px;
            margin: 0;
            font-variant-numeric: tabular-nums;
        `;

        control.style.cssText = `
            background: #d9f99d;
            color: black;
            border: none;
            padding: 10px 25px;
            border-radius: 8px;
            cursor: pointer;
        `;

        pipWindow.document.body.append(label, timer, control);

        control.onclick = () => startButton.click();

        function syncTimer() {
            timer.textContent = clock.textContent;
            label.textContent = modeNames[currentMode];
            control.textContent = startButton.textContent;
        }

        syncTimer();

        const sync = setInterval(syncTimer, 200);

        pipWindow.addEventListener("pagehide", () => {
            clearInterval(sync);
        });

    } catch (error) {
        alert("Unable to open floating timer.");
        console.error(error);
    }
});
