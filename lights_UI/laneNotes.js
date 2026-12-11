// Map lighting event types to their HTML lanes
const laneSelectors = {
    strand1: ".strand1_fall",
    strand2: ".strand2_fall",
    dmx: ".strandDMX_fall"
};

export function createAllLaneNotes(events, pixelsPerSecond){
    for( const event in events){
        createLaneNote(event, pixelsPerSecond);
    }
}

// Create a falling lighting rectangle
export function createLaneNote(event, pixelsPerSecond) {

    const lane = document.querySelector(laneSelectors[event.lane]);

    if (!lane) {
        console.error("Unknown lighting lane:", event.lane);
        return;
    }

    const duration = event.endTime - event.startTime;

    if (duration <= 0) {
        console.error("Invalid lighting event duration:", event);
        return;
    }

    // Calculate travel time for this shorter lane
    const fallTime = lane.clientHeight / pixelsPerSecond;

    // Create the rectangle
    const rectangle = document.createElement("div");
    rectangle.className = "lane-note";
    
    if (event.color) {
        rectangle.style.backgroundColor = event.color;
    }

    // Height represents how long the lighting event lasts
    rectangle.style.height = (duration * pixelsPerSecond) + "px";

    // Match the piano visualizer's animation model
    rectangle.style.animationDuration = (fallTime + duration) + "s";
    rectangle.style.animationDelay = (event.startTime - fallTime) + "s";

    lane.appendChild(rectangle);
}
