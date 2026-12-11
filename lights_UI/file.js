
const songList = document.getElementById("songList");

const songListStatus =
    document.getElementById("songListStatus");


// 1. Display the list of songs

function displaySongs(songs) {

    songList.replaceChildren();

    for (const song of songs) {

        const item = document.createElement("li");

        const button = document.createElement("button");

        button.type = "button";
        button.className = "song-list-button";
        button.textContent = song;

        button.addEventListener("click", () => {

            window.location.href =
                "./visualizer.html?song=" +
                encodeURIComponent(song)+
                 (DEV_MODE ? "&dev=1" : "");

        });

        item.appendChild(button);

        songList.appendChild(item);
    }

    songListStatus.textContent =
        songs.length === 0 ? "No songs found." : "";
}


// 2. Retrieve songs from the Raspberry Pi

const DEV_MODE =
    ["localhost", "127.0.0.1"].includes(window.location.hostname) &&
    new URLSearchParams(window.location.search).get("dev") === "1";

async function getSongs() {
        if (DEV_MODE) {
            displaySongs(["Development Song"]);
            return;
        }
    songListStatus.textContent = "Loading songs...";

    try {

        const response = await fetch("/api/songs", {
            method: "GET",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const songs = await response.json();

        if (!Array.isArray(songs)) {
            throw new Error("Invalid song list");
        }

        displaySongs(songs);

    } catch (error) {

        console.error(error);

        songListStatus.textContent =
            "Unable to retrieve songs: " + error.message;
    }
}


// 3. Retrieve songs when the page opens

getSongs();
