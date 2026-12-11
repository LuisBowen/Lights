
import { Trigger, triggerList } from "./triggers.js";


// ============================================================
// 1. TRIGGER OWNERSHIP AND VALIDATION
// ============================================================

// Tracks which LightingEvent occupies each light for a Trigger.
// Key: Trigger object
// Value: Map(lightNumber -> LightingEvent)
const triggerLightOwners = new WeakMap();


// Validate delay values
function checkDelay(value, name) {

    if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > 30
    ) {
        throw new RangeError(
            `${name} must be a number from 0 to 30.`
        );
    }
}


function getTriggerWithName(triggerName){

}

// Validate Trigger references
function checkTrigger(trigger, name) {
    if (!(trigger instanceof Trigger) || trigger._deleted) {
        throw new TypeError(
            `${name} must be a valid, non-deleted Trigger.`
        );
    }

    if (!Number.isFinite(trigger.startTime)) {
        throw new TypeError(
            `${name} must have a finite startTime.`
        );
    }
}


// Compare LightingEvents for chronological ordering.
// If times match, compare light numbers.
function compareLightingEvents(a, b) {

    return (a.startTime - b.startTime) ||
           (a.light - b.light);
}



// ============================================================
// 2. LIGHTING EVENT CLASS
// ============================================================

export class LightingEvent {

    constructor({
        startTrigger,
        stopTrigger,
        startDelay = 0,
        stopDelay = 0,
        startType,
        stopType,
        light,
        color = "",
        rangeBottom,
        rangeTop, 
        data = "-"
    } = {}) {

        // Validate Trigger objects
        checkTrigger(startTrigger, "startTrigger");
        checkTrigger(stopTrigger, "stopTrigger");

        // Validate delays
        checkDelay(startDelay, "startDelay");
        checkDelay(stopDelay, "stopDelay");

        if (!["P", "R"].includes(startType)) {
            throw new Error("startType must be 'P' or 'R'.");
        }

        if (!["P", "R"].includes(stopType)) {
            throw new Error("stopType must be 'P' or 'R'.");
        }

        // Light must be 1, 2, or 3
        if (![1, 2, 3].includes(light)) {
            throw new RangeError(
                "light must be 1, 2, or 3."
            );
        }

        // Color must be a string
        if (typeof color !== "string") {
            throw new TypeError(
                "color must be a string."
            );
        }

        // Range boundaries must be integers
        if (
            !Number.isInteger(rangeBottom) ||
            !Number.isInteger(rangeTop)
        ) {
            throw new TypeError(
                "rangeBottom and rangeTop must be integers."
            );
        }


        // A Trigger can be used for both start and stop.
        // Using a Set ensures we only count it once.
        const uniqueTriggers = new Set([
            startTrigger,
            stopTrigger
        ]);


        // Check ownership BEFORE modifying anything.
        // One Trigger cannot belong to two LightingEvents
        // that use the same light.
        for (const trigger of uniqueTriggers) {

            const owners = triggerLightOwners.get(trigger);

            if (owners?.has(light)) {
                throw new Error(
                    `This Trigger already belongs to a LightingEvent on light ${light}.`
                );
            }
        }


        // Instance variables
        this.startTrigger = startTrigger;
        this.stopTrigger = stopTrigger;

        this.startDelay = startDelay;
        this.stopDelay = stopDelay;

        this.startType = startType;
        this.stopType = stopType;
    
        this.light = light;
        this.color = color;

        this.rangeBottom = rangeBottom;
        this.rangeTop = rangeTop;
        
        // Calculate event timing
        if(startType === "P") {
             this.startTime = startTrigger.startTime;
        }else{
             this.startTime = startTrigger.endTime;
        }
        this.startTime  = this.startTime + startDelay;
        
        if(stopType === "P") {
             this.stopTime = stopTrigger.startTime;
        }else{
             this.stopTime = stopTrigger.endTime;
        }
        this.stopTime = this.stopTime + stopDelay;

        // Singly linked list pointer
        this.next = null;

        // Internal management properties
        this._list = null;
        this._deleted = false;
        
        this.data = data; 

        // Reserve this light on both Trigger objects
        for (const trigger of uniqueTriggers) {

            let owners = triggerLightOwners.get(trigger);

            if (!owners) {
                owners = new Map();
                triggerLightOwners.set(trigger, owners);
            }

            owners.set(light, this);
        }
    }


    // Recalculate startTime and stopTime after timing changes
    refreshTimes() {

        if (this._deleted) {
            throw new Error(
                "Cannot refresh a deleted LightingEvent."
            );
        }

        checkTrigger(this.startTrigger, "startTrigger");
        checkTrigger(this.stopTrigger, "stopTrigger");

        checkDelay(this.startDelay, "startDelay");
        checkDelay(this.stopDelay, "stopDelay");

        this.startTime =
            this.startTrigger.startTime + this.startDelay;

        this.stopTime =
            this.stopTrigger.startTime + this.stopDelay;

        return {
            startTime: this.startTime,
            stopTime: this.stopTime
        };
    }
}



// ============================================================
// 3. LIGHTING EVENT LINKED LIST
// ============================================================

export class LightingEventLinkedList {

    constructor() {
        this.head = null;
        this.tail = null;
        this.length = 0;
    }


    // Add a LightingEvent to the end of the list
    addtoTail(event) {

        this._validateNewEvent(event);

        if (
            this.tail &&
            compareLightingEvents(event, this.tail) < 0
        ) {
            throw new RangeError(
                "Appending would break Event order. Use addSorted()."
            );
        }

        if (this.tail) {
            this.tail.next = event;
        } else {
            this.head = event;
        }

        this.tail = event;
        event._list = this;

        this.length++;

        return event;
    }


    // Add a LightingEvent to the beginning of the list
    addToHead(event) {

        this._validateNewEvent(event);

        if (
            this.head &&
            compareLightingEvents(event, this.head) > 0
        ) {
            throw new RangeError(
                "Prepending would break Event order. Use addSorted()."
            );
        }

        event.next = this.head;
        this.head = event;

        if (!this.tail) {
            this.tail = event;
        }

        event._list = this;
        this.length++;

        return event;
    }


    // Insert a LightingEvent at a zero-based index
    addAtIndex(index, event) {

        this._validateIndex(index, true);
        this._validateNewEvent(event);

        if (index === 0) {
            return this.addToHead(event);
        }

        if (index === this.length) {
            return this.addtoTail(event);
        }

        let previous = this.head;

        for (let i = 0; i < index - 1; i++) {
            previous = previous.next;
        }

        const following = previous.next;

        // Ensure chronological order is preserved
        if (
            compareLightingEvents(previous, event) > 0 ||
            compareLightingEvents(event, following) > 0
        ) {
            throw new RangeError(
                "Insertion would break Event order. Use addSorted()."
            );
        }

        event.next = following;
        previous.next = event;

        event._list = this;
        this.length++;

        return event;
    }


    // Automatically insert a LightingEvent in sorted order
    addSorted(event) {

        this._validateNewEvent(event);

        let index = 0;
        let current = this.head;

        // First compare startTime, then light.
        // Identical values preserve insertion order.
        while (
            current &&
            compareLightingEvents(current, event) <= 0
        ) {
            index++;
            current = current.next;
        }

        return this.addAtIndex(index, event);
    }


    // Remove the first LightingEvent
    removeFromHead() {

        if (!this.head) return null;

        const removed = this.head;

        this.head = removed.next;

        if (!this.head) {
            this.tail = null;
        }

        removed.next = null;
        removed._list = null;

        this.length--;

        return removed;
    }


    // Remove the final LightingEvent
    removeFromTail() {

        if (!this.tail) return null;

        if (this.head === this.tail) {
            return this.removeFromHead();
        }

        let previous = this.head;

        while (previous.next !== this.tail) {
            previous = previous.next;
        }

        const removed = this.tail;

        previous.next = null;
        this.tail = previous;

        removed._list = null;
        this.length--;

        return removed;
    }


    // Remove the LightingEvent at the specified index
    removeFromIndex(index) {

        this._validateIndex(index, false);

        if (index === 0) {
            return this.removeFromHead();
        }

        let previous = this.head;

        for (let i = 0; i < index - 1; i++) {
            previous = previous.next;
        }

        const removed = previous.next;

        previous.next = removed.next;

        if (removed === this.tail) {
            this.tail = previous;
        }

        removed.next = null;
        removed._list = null;

        this.length--;

        return removed;
    }


    // Return the index of an Event, or -1 if not found
    getIndexOf(event) {

        let index = 0;
        let current = this.head;

        while (current) {

            if (current === event) {
                return index;
            }

            current = current.next;
            index++;
        }

        return -1;
    }


    // Delete a LightingEvent and release Trigger ownership
    deleteLightingEvent(event) {

        if (!(event instanceof LightingEvent)) {
            throw new TypeError(
                "Expected a LightingEvent instance."
            );
        }

        if (event._deleted) {
            return false;
        }

        if (
            event._list &&
            event._list !== this
        ) {
            throw new Error(
                "LightingEvent belongs to another list."
            );
        }

        // Remove from linked list if present
        const index = this.getIndexOf(event);

        if (index !== -1) {
            this.removeFromIndex(index);
        }


        // Release light ownership on its Trigger objects
        const uniqueTriggers = new Set([
            event.startTrigger,
            event.stopTrigger
        ]);

        for (const trigger of uniqueTriggers) {

            const owners = triggerLightOwners.get(trigger);

            if (owners?.get(event.light) === event) {

                owners.delete(event.light);

                if (owners.size === 0) {
                    triggerLightOwners.delete(trigger);
                }
            }
        }

        event._deleted = true;
        event.next = null;

        return true;
    }


    // Recalculate timing and restore sorted order
    resort() {

        const events = [];
        let current = this.head;

        while (current) {

            current.refreshTimes();

            events.push(current);
            current = current.next;
        }

        // Sort by startTime, then by light
        events.sort(compareLightingEvents);

        this.head = events[0] ?? null;
        this.tail = events[events.length - 1] ?? null;

        // Rebuild next pointers
        events.forEach((event, index) => {

            event.next = events[index + 1] ?? null;
        });

        return this;
    }


    // Validate a zero-based index
    _validateIndex(index, allowEnd) {

        const max = allowEnd
            ? this.length
            : this.length - 1;

        if (
            !Number.isInteger(index) ||
            index < 0 ||
            index > max
        ) {
            throw new RangeError(
                `Index must be an integer between 0 and ${max}.`
            );
        }
    }


    // Ensure the Event can be inserted into this list
    _validateNewEvent(event) {

        if (!(event instanceof LightingEvent)) {
            throw new TypeError(
                "Expected a LightingEvent instance."
            );
        }

        if (
            event._deleted ||
            event._list !== null ||
            event.next !== null
        ) {
            throw new Error(
                "LightingEvent is deleted or already belongs to a list."
            );
        }
    }
}



// ============================================================
// 4. SHARED LIGHTING EVENT LIST
// ============================================================

// Shared, initially empty linked list for the Lights project
export const lightingEventList = new LightingEventLinkedList();


// Convenience function for deleting a linked or standalone Event
export function deleteLightingEvent(event) {

    if (!(event instanceof LightingEvent)) {
        throw new TypeError(
            "Expected a LightingEvent instance."
        );
    }

    return (
        event._list ?? lightingEventList
    ).deleteLightingEvent(event);
}


export function initializeLEs(les) {
    let ecount = 0;
    console.log(triggerList);
    les.forEach((le, index) => {
        ecount = ecount + 1;
        let iStart = parseInt((le.startTriggerId.substring(8)).trim(), 10);
        let curStart = triggerList.head;
        while (iStart > 1) {
            curStart = curStart.next;
            iStart = iStart - 1;
        }
        const startTr = curStart;
      
        
        let iStop = parseInt((le.stopTriggerId.substring(8)).trim(), 10);
        let curStop = triggerList.head;
        while (iStop > 1) {
            curStop = curStop.next;
            iStop = iStop - 1;
        }
        const stopTr = curStop;
        
        const startDel = le.startDelay;
        const stopDel = le.stopDelay;
        const startTy = le.startType;
        const stopTy = le.stopType;
        const li = le.light;
        const co = le.color;
        const rb = le.rangeBottom;
        const rt = le.rangeTop;
        const dat = le.data;

        let newLE = new LightingEvent({
            startTrigger : startTr, 
            stopTrigger : stopTr, 
            startDelay : startDel, 
            stopDelay : stopDel, 
            startType : startTy, 
            stopType : stopTy, 
            light : li, 
            color : co, 
            rangeBottom : rb,
            rangeTop  : rt, 
            data :dat
            });
        //~ window.alert(ecount);
        lightingEventList.addSorted(newLE);
    });
}
