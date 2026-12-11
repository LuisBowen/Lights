// Convert seconds into minutes:seconds:hundredths
function formatSongTime(time) {

    const totalHundredths = Math.round(time * 100);

    const minutes = Math.floor(totalHundredths / 6000);
    const seconds = Math.floor((totalHundredths % 6000) / 100);
    const hundredths = totalHundredths % 100;

    return `${minutes}:${String(seconds).padStart(2, "0")}:${String(hundredths).padStart(2, "0")}`;
}


export function createBeatLines(
    notes,
    notesSection,
    pixelsPerSecond,
    bpm,
    timeSignature
) {

    // 1. Calculate musical timing intervals
    const quarterInterval = 60 / bpm;
    const eighthInterval = quarterInterval / 2;

    const eighthsPerMeasure =
        timeSignature.numerator * (8 / timeSignature.denominator);
    // console.log("BPM:", bpm);
    // console.log("Time Signature:", timeSignature);
    // console.log("Eighths Per Measure:", eighthsPerMeasure);


    // 2. Calculate animation timing and sequence length
    const fallTime = notesSection.clientHeight / pixelsPerSecond;

    const endTime = Math.max(
        0,
        ...notes.map(note => note.startTime + note.duration)
    );

    const totalEighths = Math.floor(endTime / eighthInterval + 1e-9);


    // 3. Generate beat indicators
    for (let i = 0; i <= totalEighths; i++) {

        const beatTime = i * eighthInterval;

        const beatLine = document.createElement("div");
        beatLine.className = "beat-line";


       // 4. Distinguish downbeats, quarter notes, and eighth notes
        if (i % eighthsPerMeasure === 0) {

            beatLine.classList.add("downbeat");

            // Attach the measure number to each downbeat
            const measureNumber = Math.floor(i / eighthsPerMeasure) + 1;
            const measureTime = formatSongTime(beatTime);   
            const label = document.createElement("span");
            label.className = "measure-number";
            label.textContent = `${measureNumber} - ${measureTime}`;


            beatLine.appendChild(label);

        } else if (i % 2 !== 0) {
            beatLine.classList.add("eighth");
        }


        // 5. Configure animation and append to visualizer
        beatLine.style.animationDuration = fallTime + "s";
        beatLine.style.animationDelay = (beatTime - fallTime) + "s";

        notesSection.appendChild(beatLine);
    }
}
