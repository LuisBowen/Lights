import os
import usb.core
import csv
import usb.backend.libusb1
import libusb_package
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



time.sleep(5)

pixels1 = variables.pixels1
pixels2 = variables.pixels2
backend = usb.backend.libusb1.get_backend(find_library=libusb_package.find_library)
dev = usb.core.find(idVendor=0x081f, idProduct=0xe401, backend=backend)


	# ~ backend = variables.backend
	# ~ dev = variables.dev
	# ~ devices = usb.core.find(find_all =True)
	# ~ if(dev.is_kernel_driver_active(0)):
		# ~ dev.detach_kernel_driver(0)
	# ~ else:
		# ~ x = 0
	# ~ dev.set_configuration()
	# ~ print("usb setup done")




dmx_data = array.array('B', [
	210,
	22,
	225,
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
	
	




def startupIndicator():
	i = 2
	j = 0
	pixels1.fill((0,0,0))
	pixels2.fill((0,0,0))
	time.sleep(2)
	while (i < variables.lightCount1):
		pixels1[i-2] = (0, 255, 0)
		pixels1[i-1] = (255, 0, 0)
		pixels1[i] = (0, 0, 255)
		i = i + 10
	while (j < variables.lightCount2):
		pixels2[j] = (0, 240, 200)
		j = j + 5

time.sleep(2)
pixels1.fill((0,0,0))
pixels2.fill((0,0,0))
print("starting up....")

time.sleep(2)
devices = usb.core.find(find_all =True)
if(dev.is_kernel_driver_active(0)):
	dev.detach_kernel_driver(0)
else:
	x = 0
dev.set_configuration()

pixels1[10] = (0, 250, 0)
pixels2[10] = (0, 250, 0)
print("usb setup done")
 

time.sleep(2)
dmxIt = 1
dmxSucceed = False
while (dmxSucceed == False):
	time.sleep(10)
	dmxSucceed = client.SendDmx(UNIVERSE, dmx_data, dmx_sent)
	print(dmxIt, " - ", dmxSucceed)
	dmxIt += 1
# ~ usbControllerSetup()
pixels1[10] = (250, 0, 0)
pixels2[10] = (250, 0, 0)
print("dmx done")


time.sleep(2)
startupIndicator()
print("all done")


thread = None
stop_event = None
thread2 = None
stop_event2 = None

#SCATTER
aSequence = testVariables.aSequence
aSequenceParams = testVariables.aSequenceParams
aIndex = testVariables.aIndex

#FADES
xSequence =testVariables.xSequence;
xSequenceParams = testVariables.xSequenceParams
xIndex = testVariables.xIndex

#STROBES
ySequence =testVariables.ySequence;
ySequenceParams = testVariables.ySequenceParams
yIndex = testVariables.yIndex

#SNAKES
bSequence =testVariables.bSequence
bSequenceParams = testVariables.bSequenceParams
bIndex = testVariables.bIndex

#SPLASH
splashLow = testVariables.splashLow
splashHigh = testVariables.splashHigh
splashSequence =testVariables.splashSequence
splashSequenceParams = testVariables.splashSequenceParams
splashIndex = testVariables.splashIndex




while True:
	endpoint = dev.read(0x81, 8)
	endpointVal_letters = endpoint[variables.letters_index]
	endpointVal_bumpers = endpoint[variables.bumpers_index]
	endpointVal_dpadUD = endpoint[variables.dpadUD_index]
	endpointVal_dpadRL = endpoint[variables.dpadRL_index]
	if (endpointVal_dpadRL in variables.dpadRL_vals.keys()):
		print(variables.dpadRL_vals[endpointVal_dpadRL])
		while(endpointVal_dpadRL != 127):
			time.sleep(0.0001)
			endpoint = dev.read(0x81, 8)
			endpointVal_dpadRL = endpoint[variables.dpadRL_index]
	#DPAD UP AND DOWN
	elif (endpointVal_dpadUD in variables.dpadUD_vals.keys()):
		print(variables.dpadUD_vals[endpointVal_dpadUD])
		variables.patternStarted = not variables.patternStarted
		if thread2 is not None and thread2.is_alive():
			stop_event2.set()
			thread2.join()
		stop_event2 = threading.Event()
		thread2 = threading.Thread(
			target = rand1.pattern,
			args = (False, stop_event2,)
		)
		thread2.start()
		while(endpointVal_dpadUD != 127):
			time.sleep(0.0001)
			endpoint = dev.read(0x81, 8)
			endpointVal_dpadUD = endpoint[variables.dpadUD_index]
	#BUMPERS AND SELECT/START
	elif (endpointVal_bumpers in variables.bumpers_vals.keys()):
		buttonVal = variables.bumpers_vals[endpointVal_bumpers]
		if (buttonVal == "right"):
			splashLow += 1
			splashHigh += 1
		elif (buttonVal == "left"):
			splashHigh += 1
		elif(buttonVal == "start"):
			if thread is not None and thread.is_alive():
				stop_event.set()
				thread.join()
			stop_event = threading.Event()
			thread = threading.Thread(
				target = splashSequence[splashIndex % 4], 
				args = (splashLow, splashHigh, splashSequenceParams[splashIndex % 4], stop_event,)
				)
			splashIndex += 1
			thread.start()
		while(endpointVal_bumpers != 0 ):
			time.sleep(0.0001)
			endpoint = dev.read(0x81, 8)
			endpointVal_bumpers = endpoint[variables.bumpers_index]	
	#LETTERS
	elif (endpointVal_letters in variables.letters_vals.keys()):
		func = None
		params = None
		if thread is not None and thread.is_alive():
			stop_event.set()
			thread.join()
		stop_event = threading.Event()
		
		buttonVal = variables.letters_vals[endpointVal_letters]
		print(buttonVal)
		if (buttonVal == "a"):
			func = aSequence[aIndex % 5]
			params = aSequenceParams[aIndex % 5]
			aIndex += 1
		elif (buttonVal == "x"):		
			func = xSequence[xIndex % 3]
			params = xSequenceParams[xIndex % 3]
			xIndex += 1
		elif (buttonVal == "y"):		
			func = ySequence[yIndex % 3]
			params = ySequenceParams[yIndex % 3]
			yIndex += 1
		elif (buttonVal == "b"):		
			func = bSequence[bIndex % 4]
			params = bSequenceParams[bIndex % 4]
			bIndex += 1
			
		thread = threading.Thread(target = func, args = (*params, stop_event,))
		thread.start()
		while(endpointVal_letters != 15):
			time.sleep(0.01)
			endpoint = dev.read(0x81, 8)
			endpointVal_letters = endpoint[variables.letters_index]

	time.sleep(0.00008)


