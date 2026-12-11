from flask import Flask, send_from_directory, request, jsonify 
from pathlib import Path
import json
import threading
from lights_UI.captureNotes import captureDriver
from midiTriggers import mainExecution

import os
import usb.core
import csv
import usb.backend.libusb1
# ~ import libusb_package
import time
import subprocess 
import sys
import datetime
import board
import neopixel
from rpi_ws281x import Adafruit_NeoPixel, Color
import random 
import array
from scripts import variables
from scripts import testVariables
import signal
import threading 
from scripts.strandLights import rand1
from scripts.lightFunctions import light_fades
from scripts.lightFunctions import light_strobes
from scripts.lightFunctions import light_snake
from scripts.lightFunctions import light_scatter
from scripts.lightFunctions import light_splash
from ola.ClientWrapper import ClientWrapper
UNIVERSE = variables.dmxUNIVERSE


# ~ time.sleep(5)

# ~ pixels1 = variables.pixels1
# ~ pixels2 = variables.pixels2
# ~ backend = usb.backend.libusb1.get_backend(find_library=libusb_package.find_library)
# ~ dev = usb.core.find(idVendor=0x081f, idProduct=0xe401, backend=backend)

dmx_data = array.array('B', [
	210,
	22,
	225,
	0,
	150,
	20
])
dmx_data_Alt = array.array('B', [
	120,
	200,
	0,
	0,
	150,
	20
])

dmx_data_Off = array.array('B', [
	0,
	0,
	0,
	0,
	150,
	20
])

wrapper = ClientWrapper()
client = wrapper.Client()
def dmx_sent(state):
    if not state.Succeeded():
        print("dmx failed")
        return False
    else:
        print("dmx succesful")
        return True
    wrapper.Stop()
	
	




# ~ def startupIndicator():
    # ~ i = 2
    # ~ j = 0
    # ~ pixels1.fill((0,0,0))
    # ~ pixels1.show()
    # ~ pixels2.fill((0,0,0))
    # ~ pixels2.show()f
    # ~ time.sleep(2)
    # ~ while (i < variables.lightCount1):
        # ~ pixels1[i-2] = (0, 255, 0)
        # ~ pixels1[i-1] = (255, 0, 0)
        # ~ pixels1[i] = (0, 0, 255)
        # ~ pixels1.show()
        # ~ i = i + 10
    # ~ while (j < variables.lightCount2):
        # ~ pixels2[j] = (0, 240, 200)
        # ~ pixels2.show()
        # ~ j = j + 5

# ~ time.sleep(2)
# ~ pixels1.fill((0,0,0))
# ~ pixels2.fill((0,0,0))
# ~ pixels1.show()
# ~ pixels2.show()
# ~ print("starting up....")

# ~ time.sleep(2)
# ~ devices = usb.core.find(find_all =True)
# ~ if(dev.is_kernel_driver_active(0)):
	# ~ dev.detach_kernel_driver(0)
# ~ else:
	# ~ x = 0
# ~ dev.set_configuration()

# ~ pixels1[10] = (0, 250, 0)
# ~ pixels2[10] = (0, 250, 0)
# ~ pixels1.show()
# ~ pixels2.show()
# ~ print("usb setup done")
 

time.sleep(2)
dmxIt = 1
dmxSucceed = False
while (dmxSucceed == False):
	time.sleep(5)
	dmxSucceed = client.SendDmx(UNIVERSE, dmx_data, dmx_sent)
	print(dmxIt, " - ", dmxSucceed)
	dmxIt += 1
# ~ usbControllerSetup()
# ~ pixels1[10] = (250, 0, 0)
# ~ pixels2[10] = (250, 0, 0)
# ~ pixels1.show()
# ~ pixels2.show()
time.sleep(1)
dmxSucceed = client.SendDmx(UNIVERSE, dmx_data_Alt, dmx_sent)
time.sleep(1)
dmxSucceed = client.SendDmx(UNIVERSE, dmx_data, dmx_sent)
time.sleep(1)
dmxSucceed = client.SendDmx(UNIVERSE, dmx_data_Alt, dmx_sent)
time.sleep(1)
dmxSucceed = client.SendDmx(UNIVERSE, dmx_data_Off, dmx_sent)
print("dmx done")


# ~ time.sleep(2)
# ~ startupIndicator()
# ~ print("all done")

def valid_song_name(name):

    if not isinstance(name, str):
        return False

    if (
        not name
        or name != name.strip()
        or name in (".", "..")
        or "/" in name
        or "\\" in name
        or any(ord(c) < 32 for c in name)
    ):
        return False

    try:
        return len(
            (name + "MetaData.json").encode("utf-8")
        ) <= 255

    except UnicodeEncodeError:
        return False


def valid_metadata(data):

    return (
        isinstance(data, dict)
        and valid_song_name(data.get("name"))
        and type(data.get("tempo")) is int
        and 40 <= data["tempo"] <= 250
        and data.get("timeSignature") in ("4/4", "6/8", "6/4")
    )


BASE_DIR = Path(__file__).resolve().parent
UI_DIR = BASE_DIR / "lights_UI"
SONGS_DIR = BASE_DIR / "songs"

app = Flask(
	__name__, 
	static_folder=str(UI_DIR),
	static_url_path=""
)

capture_thread = None
capture_stop_event = None
capture_result = None
capture_error = None
capture_lock = threading.Lock()

def run_capture(stop_event):
	global capture_result
	global capture_error
	try:
		print("hi")
		capture_result = captureDriver(stop_event)
		
	except Exception as error:
		capture_error = str(error)
		print("capture failed", error)


@app.route("/", methods=["GET"])
def home():
	return send_from_directory(UI_DIR, "index.html")
	
@app.route("/api/songs", methods=["POST"])
def create_song():

    data = request.get_json(silent=True)

    # Validate the received metadata
    if not valid_metadata(data):
        return jsonify({
            "error": "Invalid song metadata"
        }), 400

    song_name = data["name"]

    metadata = {
        "tempo": data["tempo"],
        "name": song_name,
        "timeSignature": data["timeSignature"]
    }
    
    song_directory = SONGS_DIR / song_name
    with capture_lock:
	    if (
		    capture_thread is None
		    or capture_thread.is_alive()
		    or capture_error is not None
		    or not isinstance(capture_result, list)
	    ):
		    return jsonify({
			    "error": "No completed recording available"
		    }),409
	    captured_notes = capture_result
    try:
        if song_directory.is_symlink():
            return jsonify({
                "error": "Invalid directory"
            }), 400

        directory_created = False
        try:
            song_directory.mkdir()
            directory_created = True
        except FileExistsError:
            if (
                song_directory.is_symlink()
                or not song_directory.is_dir()
            ):
                return jsonify({
                    "error": "Name already in use"
                }), 409

        # Create associated files
        filenames = [
            f"{song_name}Notes.json",
            f"{song_name}MetaData.json",
            f"{song_name}Export.json",
            f"{song_name}Triggers.json",
            f"{song_name}LightingEvents.json",
        ]

        for filename in filenames:

            file_path = song_directory / filename

            try:
                with file_path.open("x"):
                    pass

            except FileExistsError:

                if (
                    file_path.is_symlink()
                    or not file_path.is_file()
                ):
                    raise OSError(f"Invalid file: {filename}")

        # Write the song metadata
        metadata_path = (song_directory / f"{song_name}MetaData.json")
        with metadata_path.open("w", encoding="utf-8") as file:
            json.dump(
                metadata,
                file,
                indent=4,
                ensure_ascii=False
            )
            
        notes_path = (song_directory / f"{song_name}Notes.json")   
        with notes_path.open("w", encoding="utf-8") as file:
            json.dump(
                captured_notes,
                file,
                indent=4,
                ensure_ascii=False
            )
            
            
        trig_path = (song_directory / f"{song_name}Triggers.json")
        with trig_path.open("w", encoding="utf-8") as file:
            json.dump(
                [],
                file,
                indent=4,
                ensure_ascii=False
            )
        
        le_path = (song_directory / f"{song_name}LightingEvents.json")
        with le_path.open("w", encoding="utf-8") as file:
            json.dump(
                [],
                file,
                indent=4,
                ensure_ascii=False
            )
        print("saved", len(captured_notes), "notes")

    except OSError as error:

        print(error)

        return jsonify({
            "error": "Could not initialize song directory"
        }), 500

    print("Song initialized:", song_name)
    print("Metadata:", metadata)

    status = 201 if directory_created else 200

    return jsonify({"songName": song_name}), status



@app.route("/api/songs", methods=["GET"])
def get_songs():

    try:
        songs = sorted([
            directory.name
            for directory in SONGS_DIR.iterdir()
            if directory.is_dir() and not directory.is_symlink()
        ], key=str.casefold)

        return jsonify(songs), 200

    except OSError as error:
        print(error)
        return jsonify({
            "error": "Could not retrieve songs"
        }), 500

@app.route("/api/song-metadata", methods=["GET"])
def get_song_metadata():
    song_name = request.args.get("name")
    if not valid_song_name(song_name):
        return jsonify({
            "error": "Invalid song name"
        }), 400
    song_directory = SONGS_DIR / song_name
    metadata_path = (song_directory / f"{song_name}MetaData.json")
    if (
        song_directory.is_symlink()
        or metadata_path.is_symlink()
    ):
        return jsonify({
            "error": "Invalid metadata path"
        }), 400

    try:

        with metadata_path.open("r", encoding="utf-8") as file:
            metadata = json.load(file)

    except FileNotFoundError:

        return jsonify({
            "error": "Song metadata not found"
        }), 404

    except (json.JSONDecodeError, UnicodeError):

        return jsonify({
            "error": "Song metadata is empty or invalid"
        }), 409

    except OSError as error:

        print(error)

        return jsonify({
            "error": "Could not read metadata"
        }), 500

    if (
        not valid_metadata(metadata)
        or metadata["name"] != song_name
    ):
        return jsonify({
            "error": "Invalid stored metadata"
        }), 409

    return jsonify(metadata), 200



@app.route("/api/capture/start", methods=["POST"])
def start_capture():
    global capture_thread
    global capture_stop_event
    global capture_result
    global capture_error

    with capture_lock:

        # Prevent multiple simultaneous captures
        if (
            capture_thread is not None
            and capture_thread.is_alive()
        ):
            return jsonify({
                "error": "Capture already running"
            }), 409

        # Initialize a new capture session
        capture_stop_event = threading.Event()

        capture_result = None
        capture_error = None

        # Create the worker thread
        capture_thread = threading.Thread(
            target=run_capture,
            args=(capture_stop_event,)
        )

        # Begin executing captureDriver()
        capture_thread.start()

    print("Capture started")

    return jsonify({
        "status": "started"
    }), 200


@app.route("/api/capture/stop", methods=["POST"])
def stop_capture():

    with capture_lock:

        if capture_thread is None:

            return jsonify({
                "error": "No capture has been started"
            }), 409

        # Signal the worker to stop
        capture_stop_event.set()

        # Wait for the worker to terminate
        capture_thread.join(timeout=50)

        if capture_thread.is_alive():

            return jsonify({
                "error": "Capture has not stopped yet"
            }), 503

        if capture_error is not None:

            return jsonify({
                "error": capture_error
            }), 500

        note_count =  len(capture_result)
        print("Captured notes:", note_count)

        return jsonify({
            "status": "stopped",
            "result": note_count
        }), 200


@app.route("/api/song-notes", methods=["GET"])
def get_song_notes():
    song_name = request.args.get("name")
    if not valid_song_name(song_name):
        return jsonify({"error": "Invalid song name"}), 400
    song_directory = SONGS_DIR / song_name
    notes_path = (song_directory / f"{song_name}Notes.json")
    if song_directory.is_symlink() or notes_path.is_symlink():
        return jsonify({"error": "Invalid notes path"}), 400
    try:
        with notes_path.open("r", encoding="utf-8") as file:
            notes = json.load(file)
        if not isinstance(notes, list):
            return jsonify({"error": "Invalid notes format"}), 409
        return jsonify(notes), 200
    except FileNotFoundError:
        return jsonify({"error": "Notes file not found"}), 404
    except (json.JSONDecodeError, UnicodeError):
        return jsonify({"error": "Invalid notes JSON"}), 409
    except OSError as error:
        print(error)
        return jsonify({"error": "Could not read notes"}), 500



@app.route("/api/song-trigs", methods=["GET"])
def get_song_trigs():
    song_name = request.args.get("name")
    if not valid_song_name(song_name):
        return jsonify({"error": "Invalid song name"}), 400
    song_directory = SONGS_DIR / song_name
    trigs_path = (song_directory / f"{song_name}Triggers.json")
    if song_directory.is_symlink() or trigs_path.is_symlink():
        return jsonify({"error": "Invalid Triggers path"}), 400
    try:
        with trigs_path.open("r", encoding="utf-8") as file:
            trigs = json.load(file)
        if not isinstance(trigs, list):
            return jsonify({"error": "Invalid Triggers format"}), 409
        return jsonify(trigs), 200
    except FileNotFoundError:
        return jsonify({"error": "Triggers file not found"}), 404
    except (json.JSONDecodeError, UnicodeError):
        return jsonify({"error": "Invalid Triggers JSON"}), 409
    except OSError as error:
        print(error)
        return jsonify({"error": "Could not read Triggers"}), 500


@app.route("/api/song-LEs", methods=["GET"])
def get_song_LEs():
    song_name = request.args.get("name")
    if not valid_song_name(song_name):
        return jsonify({"error": "Invalid song name"}), 400
    song_directory = SONGS_DIR / song_name
    les_path = (song_directory / f"{song_name}LightingEvents.json")
    if song_directory.is_symlink() or les_path.is_symlink():
        return jsonify({"error": "Invalid Lighting Events path"}), 400
    try:
        with les_path.open("r", encoding="utf-8") as file:
            les = json.load(file)
        if not isinstance(les, list):
            return jsonify({"error": "Invalid Lighting Events format"}), 409
        return jsonify(les), 200
    except FileNotFoundError:
        return jsonify({"error": "Lighting Events file not found"}), 404
    except (json.JSONDecodeError, UnicodeError):
        return jsonify({"error": "Invalid Lighting Events JSON"}), 409
    except OSError as error:
        print(error)
        return jsonify({"error": "Could not read Lighting Events"}), 500





@app.route("/api/song-export", methods=["PUT"])
def save_song_export():

    song_name = request.args.get("name")

    # Validate the song name
    if not valid_song_name(song_name):
        return jsonify({
            "error": "Invalid song name"
        }), 400

    # Receive the exported project
    project = request.get_json(silent=True)

    # Validate the basic project structure
    if (
        not isinstance(project, dict)
        or project.get("format") != "lights-project"
        or project.get("version") != 1
        or not isinstance(project.get("notes"), list)
        or not isinstance(project.get("triggers"), dict)
        or not isinstance(project.get("lightingEvents"), dict)
    ):
        return jsonify({
            "error": "Invalid project export"
        }), 400

    # Locate the existing song directory
    song_directory = SONGS_DIR / song_name

    export_path = (song_directory / f"{song_name}Export.json")
    notes_path = (song_directory / f"{song_name}Notes.json")
    triggers_path = (song_directory / f"{song_name}Triggers.json")
    les_path = (song_directory / f"{song_name}LightingEvents.json")

    if song_directory.is_symlink() or export_path.is_symlink():
        return jsonify({
            "error": "Invalid export path"
        }), 400

    if not song_directory.is_dir():
        return jsonify({
            "error": "Song directory not found"
        }), 404

    # Write the exported project
    try:
        # ~ print(project["notes"])
        with export_path.open("w", encoding="utf-8") as file:
            json.dump(
                project,
                file,
                indent=4,
                ensure_ascii=False
            )
        with notes_path.open("w", encoding="utf-8") as file:
            json.dump(
                project["notes"],
                file,
                indent=4,
                ensure_ascii=False
            )
        with triggers_path.open("w", encoding="utf-8") as file:
            json.dump(
                project["triggers"]["nodes"],
                file,
                indent=4,
                ensure_ascii=False
            )
        with les_path.open("w", encoding="utf-8") as file:
            json.dump(
                project["lightingEvents"]["nodes"],
                file,
                indent=4,
                ensure_ascii=False
            )

    except OSError as error:

        print(error)

        return jsonify({
            "error": "Could not save project export"
        }), 500

    print("Project exported:", export_path)

    return jsonify({
        "status": "saved",
        "songName": song_name
    }), 200


@app.route("/api/launch", methods=["POST"])
def launch_song():

    song_name = request.get_json(silent=True)

    if not valid_song_name(song_name):
        return jsonify({
            "error": "Invalid song name"
        }), 400

    if not (SONGS_DIR / song_name).is_dir():
        return jsonify({
            "error": "Song directory not found"
        }), 404

    try:

        print("Launching:", song_name, flush=True)

        mainExecution(song_name)

        print("Execution completed", flush=True)

        return jsonify({
            "status": "completed",
            "songName": song_name
        }), 200

    except Exception as error:

        print("Execution failed:", error)

        return jsonify({
            "error": str(error)
        }), 500



if __name__ == "__main__":
	app.run(
		host="0.0.0.0",
		port=8080
	)
	
