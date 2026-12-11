import {
    selectedNoteIds,
    notesById,
    selectNotesByIds
} from "./noteManager.js";


export function initializeEventMenu() {

    const menu = document.querySelector(".event-menu");
    const sections = menu.querySelectorAll(".event-menu-section");

    sections.forEach(section => {

        const button = section.querySelector(".event-menu-header");

        button.addEventListener("click", () => {

            // Clicking an expanded section collapses it
            const shouldOpen = !section.classList.contains("is-open");

            // Ensure only one section can be expanded
            sections.forEach(item => {

                const isOpen = shouldOpen && item === section;

                item.classList.toggle("is-open", isOpen);

                const header = item.querySelector(".event-menu-header");
                const workspace = item.querySelector(".event-menu-workspace");

                header.setAttribute("aria-expanded", String(isOpen));
                workspace.hidden = !isOpen;
            });

            // Change the parent layout
            menu.classList.toggle("has-open", shouldOpen);
        });
    });
}

// Initialize the scrollable Trigger list and its controls
export function initializeTriggerPanel(triggerList, onCreate, onDelete) {

    const list = document.getElementById("triggerPanelList");
    const createButton = document.getElementById("createTriggerButton");
    const deleteButton = document.getElementById("deleteTriggerButton");

    let selectedTrigger = null;

    // Associate Trigger objects with their list buttons
    const rows = new Map();


    // Update button availability
    function updateButtons() {

        const containsAssignedNotes = [...selectedNoteIds].some(id =>
            notesById.get(id)?.inTrigger
        );

        createButton.disabled =
            selectedNoteIds.size === 0 || containsAssignedNotes;
        deleteButton.disabled = selectedTrigger === null;
    }


    // Highlight the selected Trigger in the list
    function updateSelection() {

        for (const [trigger, button] of rows) {

            const isSelected = trigger === selectedTrigger;

            button.classList.toggle("is-selected", isSelected);
            button.setAttribute("aria-pressed", String(isSelected));
        }

        updateButtons();
    }


    // Rebuild the list in linked-list order
    function refresh() {

        // Clear the selection if its Trigger was deleted
        if (
            selectedTrigger !== null &&
            triggerList.getIndexOf(selectedTrigger) === -1
        ) {
            selectedTrigger = null;
        }

        const previousScroll = list.scrollTop;
        const fragment = document.createDocumentFragment();

        rows.clear();

        let current = triggerList.head;
        let index = 1;

        while (current !== null) {

            const trigger = current;

            // Each row is a selectable Trigger icon
            const button = document.createElement("button");
            button.type = "button";
            button.className = "trigger-panel-item";

            const number = document.createElement("span");
            number.className = "trigger-panel-number";
            number.textContent = index;

            const pitches = document.createElement("span");
            pitches.className = "trigger-panel-pitches";

            pitches.textContent = trigger.notes
                .map(note => note.pitchName)
                .join(" ");

            button.title = `Trigger ${index}: ${pitches.textContent}`;

            button.append(number, pitches);

            button.addEventListener("click", () => {

                selectedTrigger = selectedTrigger === trigger
                    ? null
                    : trigger;

                if (selectedTrigger) {

                    // Select this Trigger's notes in the piano visualizer
                    selectNotesByIds(
                        selectedTrigger.notes.map(note => note.id)
                    );

                } else {

                    // Deselect the notes when the list item is deselected
                    selectNotesByIds([]);
                }

                updateSelection();
            });

            rows.set(trigger, button);
            fragment.appendChild(button);

            current = current.next;
            index++;
        }

        list.replaceChildren(fragment);
        list.scrollTop = previousScroll;

        updateSelection();
    }


    // Create a Trigger from piano-selected notes
    createButton.addEventListener("click", () => {

        if (createButton.disabled) return;

        onCreate();
        refresh();
    });


    // Delete the Trigger selected in this list
    deleteButton.addEventListener("click", () => {

        if (selectedTrigger === null) return;

        onDelete(selectedTrigger);

        selectedTrigger = null;
        refresh();
    });


    // React to selection changes in the piano visualizer
    document.addEventListener(
        "note-selection-changed",
        updateButtons
    );


    // Initialize the empty panel
    refresh();

    return { refresh };
}