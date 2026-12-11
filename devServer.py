import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, parse_qs


# Directory configuration
BASE_DIR = Path(__file__).resolve().parent
UI_DIR = BASE_DIR / "lights_UI"

SONG_NAME = "Development Song"
SONG_DIR = BASE_DIR / "songs" / SONG_NAME


class DevHandler(SimpleHTTPRequestHandler):

    # Send a JSON response to the frontend
    def send_json(self, status, data):

        body = json.dumps(data).encode("utf-8")

        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


    # Handle incoming PUT requests
    def do_PUT(self):

        url = urlparse(self.path)

        # Only support the development export endpoint
        if url.path != "/api/song-export":
            return self.send_json(404, {
                "error": "Unknown endpoint"
            })

        if parse_qs(url.query).get("name") != [SONG_NAME]:
            return self.send_json(400, {
                "error": "Invalid development song"
            })


        # Retrieve and validate the project snapshot
        try:

            length = int(self.headers.get("Content-Length", "0"))

            if not 0 < length <= 5_000_000:
                raise ValueError("Invalid content length")

            project = json.loads(self.rfile.read(length))

            if (
                not isinstance(project, dict)
                or project.get("format") != "lights-project"
                or project.get("version") != 1
                or not isinstance(project.get("notes"), list)
                or not isinstance(project["triggers"]["nodes"], list)
                or not isinstance(project["lightingEvents"]["nodes"], list)
            ):
                raise ValueError("Invalid project export")


            # Associate each file with its corresponding data
            files = {
                "Export": project,
                "Notes": project["notes"],
                "Triggers": project["triggers"]["nodes"],
                "LightingEvents": project["lightingEvents"]["nodes"],
                "MetaData": {
                    "name": SONG_NAME,
                    "tempo": 120,
                    "timeSignature": "4/4"
                }
            }

        except (ValueError, TypeError, KeyError):

            return self.send_json(400, {
                "error": "Invalid project export"
            })


        # Create the directory and write the JSON files
        try:

            if SONG_DIR.parent.is_symlink() or SONG_DIR.is_symlink():
                raise OSError("Invalid song directory")

            SONG_DIR.mkdir(parents=True, exist_ok=True)

            paths = {
                SONG_DIR / f"{SONG_NAME}{suffix}.json": data
                for suffix, data in files.items()
            }

            if any(path.is_symlink() for path in paths):
                raise OSError("Invalid export path")

            for path, data in paths.items():

                path.write_text(
                    json.dumps(data, indent=4, ensure_ascii=False) + "\n",
                    encoding="utf-8"
                )

        except OSError as error:

            return self.send_json(500, {
                "error": str(error)
            })


        # Notify the frontend of a successful export
        self.send_json(200, {
            "status": "saved",
            "songName": SONG_NAME
        })


if __name__ == "__main__":

    handler = partial(
        DevHandler,
        directory=str(UI_DIR)
    )

    with ThreadingHTTPServer(("127.0.0.1", 8000), handler) as server:

        print("Lights development server:")
        print("http://localhost:8000/file.html?dev=1")

        try:
            server.serve_forever()

        except KeyboardInterrupt:
            pass
