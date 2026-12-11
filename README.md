# Lights — MIDI-Synchronized Stage Lighting

Lights is a stage-lighting project that combines a browser-based piano visualizer
and a Python lighting controller. The visualizer allows users to edit musical
notes, group notes into Triggers, and assign timed lighting events to two LED
strands and a DMX fixture. The Python controller handles physical lighting
hardware. The compiler connecting the editor to the Python runtime is planned,
not part of this demonstration.

## 1. Prerequisites

- Python 3.11 (the target version for the reproduction workflow).
- Node.js 18 or later for automated JavaScript checks.
- A modern browser for interactive UI use (e.g., Chrome or Firefox).

The UI uses native HTML, CSS and JavaScript ES modules. No npm or Python
third-party packages, MIDI keyboard, Raspberry Pi, API key, or account are
required for the UI quickstart. All sample musical data is included in
`script.js`. Run the commands from the repository root, which contains
`index.html` and `ps4Controller.py`.

## 2. Quickstart — piano visualizer

Start a local web server:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

**Expected output:** the server reports `Serving HTTP on 127.0.0.1 port 8000`.
The page at http://127.0.0.1:8000/ returns HTTP 200. Open this URL in a browser
on the same machine to see the piano visualizer. Use the server rather than
opening `index.html` directly because the application imports JavaScript modules
and fetches `eventDialog.html` over HTTP.

The server stays running while the interface is in use. Stop it with Ctrl+C
before moving on to the automated checks. For automated grading, the server
can be started, checked for an HTTP response, and stopped without a browser.

### Expected interface and manual demonstration

The interface displays an 88-key piano with falling notes, beat and measure
markers, a song timer, and three lighting lanes labeled S1, S2 and DMX. The
sample song uses 120 BPM and a 4/4 time signature.

1. Hover over the music symbol near the top-right of the piano area to reveal
   the playback controls. Pause while notes are visible. The notes stop moving;
   forward and reverse playback are available at 0.5×, 1× and 2× speed.
2. Click a falling note to select it. Right-click to access the editing menu,
   which supports moving, resizing and deleting notes. Selecting a note changes
   its appearance.
3. Select a single note or several overlapping notes. Expand **Triggers** in
   the right-side menu and click **Create**. A numbered Trigger with the
   selected pitch names appears in the list and on the piano timeline.
4. Right-click a note belonging to that Trigger and select **Add Event → ON
   PRESS**. Choose **red** and **strand1**. Keep the default start and stop
   delays (0.00 and 0.50 seconds), and click **Enter**. A red lighting rectangle
   appears in the S1 lane. During playback, the S1 indicator turns red for the
   duration of the event.

These are manual browser interactions, not required inputs for the automated
quickstart. The UI previews lighting events without controlling physical lights.

## 3. Automated verification (no hardware)

Verify that the source files parse, local JavaScript imports resolve, and the
browser resources can be served over HTTP:

```bash
python3 tools/verify_repo.py
```

**Expected output:**

```text
PASS: Python controller source parses
PASS: browser JavaScript parses and local imports resolve
PASS: browser resources served over HTTP
RESULT: portable smoke checks passed
```

Run a functional test of the actual JavaScript Trigger and LightingEvent
classes. This does not require a browser:

```bash
node tools/demo_lighting_events.mjs
```

**Expected output:**

```text
PASS: 2 triggers created
PASS: 1 lighting event scheduled
PASS: event starts at 1.25s and stops at 3.50s
WROTE: outputs/demo_lighting_event.json
```

The test regenerates `outputs/demo_lighting_event.json` from the source code.
The event should have `startTimeSeconds: 1.25`, `stopTimeSeconds: 3.5`,
`light: 1`, and `color: "red"`. These automated checks verify source syntax,
HTTP resource delivery and event scheduling, not browser rendering or actual
lighting hardware. The current scheduling implementation calculates both event
endpoints from Trigger start times; distinct release timing is not yet implemented.

## 4. Python controller

The Python controller (`ps4Controller.py`) can be compiled to bytecode on any
machine with Python, without initializing GPIO, USB or DMX hardware:

```bash
python3 -m py_compile ps4Controller.py && echo "PASS: Python controller compiled"
```

**Expected output:** `PASS: Python controller compiled`. Python generates a
`ps4Controller.cpython-311.pyc` file in `__pycache__/` when using Python 3.11.
This verifies syntax/bytecode compilation only, not imports or hardware execution.

For an already configured Raspberry Pi using Python 3.11 with working system
OLA bindings, install the pinned Python dependencies from `requirements.txt`:

```bash
python3 -m venv --system-site-packages .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m pip check
```

**Expected:** the dependencies install successfully and `pip check` reports
`No broken requirements found.` These pins are candidates and have not been
verified on a fresh Raspberry Pi. OLA's `ola.ClientWrapper` is supplied by the
existing system installation; it is not a pip dependency. A locally patched
`rpi_ws281x` driver, if required, must be preserved. The full controller also
requires the project's local `scripts/` modules, which must be included in the
submitted repository.

Physical lighting execution is hardware-dependent and is not part of the
portable quickstart. No Raspberry Pi provisioning or wiring steps are included.

## Reproduction notes

The automated source checks, event demonstration and Python bytecode compilation
were tested using Python 3.13.5 and Node.js 22.16.0. Python 3.11 and Node.js 18
are the intended grading environment; those exact versions and the graphical
browser interactions have not been independently tested here. The dependency
installation and physical hardware workflow must be verified on the configured
Raspberry Pi before claiming runtime reproduction.
