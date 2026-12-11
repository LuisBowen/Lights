// 1. Calculate a note's horizontal position and width
export function getNotePosition(note, notesSection) {

    const pianoKey = document.querySelector(
        `[data-midi="${note}"]`
    );

    const keyRect = pianoKey.getBoundingClientRect();
    const sectionRect = notesSection.getBoundingClientRect();

    return {
        left: keyRect.left - sectionRect.left,
        width: keyRect.width
    };
}


// 2. Calculate a falling note's height based on its duration
export function getNoteHeight(duration, pixelsPerSecond) {

    return duration * pixelsPerSecond;
}
