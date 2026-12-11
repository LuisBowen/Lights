// Maximum number of lights in a strand
const MAX_STRAND_LENGTH = 100;
const DEFAULT_NOTE_GROUP_NUMBER = 1;
import { triggerList } from "./triggers.js";
import {
    LightingEvent,
    lightingEventList,
    deleteLightingEvent
} from "./lightingEvent.js";
export async function initializeAddEventDialog(
    onLightingEventCreated = () => {}
) {

    // Load the dialog's HTML
    const response = await fetch("./eventDialog.html");

    if (!response.ok) {
        throw new Error("Failed to load eventDialog.html");
    }

    const html = await response.text();

    // Insert the dialog into the existing page
    const template = document.createElement("template");
    template.innerHTML = html;

    document.body.appendChild(template.content);

    // Get dialog elements
    const dialog = document.getElementById("addEventDialog");
    const closeButton = document.getElementById("closeAddEventDialog");
    // Primary and secondary trigger elements
    const primaryTime = dialog.querySelector("#dialogPrimaryTime");
    const secondaryTime = dialog.querySelector("#dialogSecondaryTime");

    const primaryTrigger = dialog.querySelector("#dialogPrimaryTrigger");
    const secondaryTrigger = dialog.querySelector("#dialogSecondaryTrigger");

    const primaryNotes = dialog.querySelector("#dialogPrimaryNotes");
    const secondaryNotes = dialog.querySelector("#dialogSecondaryNotes");

    // Event configuration
    const colorSelect = dialog.querySelector("#dialogColorSelect");
    const lightSelect = dialog.querySelector("#dialogLightSelect");
    const enterButton = dialog.querySelector("#createLightingEventButton");

    // Trigger selection popup
    const triggerPicker = document.getElementById("triggerPickerDialog");
    const triggerPickerTitle = document.getElementById("triggerPickerTitle");
    const triggerPickerList = document.getElementById("triggerPickerList");
    const closeTriggerPicker = document.getElementById("closeTriggerPicker");

    // Currently assigned Trigger objects
    let startTrigger = null;
    let stopTrigger = null;

    // Footer elements
    const dialogContent = dialog.querySelector(".add-event-dialog-content");
    const footerToggle = dialog.querySelector("#toggleEventDialogFooter");
    //~ const footerWorkspace = dialog.querySelector("#eventDialogFooterWorkspace");
    const footerWorkspace = dialog.querySelector("#effectSelect");
    // Strand range controls shared by single-light and all-light modes.
    const applyToAllLights = dialog.querySelector("#applyToAllLights");
    const singleFields = dialog.querySelector(
        ".add-event-dialog-fields.single-light-control"
    );
    const singleRangeRow = dialog.querySelector(
        ".strand-range-row.single-light-control"
    );
    const allLightControls = dialog.querySelector("#allLightControls");

    // Each strand gets independent range state, including a remembered
    // custom selection when "Use Full Strand" is checked.
    function createRangeController(row) {
        const startInput = row.querySelector('[aria-label="Start light"]');
        const endInput = row.querySelector('[aria-label="End light"]');
        const fullCheckbox = row.querySelector('input[type="checkbox"]');
        const steppers = row.querySelectorAll(".strand-range-stepper button");

        let customStart = 2;
        let customEnd = Math.min(54, MAX_STRAND_LENGTH);

        function update() {
            const full = fullCheckbox.checked;
            const start = full ? 1 : customStart;
            const end = full ? MAX_STRAND_LENGTH : customEnd;

            startInput.value = start;
            endInput.value = end;
            startInput.min = 1;
            startInput.max = end - 1;
            endInput.min = start + 1;
            endInput.max = MAX_STRAND_LENGTH;
            startInput.disabled = full;
            endInput.disabled = full;

            steppers.forEach(button => {
                const next = button.dataset.field === "start"
                    ? customStart + Number(button.dataset.delta)
                    : customEnd + Number(button.dataset.delta);

                const valid = button.dataset.field === "start"
                    ? next >= 1 && next < customEnd
                    : next > customStart && next <= MAX_STRAND_LENGTH;

                button.disabled = full || !valid;
            });
        }

        function commit(field) {
            const input = field === "start" ? startInput : endInput;
            const value = Number(input.value);

            if (input.value.trim() !== "" && Number.isFinite(value)) {
                if (field === "start") {
                    customStart = Math.max(
                        1, Math.min(Math.trunc(value), customEnd - 1)
                    );
                } else {
                    customEnd = Math.max(
                        customStart + 1,
                        Math.min(Math.trunc(value), MAX_STRAND_LENGTH)
                    );
                }
            }
            update();
        }

        startInput.addEventListener("change", () => commit("start"));
        endInput.addEventListener("change", () => commit("end"));

        steppers.forEach(button => {
            button.addEventListener("click", () => {
                if (fullCheckbox.checked) return;

                const delta = Number(button.dataset.delta);
                if (button.dataset.field === "start") {
                    customStart += delta;
                } else {
                    customEnd += delta;
                }
                update();
            });
        });

        fullCheckbox.addEventListener("change", update);
        update();

        return {
            getRange() {
                // Incorporate manual edits even if a field hasn't blurred yet.
                if (!fullCheckbox.checked) {
                    commit("start");
                    commit("end");
                }
                return {
                    rangeBottom: fullCheckbox.checked ? 1 : customStart,
                    rangeTop: fullCheckbox.checked ? MAX_STRAND_LENGTH : customEnd
                };
            },
            reset() {
                fullCheckbox.checked = true;
                update();
            }
        };
    }

    const singleRangeController = createRangeController(singleRangeRow);

    // Build one color / fixed-light pair per destination, reusing the
    // existing dropdown options and strand-range controls.
    const allLightRows = [
        { name: "strand1", light: 1 },
        { name: "strand2", light: 2 },
        { name: "dmx", light: 3 }
    ].map(({ name, light }) => {
        const group = document.createElement("div");
        group.className = "all-light-group";

        const fields = singleFields.cloneNode(true);
        fields.classList.remove("single-light-control");

        const color = fields.querySelector("#dialogColorSelect");
        color.removeAttribute("id");
        color.setAttribute("aria-label", `Color for ${name}`);
        color.value = "";

        const fixedLight = fields.querySelector("#dialogLightSelect");
        fixedLight.removeAttribute("id");
        fixedLight.setAttribute("aria-label", `Light: ${name}`);
        fixedLight.value = name;
        fixedLight.disabled = true;

        group.appendChild(fields);

        let rangeController = null;
        if (light !== 3) {
            const rangeRow = singleRangeRow.cloneNode(true);
            rangeRow.classList.remove("single-light-control");
            rangeRow.querySelectorAll("[id]").forEach(el => {
                el.removeAttribute("id");
            });
            group.appendChild(rangeRow);
            rangeController = createRangeController(rangeRow);
        }

        allLightControls.appendChild(group);
        return { name, light, color, rangeController };
    });

    function updateLightMode() {
        const all = applyToAllLights.checked;
        singleFields.hidden = all;
        singleRangeRow.hidden = all;
        allLightControls.hidden = !all;
        dialog.classList.toggle("all-lights", all);
    }

    applyToAllLights.addEventListener("change", updateLightMode);
    updateLightMode();

    //
    // ------------------------------------------------------------
    // PRIMARY AND SECONDARY TRIGGER CONTROLS
    //

//
// PRIMARY AND SECONDARY TRIGGERS
//

    let primaryMode = "ON PRESS";
    let secondaryMode = "ON PRESS";


    // Toggle between the two trigger states
    function toggleTriggerMode(mode) {
        return mode === "ON PRESS"
            ? "ON RELEASE"
            : "ON PRESS";
    }


    // Update the label and color of a trigger
    function updateTrigger(button, mode) {

        button.textContent = mode;

        button.classList.toggle(
            "is-release",
            mode === "ON RELEASE"
        );
    }


    // Click the primary trigger
    primaryTrigger.addEventListener("click", () => {

        primaryMode = toggleTriggerMode(primaryMode);
        updateTrigger(primaryTrigger, primaryMode);

    });


    // Click the secondary trigger
    secondaryTrigger.addEventListener("click", () => {

        secondaryMode = toggleTriggerMode(secondaryMode);
        updateTrigger(secondaryTrigger, secondaryMode);

    });
        
        //
    // NOTE GROUP CONTROLS
    //

    function updateNoteGroup(button, pitchNames) {

        const numberElement = button.querySelector(
            ".dialog-note-number"
        );

        const notesElement = button.querySelector(
            ".dialog-note-values"
        );

        const pitchText = pitchNames.length
            ? pitchNames.join(" ")
            : "--";

        numberElement.textContent = DEFAULT_NOTE_GROUP_NUMBER;
        notesElement.textContent = pitchText;

        // Display the complete note list on hover
        button.title = pitchText;
    }


    //
    // TRIGGER SELECTION POPUP
    //

    // Display the assigned Trigger inside a note-group button
    function displayTrigger(button, trigger) {

        const index = triggerList.getIndexOf(trigger);

        updateNoteGroup(
            button,
            trigger.notes.map(note => note.pitchName)
        );

        button.querySelector(".dialog-note-number").textContent =
            index + 1;
    }


    // Open the popup for selecting a start or stop Trigger
    function openTriggerPicker(which) {

        const selectingStart = which === "start";

        triggerPickerTitle.textContent = selectingStart
            ? "Select Start Trigger"
            : "Select Stop Trigger";

        // Rebuild the available options using linked-list order
        triggerPickerList.replaceChildren();

        const startIndex = triggerList.getIndexOf(startTrigger);
        const stopIndex = triggerList.getIndexOf(stopTrigger);

        let current = triggerList.head;
        let index = 0;

        while (current !== null) {

            const trigger = current;

            // Enforce start index <= stop index
            const valid = selectingStart
                ? index <= stopIndex
                : index >= startIndex;

            if (valid) {

                const option = document.createElement("button");
                option.type = "button";
                option.className = "trigger-picker-choice";

                const number = document.createElement("span");
                number.className = "trigger-picker-number";
                number.textContent = index + 1;

                const pitches = document.createElement("span");
                pitches.className = "trigger-picker-pitches";

                pitches.textContent = trigger.notes
                    .map(note => note.pitchName)
                    .join(" ");

                option.append(number, pitches);

                const currentlyAssigned = selectingStart
                    ? startTrigger === trigger
                    : stopTrigger === trigger;

                option.classList.toggle(
                    "is-selected",
                    currentlyAssigned
                );

                option.addEventListener("click", () => {

                    if (selectingStart) {
                        startTrigger = trigger;
                        displayTrigger(primaryNotes, trigger);
                    } else {
                        stopTrigger = trigger;
                        displayTrigger(secondaryNotes, trigger);
                    }

                    triggerPicker.close();
                });

                triggerPickerList.appendChild(option);
            }

            current = current.next;
            index++;
        }

        triggerPicker.showModal();
    }


    // Open the corresponding picker
    primaryNotes.addEventListener("click", () => {
        openTriggerPicker("start");
    });

    secondaryNotes.addEventListener("click", () => {
        openTriggerPicker("stop");
    });


    // Close the popup without changing the assigned Trigger
    closeTriggerPicker.addEventListener("click", () => {
        triggerPicker.close();
    });

    //
    // TIMING INPUT VALIDATION
    //

    const timingInputs = [primaryTime, secondaryTime];

    function normalizeTimingInput(input) {

        const fallback = Number(input.defaultValue);

        const parsed = input.value.trim() === ""
            ? fallback
            : Number(input.value);

        const value = Number.isFinite(parsed)
            ? parsed
            : fallback;

        // Enforce 0.00 through 30.00, rounded to hundredths
        const normalized = Math.round(
            Math.max(0, Math.min(30, value)) * 100
        ) / 100;

        input.value = normalized.toFixed(2);
    }

    timingInputs.forEach(input => {

        input.addEventListener("change", () => {
            normalizeTimingInput(input);
        });

        input.addEventListener("blur", () => {
            normalizeTimingInput(input);
        });
    });


    //
    // EXPANDABLE FOOTER
    //

    function setFooterExpanded(expanded) {
        dialogContent.classList.toggle("footer-expanded", expanded);
        footerToggle.setAttribute(
            "aria-expanded",
            String(expanded)
        );
        footerToggle.textContent = expanded
            ? "Collapse Effects ▾"
            : "Expand Effects ▴";
        footerWorkspace.hidden = !expanded;
    }

    footerToggle.addEventListener("click", () => {

        const expanded = dialogContent.classList.contains("footer-expanded");

        setFooterExpanded(!expanded);
    });


    // Close button
    closeButton.addEventListener("click", () => {
        dialog.close();
    });

    //
    // CREATE LIGHTING EVENT
    //

    enterButton.addEventListener("click", () => {
        normalizeTimingInput(primaryTime);
        normalizeTimingInput(secondaryTime);

        const lightNumbers = { strand1: 1, strand2: 2, dmx: 3 };
        const configurations = applyToAllLights.checked
            ? allLightRows.map(({ name, light, color, rangeController }) => ({
                name,
                light,
                color: color.value,
                // DMX ignores strand ranges, but LightingEvent requires integers.
                ...(rangeController?.getRange() ?? {
                    rangeBottom: 1,
                    rangeTop: MAX_STRAND_LENGTH
                })
            }))
            : [{
                name: lightSelect.value,
                light: lightNumbers[lightSelect.value],
                color: colorSelect.value,
                ...singleRangeController.getRange()
            }];

        // Collect every event so the linked-list additions can be undone
        // together if any light is already owned or validation fails.
        const created = [];

        try {
            for (const config of configurations) {
                if (!config.light || !config.color) {
                    throw new Error(
                        `Please select a color and light for ${config.name || "the event"}.`
                    );
                }
            }

            const startIndex = triggerList.getIndexOf(startTrigger);
            const stopIndex = triggerList.getIndexOf(stopTrigger);
          
            if (
                startIndex === -1 ||
                stopIndex === -1 ||
                stopIndex < startIndex
            ) {
                throw new Error("Invalid start/stop Trigger order.");
            }

            const startDelay = Number(primaryTime.value);
            const stopDelay = Number(secondaryTime.value);
            const startType = primaryMode === "ON PRESS" ? "P" : "R";
            const stopType = secondaryMode === "ON PRESS" ? "P" : "R";
            if((startTrigger === stopTrigger) && (startType === "P") && (stopType === "P")){
                if (stopDelay <= startDelay) {throw new Error("Stop delay must be ggreater than start delay");}
                }
                else if (startTrigger !== stopTrigger){
                    const startTime = startTrigger.startTime+ startDelay;
                    const stopTime = stopTrigger.startTime + stopDelay;
                    if (stopTime <= startTime) {
                        throw new Error ("Stop time myst be after startTime");
                    }
            }
            
            
            
            //~ if (
                //~ startTrigger.startTime + startDelay >=
                //~ stopTrigger.startTime + stopDelay
            //~ ) {
                //~ throw new Error("Stop time must be after start time.");
            //~ }

            const common = {
                startTrigger,
                stopTrigger,
                startDelay,
                stopDelay,
                startType,
                stopType,
                data: effectSelect.value || "-"
            };

            // Construct in light-number order, then insert in sorted order.
            // The linked list already breaks equal-time ties by light number.
            for (const config of configurations) {
                const event = new LightingEvent({
                    ...common,
                    light: config.light,
                    color: config.color,
                    rangeBottom: config.rangeBottom,
                    rangeTop: config.rangeTop, 
                });

                created.push(event);
                lightingEventList.addSorted(event);
            }

            // Only render after all events have been created successfully.
            for (const event of created) {
                onLightingEventCreated(event);
            }

            console.log("LightingEvents created:", created);
            dialog.close();

        } catch (error) {
            for (const event of [...created].reverse()) {
                deleteLightingEvent(event);
            }

            console.error("LightingEvent creation failed:", error);
            window.alert("LightingEvent creation failed: " + error.message);
        }
    });


    return function openAddEventDialog(action, trigger) {


        // Determine which right-click menu option was selected
        const initialMode = action === "onRelease"
            ? "ON RELEASE"
            : "ON PRESS";


        // Both triggers begin in the same state
        primaryMode = initialMode;
        secondaryMode = initialMode;

        updateTrigger(primaryTrigger, primaryMode);
        updateTrigger(secondaryTrigger, secondaryMode);


       // Both columns initially use the Trigger that opened the dialog
        startTrigger = trigger;
        stopTrigger = trigger;

        // Display the correct indices and pitch names
        displayTrigger(primaryNotes, startTrigger);
        displayTrigger(secondaryNotes, stopTrigger);

        // Preserve the distinct time defaults
        primaryTime.value = "0.00";
        secondaryTime.value = "0.50";

        // Reset the secondary trigger
        // secondaryMode = null;
        // updateSecondaryTrigger();

        // Reset the footer to its collapsed state
        setFooterExpanded(false);
        effectSelect.value = "";

        // Restore the default full-strand setting
        singleRangeController.reset();
        applyToAllLights.checked = false;
        allLightRows.forEach(row => {
            row.color.value = "";
            row.rangeController?.reset();
        });
        updateLightMode();

        dialog.showModal();
    };
}
