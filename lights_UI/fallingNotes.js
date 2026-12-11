
import { getNotePosition, getNoteHeight } from "./heightAndPosition.js";
import { selectedNoteIds, toggleNoteSelection } from "./noteManager.js";
import { showNoteMenu, hideNoteMenu } from "./noteMenu.js";


// 1. Create and configure a falling note rectangle
export function createFallingNote(noteObject, notesSection, pixelsPerSecond) {

    // Create the rectangle and associate it with its note ID
    const rectangle = document.createElement("div");
    rectangle.className = "falling-note";
    rectangle.dataset.noteId = noteObject.id;


    // Calculate the rectangle's position and dimensions
    const position = getNotePosition(noteObject.note, notesSection);
    const height = getNoteHeight(noteObject.duration, pixelsPerSecond);

    rectangle.style.left = position.left + "px";
    rectangle.style.width = position.width + "px";
    rectangle.style.height = height + "px";


    // Configure animation timing
    const fallTime = notesSection.clientHeight / pixelsPerSecond;
    const fallDuration = fallTime + noteObject.duration;

    rectangle.style.animationDuration = fallDuration + "s";
    rectangle.style.animationDelay = (noteObject.startTime - fallTime) + "s";


    // Left-click: toggle note selection without opening the menu
    rectangle.addEventListener("pointerdown", (event) => {

        if (event.button !== 0) return;

        toggleNoteSelection(noteObject.id);
        hideNoteMenu();
    });


    // Right-click: open the editing menu
    rectangle.addEventListener("contextmenu", (event) => {

        event.preventDefault();

        // Select the note if it isn't already selected
        if (!selectedNoteIds.has(noteObject.id)) {
            toggleNoteSelection(noteObject.id);
        }

        showNoteMenu(event.clientX, event.clientY);
    });


    // Add the rectangle to the visualizer
    notesSection.appendChild(rectangle);
}


// 2. Highlight or unhighlight a piano key during playback
export function highlightKey(note, isPlaying) {

    const pianoKey = document.querySelector(
        `[data-midi="${note}"]`
    );

    if (isPlaying) {
        pianoKey.classList.add("playing");
    } else {
        pianoKey.classList.remove("playing");
    }
}
