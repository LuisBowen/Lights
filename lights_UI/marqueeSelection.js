import {
    selectedNoteIds,
    toggleNoteSelection,
    selectNotesByIds
} from "./noteManager.js";

import { hideNoteMenu } from "./noteMenu.js";


export function initializeMarqueeSelection(notesSection) {

    let pointerId = null;
    let startPoint = null;
    let selectionBox = null;

    // Get mouse coordinates relative to the notes section
    function getPoint(event) {
        const rect = notesSection.getBoundingClientRect();

        return {
            x: Math.max(0, Math.min(rect.width, event.clientX - rect.left)),
            y: Math.max(0, Math.min(rect.height, event.clientY - rect.top))
        };
    }

    // Check whether two rectangles overlap
    function intersects(a, b) {
        return (
            a.left < b.right &&
            a.right > b.left &&
            a.top < b.bottom &&
            a.bottom > b.top
        );
    }

    // Find notes intersecting the selection box
    function getIntersectingNotes() {
        const boxRect = selectionBox.getBoundingClientRect();

        return [...notesSection.querySelectorAll(".falling-note")]
            .filter(note => intersects(boxRect, note.getBoundingClientRect()));
    }

    // Update the visible box and preview selections
    function updateSelectionBox(event) {
        const point = getPoint(event);

        const left = Math.min(startPoint.x, point.x);
        const top = Math.min(startPoint.y, point.y);

        selectionBox.style.left = left + "px";
        selectionBox.style.top = top + "px";
        selectionBox.style.width = Math.abs(point.x - startPoint.x) + "px";
        selectionBox.style.height = Math.abs(point.y - startPoint.y) + "px";

        const intersecting = new Set(getIntersectingNotes());

        notesSection.querySelectorAll(".falling-note").forEach(note => {
            const id = Number(note.dataset.noteId);

            note.classList.toggle(
                "marquee-preview",
                intersecting.has(note) && !selectedNoteIds.has(id)
            );
        });
    }

    // Remove the temporary selection display
    function cleanup() {
        selectionBox?.remove();
        selectionBox = null;

        notesSection.querySelectorAll(".marquee-preview").forEach(note => {
            note.classList.remove("marquee-preview");
        });

        pointerId = null;
        startPoint = null;
    }

    // Begin a possible drag from empty space
    notesSection.addEventListener("pointerdown", event => {

        if (event.button !== 0 || event.target !== notesSection) {
            return;
        }

        pointerId = event.pointerId;
        startPoint = getPoint(event);

        notesSection.setPointerCapture(pointerId);
    });

    // Create and resize the selection rectangle
    notesSection.addEventListener("pointermove", event => {

        if (event.pointerId !== pointerId) return;

        const point = getPoint(event);

        // Ignore tiny movements so ordinary clicks do nothing
        if (!selectionBox) {
            const distance = Math.hypot(
                point.x - startPoint.x,
                point.y - startPoint.y
            );

            if (distance < 5) return;

            hideNoteMenu();

            selectionBox = document.createElement("div");
            selectionBox.className = "marquee-selection-box";
            notesSection.appendChild(selectionBox);
        }

        updateSelectionBox(event);
    });

    // Commit the selection when the mouse is released
    notesSection.addEventListener("pointerup", event => {

        if (event.pointerId !== pointerId) return;

        if (selectionBox) {
            updateSelectionBox(event);

            const intersectingIds = getIntersectingNotes().map(note =>
                Number(note.dataset.noteId)
            );

            // Add all intersecting notes, automatically expanding Trigger groups
            selectNotesByIds(intersectingIds, false);
        }

        cleanup();
    });

    // Cancel an interrupted drag
    notesSection.addEventListener("pointercancel", event => {
        if (event.pointerId === pointerId) {
            cleanup();
        }
    });
}