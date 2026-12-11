# __________________________________________________________________________________________________
# Controller
#________________________________________________________________________________________

dpadRL_index = 0
dpadUD_index = 1
dpadRL_vals = {255 : "dPad_right", 0 : "dPad_left"}
dpadUD_vals = {0 : "dPad_up", 255 : "dPad_down"}

letters_index =  5
aButton_val = 47
bButton_val = 79
xButton_val = 31
yButton_val = 143
noButton_val = 15


letters_vals = {47 : 'a', 79 : 'b', 31: 'x', 143: 'y', 111 : 'ab', 63 : 'ax', 175 : 'ay',
	95 : 'bx',207 : 'by', 159 : 'xy', 127 : 'abx', 239 : 'aby', 191 : 'axy', 
	223 : 'bxy', 255 : 'abxy'}


bumpers_index = 6

bumpers_vals = { 2: "right", 1: "left", 16 : "select", 32 : "start", 
	3 : "rightLeft", 18 : "rightSelect", 34 : "rightStart", 17 : "leftSelect",
	33 : "leftStart", 48 : "selectStart", 19 : "rightLeftSelect", 35 : "rightLeftStart", 
	50 : "rightSelectStart", 49 : "leftSelectStart", 51 : "rightLeftSelectStart"}

aDown = False
bDown = False
xDown = False 
yDown = False

patternStarted = False





# __________________________________________________________________________________________________
# pixels
#________________________________________________________________________________________

import board
import neopixel

lightCount1 = 100
lightCount2 = 100

pixels2 = neopixel.NeoPixel(board.D12, lightCount1, brightness = 0.8, auto_write = False, pixel_order = neopixel.RGB)
pixels1 = neopixel.NeoPixel(board.D13, lightCount2, brightness = 0.8, auto_write = False, pixel_order = neopixel.RGB)




# __________________________________________________________________________________________________
# dmx
#________________________________________________________________________________________
dmxUNIVERSE = 1




#__________________
#thread
#_____________________

import threading
neopixel_lock = threading.Lock()
trigger_lock = threading.Lock()

uniTrigger = None
lightingEvents_strand1 = []
lightingEvents_strand2 = []
lightingEvents_dmx = []

from queue import SimpleQueue
strand1Queue = SimpleQueue()
strand2Queue = SimpleQueue()
dmxQueue = SimpleQueue()

triggerQueues = (
	strand1Queue,
	strand2Queue, 
	dmxQueue
	)
	
triggersArray = []

import mido
import rtmidi
mido.set_backend('mido.backends.rtmidi')
input_port = mido.open_input('DeepMind12:DeepMind12 MIDI 1 20:0')
# __________________________________________________________________________________________________
# USB CONTROLLER
#________________________________________________________________________________________
# ~ import os
# ~ import usb.core
# ~ import usb.backend.libusb1
# ~ import libusb_package


# ~ backend = usb.backend.libusb1.get_backend(find_library=libusb_package.find_library)
# ~ dev = usb.core.find(idVendor=0x081f, idProduct=0xe401, backend=backend)
