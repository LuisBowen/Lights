
const tempoInput = document.getElementById("tempoInput");
const timeSignatureInput =
    document.getElementById("timeSignatureInput");

const statusText = document.getElementById("playingStatus");
const startStopButton =
    document.getElementById("startStopButton");

const stopDialog = document.getElementById("stopDialog");
const restartButton = document.getElementById("restartButton");
const finishButton = document.getElementById("finishButton");

let isPlaying = false;
let captureRequestPending = false;
const captureResult = document.getElementById("capturingResult");

const validTimeSignatures = ["4/4", "6/8", "6/4"];


const songNameInput = document.getElementById("songNameInput");
const songTitle = document.getElementById("songTitle");


function settingsAreValid() {

    const tempo = Number(tempoInput.value);

    const validTempo =
        tempoInput.value.trim() !== "" &&
        tempoInput.validity.valid &&
        Number.isInteger(tempo) &&
        tempo >= 40 &&
        tempo <= 250;

    const validTimeSignature =
        validTimeSignatures.includes(timeSignatureInput.value);

    const validSongName =
        songNameInput.value.trim().length > 0;

    return (
        validTempo &&
        validTimeSignature &&
        validSongName
    );
}



// 2. Enable Start only when both inputs are valid
function updateStartButton() {

    if (captureRequestPending) {

        startStopButton.disabled = true;
        return;
    }

    if (!isPlaying) {

        startStopButton.disabled = !settingsAreValid();
    }
}

tempoInput.addEventListener("input", updateStartButton);
timeSignatureInput.addEventListener("change", updateStartButton);
songNameInput.addEventListener("input", updateStartButton);

async function sendCaptureRequest(endpoint) {

    const response = await fetch(endpoint, {

        method: "POST"

    });

    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {

        throw new Error(
            data?.error || `HTTP ${response.status}`
        );
    }

    return data;
}


// 3. Start / Stop button

startStopButton.addEventListener("click", async () => {

    if (captureRequestPending) return;

    if (!isPlaying && !settingsAreValid()) return;

    captureRequestPending = true;
    startStopButton.disabled = true;

    try {

        if (!isPlaying) {

            // Lock settings during the Start request
            tempoInput.disabled = true;
            timeSignatureInput.disabled = true;
            songNameInput.disabled = true;

            // Start Python capture on the Raspberry Pi
            await sendCaptureRequest(
                "/api/capture/start"
            );

            // Enter playing state
            isPlaying = true;

            // Display the selected song name
            songTitle.textContent =
                songNameInput.value.trim();

            songTitle.hidden = false;

            // Update status and button
            statusText.textContent = "playing";
            startStopButton.textContent = "Stop";

            startStopButton.classList.add("is-stop");

        } else {

            // Send the termination signal
            const data = await sendCaptureRequest(
                "/api/capture/stop"
            );

            // Display the returned integer
            captureResult.textContent =
                `Capture result: ${data.result}`;

            statusText.textContent = "stopped";

            // Open the existing Restart/Finish dialog
            stopDialog.showModal();
        }

    } catch (error) {

        console.error(error);

        alert("Capture error: " + error.message);

        // Unlock settings if Start failed
        if (!isPlaying) {

            tempoInput.disabled = false;
            timeSignatureInput.disabled = false;
            songNameInput.disabled = false;
        }

    } finally {

        captureRequestPending = false;

        startStopButton.disabled =
            stopDialog.open ||
            (!isPlaying && !settingsAreValid());
    }
});

stopDialog.addEventListener("cancel", event => {event.preventDefault();});

restartButton.addEventListener("click", () => {

    stopDialog.close();

    isPlaying = false;

    // Restore initial text
    statusText.textContent = "waiting";
    startStopButton.textContent = "Start";

    // Restore original button color
    startStopButton.classList.remove("is-stop");

    // Hide the displayed song title
    songTitle.hidden = true;
    songTitle.textContent = "";

    // Unlock the inputs
    tempoInput.disabled = false;
    timeSignatureInput.disabled = false;
    songNameInput.disabled = false;

    // Keep all three previously selected values
    updateStartButton();
});


// 5. Finish: create song and save metadata
finishButton.addEventListener("click", async () => {

    if (!settingsAreValid()) return;

    // Construct the metadata object
    const metadata = {
        tempo: Number(tempoInput.value),
        name: songNameInput.value.trim(),
        timeSignature: timeSignatureInput.value
    };

    finishButton.disabled = true;
    restartButton.disabled = true;

    try {

        const response = await fetch("/api/songs", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(metadata)
        });

        const data = await response.json().catch(() => null);

        if (!response.ok || !data?.songName) {
            throw new Error(
                data?.error || `HTTP ${response.status}`
            );
        }

        // Navigate to the visualizer for this song
        window.location.href =
            "./visualizer.html?song=" +
            encodeURIComponent(data.songName);

    } catch (error) {

        console.error(error);

        alert(
            "Unable to initialize song: " + error.message
        );

        finishButton.disabled = false;
        restartButton.disabled = false;
    }
});


// 6. Initialize button availability
updateStartButton();
