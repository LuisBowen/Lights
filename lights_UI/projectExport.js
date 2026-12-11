
//
// LIGHTS PROJECT EXPORT
//

// Traverse a singly linked list in its current order.
function collectNodes(head) {

    const nodes = [];
    const visited = new Set();

    let current = head;

    while (current !== null) {

        if (visited.has(current)) {
            throw new Error("Cycle detected in linked list.");
        }

        visited.add(current);
        nodes.push(current);

        current = current.next;
    }

    return nodes;
}


// Resolve an object reference to its exported ID.
function getReferenceId(idMap, object) {

    if (object == null) return null;

    const id = idMap.get(object);

    if (id === undefined) {
        throw new Error(
            "Export failed: reference points outside its linked list."
        );
    }

    return id;
}


// Build a JSON-compatible snapshot of the project.
export function createProjectSnapshot(
    notes,
    triggerList,
    lightingEventList
) {

    // Gather nodes in linked-list order.
    const triggers = collectNodes(triggerList.head);
    const events = collectNodes(lightingEventList.head);

    // Give each object an ID for cross-references.
    const triggerIds = new Map(
        triggers.map((trigger, index) => [
            trigger,
            `trigger-${index + 1}`
        ])
    );

    const eventIds = new Map(
        events.map((event, index) => [
            event,
            `lighting-event-${index + 1}`
        ])
    );


    // 1. Serialize the current piano notes.
    //
    // Preserve every note property except the actual
    // Trigger reference, which would create a cycle.
    const exportedNotes = notes.map(note => {

        const { trigger, ...noteData } = note;

        return {
            ...noteData,
            triggerId: getReferenceId(triggerIds, trigger)
        };
    });


    // 2. Serialize the Trigger linked list.
    const exportedTriggers = {

        head: getReferenceId(triggerIds, triggerList.head),
        tail: getReferenceId(triggerIds, triggerList.tail),
        length: triggers.length,

        nodes: triggers.map(trigger => ({

            id: triggerIds.get(trigger),

            startTime: trigger.startTime,
            endTim:trigger.endTime,

            // References to complete notes in exportedNotes
            noteIds: trigger.notes.map(note => note.id),

            data: trigger.data,

            // Preserve the linked-list structure
            next: getReferenceId(triggerIds, trigger.next)
        }))
    };


    // 3. Serialize the LightingEvent linked list.
    const exportedLightingEvents = {

        head: getReferenceId(eventIds, lightingEventList.head),
        tail: getReferenceId(eventIds, lightingEventList.tail),
        length: events.length,

        nodes: events.map(event => ({

            id: eventIds.get(event),

            startTriggerId: getReferenceId(
                triggerIds,
                event.startTrigger
            ),

            stopTriggerId: getReferenceId(
                triggerIds,
                event.stopTrigger
            ),

            startDelay: event.startDelay,
            stopDelay: event.stopDelay,

            startType: event.startType,
            stopType: event.stopType,

            light: event.light,
            color: event.color,

            rangeBottom: event.rangeBottom,
            rangeTop: event.rangeTop,

            startTime: event.startTime,
            stopTime: event.stopTime,

            // Preserve the linked-list structure
            next: getReferenceId(eventIds, event.next), 
            data: event.data
        }))
    };


    return {
        format: "lights-project",
        version: 1,
        exportedAt: new Date().toISOString(),

        notes: exportedNotes,
        triggers: exportedTriggers,
        lightingEvents: exportedLightingEvents
    };
}


// Generate and download the project JSON file.
export function downloadLightsProject(
    notes,
    triggerList,
    lightingEventList
) {

    const project = createProjectSnapshot(
        notes,
        triggerList,
        lightingEventList
    );

    const json = JSON.stringify(project, null, 2);

    const blob = new Blob([json], {
        type: "application/json"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = `lights-${new Date()
        .toISOString()
        .replace(/[:.]/g, "-")}.json`;

    document.body.appendChild(link);

    link.click();
    link.remove();

    // Give the browser time to begin downloading.
    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}
