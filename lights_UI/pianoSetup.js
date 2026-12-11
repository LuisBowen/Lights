export function createPiano() {
    const piano = document.getElementById("piano");

    // Full 88-key piano: MIDI notes 21 (A0) through 108 (C8)
    const blackNotes = [1, 3, 6, 8, 10];

    for (let midi = 21; midi <= 108; midi++) {

        const noteInOctave = midi % 12;

        if (!blackNotes.includes(noteInOctave)) {

            const whiteKey = document.createElement("div");
            whiteKey.className = "white-key";
            whiteKey.dataset.midi = midi;

            piano.appendChild(whiteKey);

            // Check whether next note is black
            if (
                midi + 1 <= 108 &&
                blackNotes.includes((midi + 1) % 12)
            ) {

                const blackKey = document.createElement("div");
                blackKey.className = "black-key";
                blackKey.dataset.midi = midi + 1;

                whiteKey.appendChild(blackKey);
            }
        }
    }
}