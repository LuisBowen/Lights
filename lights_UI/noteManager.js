
//
// 1. NOTE DATA AND SELECTION STATE
//

export const notesById = new Map();
export const selectedNoteIds = new Set();


// Initialize notes, assign unique IDs, and reset selection
export function initializeNotes(notes) {

    notesById.clear();
    selectedNoteIds.clear();

    notes.forEach((note, index) => {
        note.id = index;
        note.pitchName = numberToPitchName(note.note);
        note.trigger = null;
        notesById.set(note.id, note);
    });
}

function numberToPitchName(number) {
    const notesOrdered = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    let pitch = notesOrdered[number % 12];
    let octave = (Math.floor(number / 12) - 1).toString();
    return (pitch + octave);
}


export function toggleNoteSelection(id) {

    const groupIds = getGroupedNoteIds(id);
    if (groupIds.length === 0) return;

    // If the entire group is selected, deselect it.
    // Otherwise, select every member.
    const alreadySelected = groupIds.every(memberId =>
        selectedNoteIds.has(memberId)
    );

    for (const memberId of groupIds) {

        if (alreadySelected) {
            selectedNoteIds.delete(memberId);
        } else {
            selectedNoteIds.add(memberId);
        }
    }

    document.dispatchEvent(
        new Event("note-selection-changed")
    );
}


// Delete selected notes and return their IDs
export function deleteSelectedNotes(notes) {

    const deletedIds = [...selectedNoteIds];

    for (let i = notes.length - 1; i >= 0; i--) {

        if (selectedNoteIds.has(notes[i].id)) {
            notesById.delete(notes[i].id);
            notes.splice(i, 1);
        }
    }

    selectedNoteIds.clear();
    document.dispatchEvent(
        new Event("note-selection-changed")
    );

    return deletedIds;
}



//
// 2. MUSICAL TIMING UTILITIES
//

// Calculate the duration of a note subdivision in seconds
function getSubdivisionInterval(bpm, subdivision) {
    return (60 / bpm) * (4 / subdivision);
}



//
// 3. NOTE MOVEMENT
//

// Move selected note start times to the next grid boundary
// in the specified direction
function moveSelectedNotes(bpm, subdivision, direction) {

    const interval = getSubdivisionInterval(bpm, subdivision);
    const updatedNotes = [];

    for (const id of selectedNoteIds) {

        const note = notesById.get(id);
        if (!note) continue;

        const position = note.startTime / interval;

        let gridIndex;

        if (direction === "forward") {
            gridIndex = Math.ceil(position - 1e-9) - 1;
        } else {
            gridIndex = Math.floor(position + 1e-9) + 1;
        }

        const newStartTime = Math.max(
            0,
            Number((gridIndex * interval).toFixed(9))
        );

        if (Math.abs(newStartTime - note.startTime) > 1e-8) {
            note.startTime = newStartTime;
            updatedNotes.push(note);
        }
    }

    return updatedNotes;
}


// Move notes earlier in the song
export function pushSelectedNotesForwardQuarter(bpm) {
    return moveSelectedNotes(bpm, 4, "forward");
}

export function pushSelectedNotesForwardEighth(bpm) {
    return moveSelectedNotes(bpm, 8, "forward");
}

export function pushSelectedNotesForwardSixteenth(bpm) {
    return moveSelectedNotes(bpm, 16, "forward");
}


// Move notes later in the song
export function pushSelectedNotesBackQuarter(bpm) {
    return moveSelectedNotes(bpm, 4, "back");
}

export function pushSelectedNotesBackEighth(bpm) {
    return moveSelectedNotes(bpm, 8, "back");
}

export function pushSelectedNotesBackSixteenth(bpm) {
    return moveSelectedNotes(bpm, 16, "back");
}



//
// 4. NOTE RESIZING
//

// Move selected note endpoints to the next grid boundary
// while keeping their start times unchanged
function resizeSelectedNotes(bpm, subdivision, direction) {

    const interval = getSubdivisionInterval(bpm, subdivision);
    const updatedNotes = [];

    for (const id of selectedNoteIds) {

        const note = notesById.get(id);
        if (!note) continue;

        const endTime = note.startTime + note.duration;
        const gridPosition = endTime / interval;

        let gridIndex;

        if (direction === "lengthen") {
            gridIndex = Math.floor(gridPosition + 1e-9) + 1;
        } else {
            gridIndex = Math.ceil(gridPosition - 1e-9) - 1;
        }

        const newEndTime =
            Number((gridIndex * interval).toFixed(9));

        // Prevent zero or negative note durations
        if (newEndTime <= note.startTime + 1e-9) {
            continue;
        }

        const newDuration =
            Number((newEndTime - note.startTime).toFixed(9));

        if (Math.abs(newDuration - note.duration) > 1e-9) {
            note.duration = newDuration;
            updatedNotes.push(note);
        }
    }

    return updatedNotes;
}


// Extend note endpoints later in the song
export function lengthenSelectedNotesQuarter(bpm) {
    return resizeSelectedNotes(bpm, 4, "lengthen");
}

export function lengthenSelectedNotesEighth(bpm) {
    return resizeSelectedNotes(bpm, 8, "lengthen");
}

export function lengthenSelectedNotesSixteenth(bpm) {
    return resizeSelectedNotes(bpm, 16, "lengthen");
}


// Move note endpoints earlier in the song
export function shortenSelectedNotesQuarter(bpm) {
    return resizeSelectedNotes(bpm, 4, "shorten");
}

export function shortenSelectedNotesEighth(bpm) {
    return resizeSelectedNotes(bpm, 8, "shorten");
}

export function shortenSelectedNotesSixteenth(bpm) {
    return resizeSelectedNotes(bpm, 16, "shorten");
}


// Return the IDs of every note belonging to the same Trigger.
// For unassigned notes, return only the requested note's ID.
export function getGroupedNoteIds(id) {

    const note = notesById.get(id);
    if (!note) return [];

    if (note.inTrigger && note.trigger) {
        return note.trigger.notes.map(member => member.id);
    }

    return [id];
}

// Select a collection of note IDs.
// When replaceSelection is true, clear previous selections first.
export function selectNotesByIds(ids, replaceSelection = true) {

    if (replaceSelection) {
        selectedNoteIds.clear();
    }

    for (const id of ids) {

        // Automatically include the entire Trigger group
        const groupIds = getGroupedNoteIds(id);

        for (const memberId of groupIds) {
            selectedNoteIds.add(memberId);
        }
    }

    document.dispatchEvent(
        new Event("note-selection-changed")
    );
}
