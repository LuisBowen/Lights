import { getNotePosition } from "./heightAndPosition.js";
import { selectNotesByIds } from "./noteManager.js";
import { showNoteMenu } from "./noteMenu.js";

const TRIGGER_WIDTH = 165;
const TRIGGER_HEIGHT = 32;
const NOTE_GAP = 3;

// Associate each Trigger object with its visual element
const triggerElements = new Map();


// Create a visual label for a Trigger
function createTriggerElement(trigger, notesSection) {

    const element = document.createElement("div");
    element.className = "falling-trigger";

    element.style.width = TRIGGER_WIDTH + "px";
    element.style.height = TRIGGER_HEIGHT + "px";

    const numberElement = document.createElement("span");
    numberElement.className = "trigger-index";

    const notesElement = document.createElement("span");
    notesElement.className = "trigger-pitches";

    element.append(numberElement, notesElement);
    notesSection.appendChild(element);

    // Left-click on the falling Trigger
    element.addEventListener("pointerdown", event => {

        if (event.button !== 0) return;

        // Prevent the global click handlers from
        // clearing the selection or closing the menu
        event.stopPropagation();

        // Highlight all notes belonging to this Trigger
        selectNotesByIds(
            trigger.notes.map(note => note.id)
        );

        // Open the restricted Trigger menu
        showNoteMenu(
            event.clientX,
            event.clientY,
            "trigger"
        );

    });

    triggerElements.set(trigger, element);

    return element;
}


// Synchronize all Trigger labels with the linked list
export function syncFallingTriggers(
    triggerList,
    notesSection,
    pixelsPerSecond
) {

    const activeTriggers = new Set();
    const fallTime = notesSection.clientHeight / pixelsPerSecond;

    let current = triggerList.head;
    let index = 1;

    while (current !== null) {

        activeTriggers.add(current);

        let element = triggerElements.get(current);

        if (!element) {
            element = createTriggerElement(current, notesSection);
        }

        // Find the lowest-pitched note in the Trigger
        const lowestNote = current.notes.reduce((lowest, note) =>
            note.note < lowest.note ? note : lowest
        );

        // Find that note's position on the piano
        const position = getNotePosition(
            lowestNote.note,
            notesSection
        );

        // Position the label immediately to the left of that note.
        // Use the right side if there isn't enough space.
        let left = position.left - TRIGGER_WIDTH - NOTE_GAP;

        if (left < 0) {
            left = position.left + position.width + NOTE_GAP;
        }

        // Keep the label inside the falling area
        left = Math.max(
            0,
            Math.min(left, notesSection.clientWidth - TRIGGER_WIDTH)
        );

        element.style.left = left + "px";

        // Configure animation to reach the piano at Trigger.startTime
        element.style.animationDuration =
            (fallTime + TRIGGER_HEIGHT / pixelsPerSecond) + "s";

        element.style.animationDelay =
            (current.startTime - fallTime) + "s";

        // Linked-list index, displayed starting at 1
        element.querySelector(".trigger-index").textContent = index;

        // Display the Trigger's member notes
        const pitchNames = current.notes.map(note => note.pitchName);

        element.querySelector(".trigger-pitches").textContent =
            pitchNames.join(" ");

        element.title = `Trigger ${index}: ${pitchNames.join(" ")}`;

        current = current.next;
        index++;
    }

    // Remove visual labels for Triggers no longer in the list
    for (const [trigger, element] of triggerElements) {

        if (!activeTriggers.has(trigger)) {
            element.remove();
            triggerElements.delete(trigger);
        }
    }
}