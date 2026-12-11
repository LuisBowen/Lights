
import { highlightKey } from "./fallingNotes.js";

export function initializePlayback(
    notes,
    notesSection,
    pixelsPerSecond,
    lightingEvents = []
) {

    // 1. Determine the playback timeline boundaries
    // Calculate timeline boundaries across piano and lighting events
    const fallTime = notesSection.clientHeight / pixelsPerSecond;

    const startTimes = [
        ...notes.map(note => note.startTime),
        ...lightingEvents.map(event => event.startTime)
    ];

    const firstStartTime = startTimes.length
        ? Math.min(...startTimes)
        : 0;

    // Preserve the piano visualizer's lead-in
    const initialTime = firstStartTime - fallTime;

    let endTime = Math.max(
        0,
        ...notes.map(note => note.startTime + note.duration),
        ...lightingEvents.map(event => event.endTime)
    );

    // 2. Initialize playback state and speed options
    let playbackTime = initialTime;
    let isPlaying = false;
    let lastFrameTime = null;
    // let playbackDirection = 1;

    // const speeds = [0.25, 0.5, 1, 2, 4];
    // let speedIndex = 2;
    // let playbackSpeed = speeds[speedIndex];

    // Default direction and speed
    let playbackDirection = 1;
    let playbackSpeed = 1;
    let activeModeButtonId = "forwardNormalButton";



    // ============================================
    // AUDIO ENGINE
    // ============================================

    let audioContext = null;

    // One voice per note object, allowing chords
    // and multiple simultaneous notes of the same pitch.
    const activeVoices = new Map();


    // Activate audio in response to a user click.
    function enableAudio() {

        if (!audioContext) {
            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContextClass) {
                console.error("Web Audio is not supported.");
                return;
            }

            audioContext = new AudioContextClass();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume().catch(console.error);
        }
    }


    // Convert a MIDI pitch to frequency in Hz.
    function midiToFrequency(midi) {
        return 440 * Math.pow(2, (midi - 69) / 12);
    }


    // Begin sounding one note.
    function startVoice(noteObject) {

        if (!audioContext || audioContext.state !== "running") {
            return;
        }

        const now = audioContext.currentTime;

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "triangle";

        oscillator.frequency.setValueAtTime(
            midiToFrequency(noteObject.note),
            now
        );

        // Short fade-in prevents clicking.
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.01);

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.onended = () => {
            oscillator.disconnect();
            gain.disconnect();
        };

        oscillator.start(now);

        activeVoices.set(noteObject, {
            oscillator,
            gain
        });
    }


    // Stop sounding one note.
    function stopVoice(noteObject) {

        const voice = activeVoices.get(noteObject);

        if (!voice || !audioContext) return;

        const now = audioContext.currentTime;

        // Short fade-out prevents clicking.
        voice.gain.gain.cancelScheduledValues(now);

        voice.gain.gain.setValueAtTime(
            voice.gain.gain.value,
            now
        );

        voice.gain.gain.linearRampToValueAtTime(
            0,
            now + 0.03
        );

        voice.oscillator.stop(now + 0.035);

        activeVoices.delete(noteObject);
    }


    // Immediately begin releasing all sounding notes.
    function silenceAudio() {

        for (const noteObject of [...activeVoices.keys()]) {
            stopVoice(noteObject);
        }
    }


    // Synchronize audio with the current musical position.
    function syncAudio(activeNoteObjects) {

        // No audio while paused or rewinding.
        if (
            !isPlaying ||
            playbackDirection !== 1 ||
            !audioContext ||
            audioContext.state !== "running"
        ) {
            silenceAudio();
            return;
        }

        const currentNotes = new Set(activeNoteObjects);

        // Release notes that are no longer active.
        for (const noteObject of [...activeVoices.keys()]) {

            if (!currentNotes.has(noteObject)) {
                stopVoice(noteObject);
            }
        }

        // Begin notes that have just become active.
        for (const noteObject of currentNotes) {

            if (!activeVoices.has(noteObject)) {
                startVoice(noteObject);
            }
        }
    }

    // 3. Get playback controls and take control of their animations
    const playPauseButton = document.getElementById("playPauseButton");
    const playPauseIcon = document.getElementById("playPauseIcon");
    // Each transport button specifies a playback direction and speed
   
    const transportModes = {
        rewindHalfButton: {
            direction: -1,
            speed: 0.5
        },
        rewindNormalButton: {
            direction: -1,
            speed: 1
        },
        rewindDoubleButton: {
            direction: -1,
            speed: 2
        },

        forwardDoubleButton: {
            direction: 1,
            speed: 2
        },
        forwardNormalButton: {
            direction: 1,
            speed: 1
        },
        forwardHalfButton: {
            direction: 1,
            speed: 0.5
        }
    };
    // const rewindButton = document.getElementById("rewindButton");

    // const speedDown = document.getElementById("speedDown");
    // const speedUp = document.getElementById("speedUp");
    // const speedValue = document.getElementById("speedValue");
    const songTimeDisplay = document.getElementById("songTime");

    let animations = Array.from(
        document.querySelectorAll(
                ".falling-note, .beat-line, .lane-note, .falling-trigger"
                )
    ).flatMap(element => element.getAnimations());

    animations.forEach(animation => {
        animation.pause();
        animation.currentTime = 0;
    });


    // 4. Handle playback controls
     // Update the central Play/Pause icon
    function updatePlayPauseIcon() {
        playPauseIcon.textContent = isPlaying ? "⏸" : "▶";

        playPauseButton.setAttribute(
            "aria-label",
            isPlaying ? "Pause playback" : "Resume playback"
        );
    }


    // Highlight the currently selected speed and direction
    function updateSelectedMode() {

        for (const buttonId of Object.keys(transportModes)) {

            const button = document.getElementById(buttonId);
            const isActive = buttonId === activeModeButtonId;

            button.classList.toggle("active", isActive);
            button.setAttribute("aria-pressed", String(isActive));
        }
    }


    // Toggle playback without changing direction or speed
    function togglePlayback() {

        // Restart when playing forward from the end
        if (
            !isPlaying &&
            playbackDirection === 1 &&
            playbackTime >= endTime
        ) {
            playbackTime = initialTime;
        }

        isPlaying = !isPlaying;
        if (isPlaying) {
            enableAudio();
        } else {
            silenceAudio();
        }
        updatePlayPauseIcon();
    }


    // Select a playback direction and speed
    function selectTransportMode(buttonId) {

        const mode = transportModes[buttonId];
        if (!mode) return;

        // Cannot rewind beyond the beginning
        if (mode.direction === -1 && playbackTime <= initialTime) {
            return;
        }

        // Restart when selecting forward playback at the end
        if (mode.direction === 1 && playbackTime >= endTime) {
            playbackTime = initialTime;
        }

        playbackDirection = mode.direction;
        playbackSpeed = mode.speed;
        activeModeButtonId = buttonId;


        // Enable audio for forward playback, mute rewind.
        if (playbackDirection === 1) {
            enableAudio();
        } else {
            silenceAudio();
        }

        // Selecting a direction starts playback
        isPlaying = true;

        updateSelectedMode();
        updatePlayPauseIcon();
    }

    // Format and display the musical position crossing the keyboard
    function updateSongTime() {

        // Display zero during the initial animation lead-in
        const time = Math.max(0, playbackTime);

        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        const hundredths = Math.floor((time % 1) * 100 + 1e-9);

        songTimeDisplay.textContent =
            `${minutes}:${seconds}:${String(hundredths).padStart(2, "0")}`;
    }

    // 5. Render falling animations and highlight active piano keys
    function renderPlayback() {
        const currentTimeMs = playbackTime * 1000;

        animations.forEach(animation => {
            animation.currentTime = currentTimeMs;
        });


        const activeNotes = new Set();
        const activeNoteObjects = [];

        notes.forEach(noteObject => {

            const isActive =
                playbackTime >= noteObject.startTime &&
                playbackTime < noteObject.startTime + noteObject.duration;

            if (isActive) {

                // Used for piano-key highlighting
                activeNotes.add(noteObject.note);

                // Used for independent audio voices
                activeNoteObjects.push(noteObject);
            }
        });

        // Highlight the active piano keys
        for (let midi = 21; midi <= 108; midi++) {
            highlightKey(midi, activeNotes.has(midi));
        }

        // Play exactly the notes that are highlighted
        syncAudio(activeNoteObjects);



        // Illuminate Component C boxes during active lighting events
        const laneBoxes = {
            strand1: ".strand1",
            strand2: ".strand2",
            dmx: ".strandDMX"
        };
        for (const [lane, selector] of Object.entries(laneBoxes)) {

            // Find the active lighting event for this lane
            const activeEvent = lightingEvents.find(event =>
                event.lane === lane &&
                playbackTime >= event.startTime &&
                playbackTime < event.endTime
            );

            const box = document.querySelector(selector);

            if (box) {

                // Illuminate the box when an event is active
                box.classList.toggle("active", Boolean(activeEvent));

                if (activeEvent?.color) {

                    // Use the event's assigned color
                    box.style.setProperty(
                        "--lane-active-color",
                        activeEvent.color
                    );

                } else {

                    // Restore the default CSS color
                    box.style.removeProperty("--lane-active-color");
                }
            }
        }
        updateSongTime();
    }


    // 6. Advance the shared clock and stop at the timeline boundaries
    function updatePlayback(timestamp) {
        if (lastFrameTime !== null && isPlaying) {
            const deltaTime = (timestamp - lastFrameTime) / 1000;

            playbackTime +=
                deltaTime * playbackSpeed * playbackDirection;

            if (playbackTime <= initialTime) {
                playbackTime = initialTime;

                if (playbackDirection === -1) {
                    isPlaying = false;

                    // Reset to the default forward 1× mode
                    playbackDirection = 1;
                    playbackSpeed = 1;
                    activeModeButtonId = "forwardNormalButton";

                    updateSelectedMode();
                    updatePlayPauseIcon();
                }
            }

            if (playbackTime >= endTime) {
                playbackTime = endTime;

                if (playbackDirection === 1) {
                    isPlaying = false;
                    updatePlayPauseIcon();
                }
            }
        }

        lastFrameTime = timestamp;
        renderPlayback();
        requestAnimationFrame(updatePlayback);
    }


    // 7. Resynchronize animations and sequence length after note edits
    function refreshAnimations() {
        animations = Array.from(
            document.querySelectorAll(
                ".falling-note, .beat-line, .lane-note, .falling-trigger"
                )
        ).flatMap(element => element.getAnimations());

        animations.forEach(animation => {
            animation.pause();
            animation.currentTime = playbackTime * 1000;
        });

        endTime = Math.max(
            0,
            ...notes.map(note => note.startTime + note.duration),
            ...lightingEvents.map(event => event.endTime)
        );
    }


    // 8. Attach controls and start the playback clock
    playPauseButton.addEventListener("click", togglePlayback);
    // rewindButton.addEventListener("click", toggleRewind);
    // speedDown.addEventListener("click", () => changeSpeed(-1));
    // speedUp.addEventListener("click", () => changeSpeed(1));
    for (const buttonId of Object.keys(transportModes)) {

        const button = document.getElementById(buttonId);

        button.addEventListener("click", () => {
            selectTransportMode(buttonId);
        });
    }

    // Initialize the transport interface
    updateSelectedMode();
    updatePlayPauseIcon();

    // speedValue.textContent = playbackSpeed;
    // rewindButton.setAttribute("aria-pressed", "false");

    renderPlayback();
    requestAnimationFrame(updatePlayback);

    return { refreshAnimations };
}
