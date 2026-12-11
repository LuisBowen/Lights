
import { selectedNoteIds } from "./noteManager.js";


//
// 1. MENU CONFIGURATION
//

const submenus = {
    forward: {
        button: "forwardMenuButton",
        submenu: "forwardSubmenu",
        label: "Push Forward"
    },
    back: {
        button: "backMenuButton",
        submenu: "backSubmenu",
        label: "Push Backward"
    },
    lengthen: {
        button: "lengthenMenuButton",
        submenu: "lengthenSubmenu",
        label: "Lengthen"
    },
    shorten: {
        button: "shortenMenuButton",
        submenu: "shortenSubmenu",
        label: "Shorten"
    },
    addEvent : {
        button: "addEventButton",
        submenu: "addEventSubmenu",
        label:"Add Event"
    }
};



//
// 2. MENU VISIBILITY AND POSITIONING
//

// Collapse all submenus and restore their labels
function resetSubmenus() {

    for (const config of Object.values(submenus)) {

        document.getElementById(config.submenu).hidden = true;

        document.getElementById(config.button).textContent =
            config.label + " ▸";
    }
}


// Display the note menu near the mouse cursor
export function showNoteMenu(x, y, mode = "notes") {

    const menu = document.getElementById("noteMenu");
    const deleteButton = document.getElementById("deleteNoteButton");

    
    // Restore the menu to its initial collapsed state
    resetSubmenus();

    // Show only Add Event when opened by a falling Trigger
    menu.classList.toggle(
        "trigger-only",
        mode === "trigger"
    );


    // Adjust the delete label based on selection count
    deleteButton.textContent = selectedNoteIds.size === 1
        ? "Delete note"
        : "Delete selected notes";

    menu.hidden = false;

    // Keep the menu inside the browser window
    const rect = menu.getBoundingClientRect();

    menu.style.left = Math.max(
        8,
        Math.min(x + 8, window.innerWidth - rect.width - 8)
    ) + "px";

    menu.style.top = Math.max(
        8,
        Math.min(y + 8, window.innerHeight - rect.height - 8)
    ) + "px";
}


// Hide the menu and reset its submenus
export function hideNoteMenu() {

    document.getElementById("noteMenu").hidden = true;
    resetSubmenus();
}



//
// 3. MENU INITIALIZATION AND EVENT HANDLING
//

export function initializeNoteMenu(
    onDelete,
    onMove,
    onResize,
    onAddEvent = () => {}
) {

    const menu = document.getElementById("noteMenu");
    const deleteButton = document.getElementById("deleteNoteButton");

    // Map movement buttons to their corresponding actions
    const moveButtons = {
        pushQuarterButton: "forwardQuarter",
        pushEighthButton: "forwardEighth",
        pushSixteenthButton: "forwardSixteenth",

        pushBackQuarterButton: "backQuarter",
        pushBackEighthButton: "backEighth",
        pushBackSixteenthButton: "backSixteenth"
    };


    // Map resizing buttons to their corresponding actions
    const resizeButtons = {
        lengthenQuarterButton: "lengthenQuarter",
        lengthenEighthButton: "lengthenEighth",
        lengthenSixteenthButton: "lengthenSixteenth",

        shortenQuarterButton: "shortenQuarter",
        shortenEighthButton: "shortenEighth",
        shortenSixteenthButton: "shortenSixteenth"
    };

    // Map Add Event submenu buttons to future actions
    const addEventButtons = {
        addEventOptionA: "onPress",
        addEventOptionB: "onRelease"
    };


    // Expand or collapse the selected submenu
    function toggleSubmenu(direction) {

        const config = submenus[direction];
        const submenu = document.getElementById(config.submenu);

        const shouldOpen = submenu.hidden;

        resetSubmenus();

        if (shouldOpen) {
            submenu.hidden = false;
        }

        document.getElementById(config.button).textContent =
            config.label + (shouldOpen ? " ▾" : " ▸");

        // Keep expanded menu inside the browser window
        const rect = menu.getBoundingClientRect();

        if (rect.bottom > window.innerHeight - 8) {
            menu.style.top = Math.max(
                8,
                window.innerHeight - rect.height - 8
            ) + "px";
        }
    }



    // Connect a group of action buttons to its callback
    function registerActionButtons(buttons, callback) {

        for (const [buttonId, action] of Object.entries(buttons)) {

            const button = document.getElementById(buttonId);

            button.addEventListener("click", () => {
                callback(action);
                hideNoteMenu();
            });
        }
    }



    //
    // 4. EVENT LISTENERS
    //

    // Submenu navigation
    for (const [direction, config] of Object.entries(submenus)) {

        document.getElementById(config.button)
            .addEventListener("click", () => {
                toggleSubmenu(direction);
            });
    }


    // Note movement and resizing
    registerActionButtons(moveButtons, onMove);
    registerActionButtons(resizeButtons, onResize);
    registerActionButtons(addEventButtons, onAddEvent);

    // Delete selected notes
    deleteButton.addEventListener("click", () => {
        onDelete();
        hideNoteMenu();
    });


    // Close menu when clicking outside
    document.addEventListener("pointerdown", (event) => {

        if (
            !menu.contains(event.target) &&
            !event.target.closest(".falling-note")
        ) {
            hideNoteMenu();
        }
    });


    // Close menu when Escape is pressed
    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape") {
            hideNoteMenu();
        }
    });
}
