import {
    notesById}from "./noteManager.js";


// Find the first moment when every note is playing.
// Return -1 if the notes do not overlap.
export function findFirstCommonPlayTime(notes) {

    if (!Array.isArray(notes) || notes.length === 0) {
        return -1;
    }

    let latestStart = -Infinity;
    let earliestEnd = Infinity;

    for (const note of notes) {

        if (
            !note ||
            !Number.isFinite(note.startTime) ||
            !Number.isFinite(note.duration) ||
            note.duration <= 0
        ) {
            return -1;
        }

        const endTime = note.startTime + note.duration;

        latestStart = Math.max(latestStart, note.startTime);
        earliestEnd = Math.min(earliestEnd, endTime);
    }

    // Notes must overlap for a positive amount of time.
    if (latestStart >= earliestEnd) {
        return -1;
    }

    return latestStart;
}


export function findLastReleaseTime(notes) {
    if (!Array.isArray(notes) || notes.length === 0) {
        return -1;
    }
    let latestEnd = -Infinity;
    for (const note of notes) {
        if (
            !note ||
            !Number.isFinite(note.startTime) ||
            !Number.isFinite(note.duration) ||
            note.duration <= 0
        ) {
            return -1;
        }
        const endTime = note.startTime + note.duration;
        latestEnd = Math.max(latestEnd, endTime);
    }
    return latestEnd;
}



// A Trigger owns references to complete note objects created by initializeNotes().
export class Trigger {
    constructor(notes, data = {}) {
        if (!Array.isArray(notes) || notes.length === 0) {throw new Error("A Trigger requires at least one note.");}
        if (new Set(notes).size !== notes.length) {throw new Error("A note cannot appear twice in the same Trigger.");}

        if (notes[0] === -1) {
            this.notes = null;
            this.startTime = null;
            this.endTime = null;
        } else{
            for (const note of notes) {
                if (!note || typeof note !== "object" ||
                    !Number.isFinite(note.startTime)) {
                    throw new TypeError("Every note must be an object with a valid startTime.");
                }
                if (note.inTrigger === true) {
                    throw new Error("This note already belongs to a Trigger.");
                }
            }
            // Ensure every note is playing at the same moment
            const commonStartTime = findFirstCommonPlayTime(notes);
            const endPoint = findLastReleaseTime(notes);
            if (commonStartTime === -1) {
                throw new Error(
                    "Cannot create Trigger: selected notes do not all overlap."
                );
            }

            // Copy the array, NOT the note objects: references stay shared.
            this.notes = [...notes];
            this.startTime = commonStartTime;
            this.endTime = endPoint;
            for (const note of this.notes) {
                note.inTrigger = true;
                note.trigger = this;
            }
        }
        // Validate every note before changing any inTrigger flags.
        
        this.data = data;
        this.next = null;
        this._list = null;
        this._deleted = false;
    }

    // Use after editing any member note's startTime.
    refreshStartTime() {

        if (this._deleted) {
            throw new Error("Cannot refresh a deleted Trigger.");
        }

        const newStartTime = findFirstCommonPlayTime(this.notes);

        if (newStartTime === -1) {
            throw new Error(
                "Trigger is invalid: its notes no longer overlap."
            );
        }

        this.startTime = newStartTime;

        return this.startTime;
    }
}

export class TriggerLinkedList {
    constructor() {
        this.head = null;
        this.tail = null;
        this.length = 0;
    }

    // Append only when startTime is >= the current tail's startTime.
    addtoTail(trigger) {
        this._validateNewTrigger(trigger);
        if (this.tail && trigger.startTime < this.tail.startTime) {
            throw new RangeError("Appending would break startTime order. Use addSorted().");
        }

        if (this.tail) this.tail.next = trigger;
        else this.head = trigger;

        this.tail = trigger;
        trigger._list = this;
        this.length++;
        return trigger;
    }

    // Prepend only when startTime is <= the current head's startTime.
    addToHead(trigger) {
        this._validateNewTrigger(trigger);
        if (this.head && trigger.startTime > this.head.startTime) {
            throw new RangeError("Prepending would break startTime order. Use addSorted().");
        }

        trigger.next = this.head;
        this.head = trigger;
        if (!this.tail) this.tail = trigger;

        trigger._list = this;
        this.length++;
        return trigger;
    }

    // Insert at a specific zero-based index, preserving startTime order.
    addAtIndex(index, trigger) {
        this._validateIndex(index, true);
        this._validateNewTrigger(trigger);

        if (index === 0) return this.addToHead(trigger);
        if (index === this.length) return this.addtoTail(trigger);

        let previous = this.head;
        for (let i = 0; i < index - 1; i++) previous = previous.next;
        const following = previous.next;

        if (trigger.startTime < previous.startTime ||
            trigger.startTime > following.startTime) {
            throw new RangeError("Insertion would break startTime order. Use addSorted().");
        }

        trigger.next = following;
        previous.next = trigger;
        trigger._list = this;
        this.length++;
        return trigger;
    }

    // Automatically find the correct position. Equal times keep insertion order.
    addSorted(trigger) {
        this._validateNewTrigger(trigger);

        let index = 0;
        let current = this.head;
        while (current && current.startTime <= trigger.startTime) {
            index++;
            current = current.next;
        }
        return this.addAtIndex(index, trigger);
    }

    // Unlink a Trigger without freeing its notes (it can be reinserted).
    removeFromHead() {
        if (!this.head) return null;

        const removed = this.head;
        this.head = removed.next;
        if (!this.head) this.tail = null;

        removed.next = null;
        removed._list = null;
        this.length--;
        return removed;
    }

    removeFromTail() {
        if (!this.tail) return null;
        if (this.head === this.tail) return this.removeFromHead();

        let previous = this.head;
        while (previous.next !== this.tail) previous = previous.next;

        const removed = this.tail;
        previous.next = null;
        this.tail = previous;
        removed._list = null;
        this.length--;
        return removed;
    }

    removeFromIndex(index) {
        this._validateIndex(index, false);
        if (index === 0) return this.removeFromHead();

        let previous = this.head;
        for (let i = 0; i < index - 1; i++) previous = previous.next;

        const removed = previous.next;
        previous.next = removed.next;
        if (removed === this.tail) this.tail = previous;

        removed.next = null;
        removed._list = null;
        this.length--;
        return removed;
    }

    // Return the index of this exact Trigger object, or -1 if absent.
    getIndexOf(trigger) {
        let index = 0;
        let current = this.head;
        while (current) {
            if (current === trigger) return index;
            current = current.next;
            index++;
        }
        return -1;
    }

    // Remove from this list if present and release all its note objects.
    // Can also delete a Trigger that was created but never inserted.
    deleteTrigger(trigger) {
        if (!(trigger instanceof Trigger)) {
            throw new TypeError("Expected a Trigger instance.");
        }
        if (trigger._deleted) return false;
        if (trigger._list && trigger._list !== this) {
            throw new Error("Trigger belongs to another list.");
        }

        const index = this.getIndexOf(trigger);
        if (index !== -1) this.removeFromIndex(index);

        for (const note of trigger.notes) {
            note.inTrigger = false;
            note.trigger = null;
        }
        trigger._deleted = true;
        trigger.next = null;
        return true;
    }

    // Recompute start times and restore order after piano-note edits.
    resort() {
        const triggers = [];
        let current = this.head;
        while (current) {
            current.refreshStartTime();
            triggers.push(current);
            current = current.next;
        }

        triggers.sort((a, b) => a.startTime - b.startTime);
        this.head = triggers[0] ?? null;
        this.tail = triggers[triggers.length - 1] ?? null;
        triggers.forEach((trigger, i) => {
            trigger.next = triggers[i + 1] ?? null;
        });
        return this;
    }

    _validateIndex(index, allowEnd) {
        const max = allowEnd ? this.length : this.length - 1;
        if (!Number.isInteger(index) || index < 0 || index > max) {
            throw new RangeError(`Index must be an integer between 0 and ${max}.`);
        }
    }

    _validateNewTrigger(trigger) {
        if (!(trigger instanceof Trigger)) {
            throw new TypeError("Expected a Trigger instance.");
        }
        //~ if (trigger._deleted || trigger._list !== null || trigger.next !== null) {
        if (trigger._deleted || trigger._list !== null) {
            throw new Error("Trigger is deleted or already belongs to a list.");
        }
    }
}

// Shared, initially empty list for the Lights project.
export const triggerList = new TriggerLinkedList();

// Convenience function: delete a Trigger whether linked or not.
export function deleteTrigger(trigger) {
    if (!(trigger instanceof Trigger)) {
        throw new TypeError("Expected a Trigger instance.");
    }
    return (trigger._list ?? triggerList).deleteTrigger(trigger);
}

export function initializeTriggers(triggers) {

    triggers.forEach((trig, index) => {
        const notes = [];
        for (const noteId of trig.noteIds){
            notes.push(notesById.get(noteId));
        }
        
        let newTrig = new Trigger([-1], trig.data);
        newTrig.notes = notes;
        
        newTrig.startTime = trig.startTime;
        newTrig.endTime = trig.endTime;
        newTrig.next = trig.next;
        for (let note of notes){
            note.trigger = newTrig;}
        triggerList.addSorted(newTrig)
    });
}

