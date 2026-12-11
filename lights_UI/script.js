
import { syncFallingTriggers } from "./fallingTriggers.js";
import {
    Trigger,
    triggerList,
    deleteTrigger,
    initializeTriggers
} from "./triggers.js";
import { createPiano } from "./pianoSetup.js";
import { createFallingNote } from "./fallingNotes.js";
import { createBeatLines } from "./beatLines.js";
import { initializePlayback } from "./playback.js";
import { initializeNoteMenu } from "./noteMenu.js";
import { initializeAddEventDialog } from "./eventDialog.js";
import { createLaneNote, createAllLaneNotes } from "./laneNotes.js";
import { 
    initializeEventMenu,
    initializeTriggerPanel } from "./eventMenu.js";
import {
    initializeNotes,
    deleteSelectedNotes,
    selectedNoteIds,
    notesById,
    pushSelectedNotesForwardQuarter,
    pushSelectedNotesForwardEighth,
    pushSelectedNotesForwardSixteenth,
    pushSelectedNotesBackQuarter,
    pushSelectedNotesBackEighth,
    pushSelectedNotesBackSixteenth,
    lengthenSelectedNotesQuarter,
    lengthenSelectedNotesEighth,
    lengthenSelectedNotesSixteenth,
    shortenSelectedNotesQuarter,
    shortenSelectedNotesEighth,
    shortenSelectedNotesSixteenth
} from "./noteManager.js";
import { initializeMarqueeSelection } from "./marqueeSelection.js";
import { createProjectSnapshot } from "./projectExport.js";
import { lightingEventList, initializeLEs } from "./lightingEvent.js";



const lightingEvents = [
];

// Translate LightingEvent properties into visualizer properties
const LIGHT_LANES = {
    1: "strand1",
    2: "strand2",
    3: "dmx"
};

const LIGHT_COLORS = {
    red: "#f00000",
	orange:"#f02800",
	yellow:"#f07800",
	green: "#00f000",
	blue:"#0000f0",
	lightBlue:"#0050f0",
	indigo:"#2800f0",
	violet:"#ao28f0",
	pink:"#f00078",
	purple: "#f000f0",
	white:"#f0c8f0"
};


// Add a newly created LightingEvent to the visualizer
function addLightingEventToVisualizer(lightingEvent) {
    const lane = LIGHT_LANES[lightingEvent.light];
    const color = LIGHT_COLORS[lightingEvent.color];
    if (!lane || !color) {
        throw new Error("Invalid LightingEvent light or color.");
    }

    if (lightingEvent.stopTime <= lightingEvent.startTime) {
        throw new Error("LightingEvent stopTime must be after startTime.");
    }

    // Convert to the format expected by laneNotes.js and playback.js
    const visualEvent = {
        lane: lane,
        startTime: lightingEvent.startTime,
        endTime: lightingEvent.stopTime,
        color: color
    };

    // Add to the shared playback array
    lightingEvents.push(visualEvent);

    // Create the falling rectangle
    createLaneNote(visualEvent, pixelsPerSecond);

    // Synchronize its animation with the playback clock
    playback.refreshAnimations();
}



// Add a newly created LightingEvent to the visualizer
function loadSavedEvents(lightingEvent) {
    const lane = LIGHT_LANES[lightingEvent.light];
    const color = LIGHT_COLORS[lightingEvent.color];
    if (!lane || !color) {
        throw new Error("Invalid LightingEvent light or color.");
    }

    if (lightingEvent.stopTime <= lightingEvent.startTime) {
        throw new Error("LightingEvent stopTime must be after startTime.");
    }

    // Convert to the format expected by laneNotes.js and playback.js
    const visualEvent = {
        lane: lane,
        startTime: lightingEvent.startTime,
        endTime: lightingEvent.stopTime,
        color: color
    };

    // Add to the shared playback array
    lightingEvents.push(visualEvent);

    //~ // Create the falling rectangle
    //~ createLaneNote(visualEvent, pixelsPerSecond);

    //~ // Synchronize its animation with the playback clock
    //~ playback.refreshAnimations();
}

// 1. Define note data and visualizer configuration


const pixelsPerSecond = 100;
const notesSection = document.querySelector(".notes-section");




// 2. Retrieve song metadata from the Raspberry Pi

const urlParams = new URLSearchParams(
    window.location.search
);

const requestedSong = urlParams.get("song");

const DEV_MODE =
    ["localhost", "127.0.0.1"].includes(window.location.hostname) &&
    urlParams.get("dev") === "1";


const DEV_METADATA = {
    name: "Development Song",
    tempo: 120,
    timeSignature: "4/4"
};

const DEV_NOTES = [
    { note: 60, startTime: 0.5, duration: 0.5 },
    { note: 64, startTime: 0.5, duration: 0.5 },
    { note: 67, startTime: 0.5, duration: 0.5 },

    { note: 62, startTime: 1.5, duration: 0.5 },
    { note: 65, startTime: 1.5, duration: 0.5 },
    { note: 69, startTime: 1.5, duration: 0.5 },

    { note: 72, startTime: 2.5, duration: 0.5 },
    { note: 72, startTime: 3.25, duration: 0.5 },

    { note: 60, startTime: 4.0, duration: 1.5 }
];


async function loadSongMetadata() {
    if (DEV_MODE) {
        console.log("[Lights] Using local development metadata");
        console.log("nodaofaof")
        return { ...DEV_METADATA };
    }

    if (!requestedSong) {
        throw new Error("No song selected");
    }

    const response = await fetch(
        "/api/song-metadata?name=" +
        encodeURIComponent(requestedSong),
        {
            cache: "no-store"
        }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {
        throw new Error(
            data?.error || `HTTP ${response.status}`
        );
    }

    // Validate the received metadata
    if (
        data.name !== requestedSong ||
        !Number.isInteger(data.tempo) ||
        data.tempo < 40 ||
        data.tempo > 250 ||
        !["4/4", "6/8", "6/4"].includes(data.timeSignature)
    ) {
        throw new Error("Invalid song metadata");
    }

    return data;
}


let metadata;

try {
    metadata = await loadSongMetadata();
} catch (error) {
    console.error(error);
    alert("Unable to load song: " + error.message);
    window.location.replace("./file.html");
    // Prevent visualizer initialization
    throw error;
}


// Extract the musical settings
const songName = metadata.name;
const bpm = metadata.tempo;
const timeSignatureText = metadata.timeSignature;
const [numerator, denominator] = timeSignatureText.split("/").map(Number);
const timeSignature = { numerator, denominator };


// Update the visualizer's displayed musical settings
const songNameLabel =
    document.getElementById("songNameLabel");

songNameLabel.textContent = songName;
songNameLabel.title = songName;


document.getElementById("bpmLabel").textContent =
    `BPM:${bpm}`;


document.getElementById("timeSignatureLabel").textContent =
    `Time Signature:${timeSignatureText}`;
    
// 3. Retrieve the recorded MIDI notes from the Raspberry Pi

async function loadSongNotes() {

    if (DEV_MODE) {
        console.log("[Lights] Using local development notes");

        return DEV_NOTES.map(note => ({
            ...note,
            inTrigger: false
        }));
    }

    const response = await fetch(
        "/api/song-notes?name=" +
        encodeURIComponent(songName),
        {cache: "no-store"}
    );

    const data = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(data)) {throw new Error(data?.error || "Unable to retrieve notes");}
    
    return data.map(note => ({
        id: note.id, 
        pitchName: note.pitchName,
        note: note.note,
        startTime: note.startTime,
        duration: note.duration,
        inTrigger: note.inTrigger
    }));
}


async function loadSongTriggers() {
    if (DEV_MODE) {
        return [];
    }
    const response = await fetch(
        "/api/song-trigs?name=" +
        encodeURIComponent(songName),
        {cache: "no-store"}
    );

    const data = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(data)) {throw new Error(data?.error || "Unable to retrieve Triggers");}
   
    return data.map(trig => ({
        id: trig.id, 
        startTime: trig.startTime,
        endTime: trig.endTime,
        noteIds: trig.noteIds,
        data: trig.data,
        next: trig.next
    }));
}


async function loadSongLEs() {
    if (DEV_MODE) {
        return [];
    }
    const response = await fetch(
        "/api/song-LEs?name=" +
        encodeURIComponent(songName),
        {cache: "no-store"}
    );

    const data = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(data)) {throw new Error(data?.error || "Unable to retrieve Lighting Events");}
    return data.map(le => ({
        id : le.id, 
        startTriggerId : le.startTriggerId, 
        stopTriggerId : le.stopTriggerId,
        startDelay : le.startDelay,
        stopDelay : le.stopDelay,
        startType : le.startType,
        stopType : le.stopType,
        light : le.light, 
        color : le.color,
        rangeBottom : le.rangeBottom, 
        rangeTop : le.rangeTop,
        startTime : le.startTime,
        end : le.end, 
        next : le.next,
        data: le.data
    }));
}

const notes = await loadSongNotes().catch(error => {
    console.error(error);
    alert("Unable to load notes: " + error.message);
    window.location.replace("./file.html");
    throw error;
});

const trigs = await loadSongTriggers().catch(error => {
    console.error(error);
    alert("Unable to load Triggers: " + error.message);
    window.location.replace("./file.html");
    throw error;
});


const les = await loadSongLEs().catch(error => {
    console.error(error);
    alert("Unable to load Lighting Events: " + error.message);
    window.location.replace("./file.html");
    throw error;
});


    
// 4. Map note-menu actions to their existing edit operations
const moveFunctions = {
    forwardQuarter: pushSelectedNotesForwardQuarter,
    forwardEighth: pushSelectedNotesForwardEighth,
    forwardSixteenth: pushSelectedNotesForwardSixteenth,
    backQuarter: pushSelectedNotesBackQuarter,
    backEighth: pushSelectedNotesBackEighth,
    backSixteenth: pushSelectedNotesBackSixteenth
};

const resizeFunctions = {
    lengthenQuarter: lengthenSelectedNotesQuarter,
    lengthenEighth: lengthenSelectedNotesEighth,
    lengthenSixteenth: lengthenSelectedNotesSixteenth,
    shortenQuarter: shortenSelectedNotesQuarter,
    shortenEighth: shortenSelectedNotesEighth,
    shortenSixteenth: shortenSelectedNotesSixteenth
};


// 5. Keep visual rectangles and playback synchronized with note edits
function removeDeletedRectangles(deletedIds) {
    deletedIds.forEach(id => {
        const rectangle = document.querySelector(
            `.falling-note[data-note-id="${id}"]`
        );

        if (rectangle) {
            rectangle.remove();
        }
    });

    playback.refreshAnimations();
}

function moveNotes(action) {
    const moveFunction = moveFunctions[action];
    if (!moveFunction) return;

    const updatedNotes = moveFunction(bpm);
    const fallTime = notesSection.clientHeight / pixelsPerSecond;

    updatedNotes.forEach(note => {
        const rectangle = document.querySelector(
            `.falling-note[data-note-id="${note.id}"]`
        );

        if (!rectangle) return;

        rectangle.style.animationDelay = (note.startTime - fallTime) + "s";
    });

    playback.refreshAnimations();
}

function resizeNotes(action) {
    const resizeFunction = resizeFunctions[action];
    if (!resizeFunction) return;

    const updatedNotes = resizeFunction(bpm);
    const fallTime = notesSection.clientHeight / pixelsPerSecond;

    updatedNotes.forEach(note => {
        const rectangle = document.querySelector(
            `.falling-note[data-note-id="${note.id}"]`
        );

        if (!rectangle) return;

        rectangle.style.height = (note.duration * pixelsPerSecond) + "px";
        rectangle.style.animationDuration = (fallTime + note.duration) + "s";
    });

    playback.refreshAnimations();
}

// Clear all selected piano notes
function clearSelectedNotes() {

    selectedNoteIds.clear();

    document.querySelectorAll(
        ".falling-note.selected, .falling-note.marquee-preview"
    ).forEach(rectangle => {
        rectangle.classList.remove("selected", "marquee-preview");
    });
    document.dispatchEvent(
        new Event("note-selection-changed")
    );
}

// Create a Trigger from the currently selected piano notes
function createTriggerFromSelectedNotes() {

    const selectedNotes = [...selectedNoteIds]
        .map(id => notesById.get(id))
        .filter(Boolean);

    if (selectedNotes.length === 0) {return null;}
    let newTrigger = null;
    try {

        // Constructor checks note ownership and timing overlap
        newTrigger = new Trigger(selectedNotes);

        // Insert chronologically
        triggerList.addSorted(newTrigger);

    } catch (error) {
        // Roll back note ownership if insertion failed
        if (newTrigger !== null) {deleteTrigger(newTrigger);}
        console.warn("Trigger creation failed:", error);

        // Notify the user
        window.alert("trigger failed");

        return null;
    }

    // Refresh falling Trigger labels and playback
    syncFallingTriggers(
        triggerList,
        notesSection,
        pixelsPerSecond
    );

    playback.refreshAnimations();

    console.log("Trigger created:", newTrigger);

    // Clear the piano selection after successful creation
    clearSelectedNotes();

    return newTrigger;
}


// Open the event dialog using an existing or newly created Trigger
function addEventFromSelectedNotes(action) {

    const selectedNotes = [...selectedNoteIds]
        .map(id => notesById.get(id))
        .filter(Boolean);

    if (selectedNotes.length === 0) return;

    let trigger = null;

    // Determine whether any selected notes already have an owner
    const allUnassigned = selectedNotes.every(note =>
        !note.inTrigger
    );

    if (allUnassigned) {

        // No existing Trigger: create one using the selected notes
        trigger = createTriggerFromSelectedNotes();

    } else {

        // At least one note belongs to a Trigger
        //~ window.alert(selectedNotes[0].triggerId);
        const existingTrigger = selectedNotes[0].trigger;

        // Every selected note must belong to that exact Trigger
        const sameTrigger =
            existingTrigger !== null &&
            existingTrigger !== undefined &&
            selectedNotes.every(note =>
                note.inTrigger &&
                note.trigger === existingTrigger
            ) &&
            triggerList.getIndexOf(existingTrigger) !== -1;

        if (!sameTrigger) {
            window.alert("butts");
            return;
        }

        // Reuse the existing Trigger; do not create a duplicate
        trigger = existingTrigger;
    }

    if (trigger === null) return;

    // Refresh the Trigger manager
    triggerPanel.refresh();

    // Open the dialog with the actual Trigger object
    openAddEventDialog(action, trigger);
}

// Delete a Trigger selected from the Triggers panel
function deletePanelTrigger(trigger) {

    deleteTrigger(trigger);

    // Remove its falling label and renumber remaining labels
    syncFallingTriggers(
        triggerList,
        notesSection,
        pixelsPerSecond
    );

    playback.refreshAnimations();

    console.log("Trigger deleted:", trigger);
}

// 6. Initialize the piano, notes, beat indicators, and playback
createPiano();
initializeNotes(notes);
initializeTriggers(trigs);
initializeLEs(les)
notes.forEach(noteObject => {
    createFallingNote(noteObject, notesSection, pixelsPerSecond);
});

syncFallingTriggers(
        triggerList,
        notesSection,
        pixelsPerSecond
    );
    
let cur = lightingEventList.head
while (cur !== null){
    loadSavedEvents(cur);
    cur = cur.next;
}
// Generate lighting rectangles
lightingEvents.forEach(event => {
    createLaneNote(event, pixelsPerSecond);
});

// Generate beat lines
createBeatLines(notes, notesSection, pixelsPerSecond, bpm, timeSignature);

// Initialize the shared playback clock
const playback = initializePlayback(
    notes,
    notesSection,
    pixelsPerSecond,
    lightingEvents
);
initializeMarqueeSelection(notesSection);

// Keep the visual piano selection synchronized with selectedNoteIds
document.addEventListener("note-selection-changed", () => {

    document.querySelectorAll(".falling-note").forEach(rectangle => {

        const noteId = Number(rectangle.dataset.noteId);

        rectangle.classList.toggle(
            "selected",
            selectedNoteIds.has(noteId)
        );
    });
});

// 7. Connect settings, note menu, and keyboard shortcuts

// Load and initialize the Add Event dialog
const openAddEventDialog = await initializeAddEventDialog(addLightingEventToVisualizer);

initializeNoteMenu(
    () => removeDeletedRectangles(deleteSelectedNotes(notes)),
    moveNotes,
    resizeNotes,
    addEventFromSelectedNotes
);

// Deselect notes when clicking outside notes or the editing menu
document.addEventListener("pointerdown", event => {

    // Only respond to left-clicks
    if (event.button !== 0) return;

    // Preserve selection when interacting with notes or their menu
    if (event.target.closest(".falling-note, #noteMenu, .event-menu")) {
        return;
    }

    clearSelectedNotes();
});

// Initialize the expandable control menu
initializeEventMenu();

if (DEV_MODE) {

    for (const id of ["finishButton", "launchButton"]) {

        const button = document.getElementById(id);

        button.disabled = true;
        button.title = "Unavailable in local development mode";
    }
}


document.getElementById("finishButton")
    .addEventListener("click", async () => {

        const button =
            document.getElementById("finishButton");

        button.disabled = true;
        button.textContent = "Saving...";

        try {

            // Generate the complete project snapshot
            const project = createProjectSnapshot(
                notes,
                triggerList,
                lightingEventList
            );

            // Send the project to the Raspberry Pi
            const response = await fetch(
                "/api/song-export?name=" +
                encodeURIComponent(songName),
                {
                    method: "PUT",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(project)
                }
            );

            const data = await response.json()
                .catch(() => null);

            if (!response.ok || data?.status !== "saved") {

                throw new Error(
                    data?.error || `HTTP ${response.status}`
                );
            }

            console.log("Project saved:", data);

            window.alert("Project saved successfully.");

        } catch (error) {

            console.error("Project export failed:", error);

            window.alert(
                "Project export failed: " + error.message
            );

        } finally {

            button.disabled = false;
            button.textContent = "Finish";
        }
    });

// Launch the active song

document.getElementById("launchButton")
    .addEventListener("click", async () => {

        const button =
            document.getElementById("launchButton");

        button.disabled = true;
        button.textContent = "Running...";

        try {

            const response = await fetch("/api/launch", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(songName)
            });

            const data = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    data?.error || `HTTP ${response.status}`
                );
            }

            console.log("Execution completed:", data);

        } catch (error) {

            console.error(error);

            alert("Launch failed: " + error.message);

        } finally {

            button.disabled = false;
            button.textContent = "Launch";
        }
    });


// Initialize the Trigger list and its Create/Delete controls
const triggerPanel = initializeTriggerPanel(
    triggerList,
    createTriggerFromSelectedNotes,
    deletePanelTrigger
);

// Preserve the existing Delete/Backspace shortcut outside editable controls
document.addEventListener("keydown", event => {
    if (event.key !== "Delete" && event.key !== "Backspace") {
        return;
    }

    if (event.target.closest("input, textarea, select, [contenteditable]")) {
        return;
    }

    const deletedIds = deleteSelectedNotes(notes);
    if (deletedIds.length === 0) return;

    event.preventDefault();
    removeDeletedRectangles(deletedIds);
});
