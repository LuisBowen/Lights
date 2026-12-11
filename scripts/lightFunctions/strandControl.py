import time
import datetime
import board
import neopixel
from rpi_ws281x import Adafruit_NeoPixel, Color
from scripts import variables
from scripts import testVariables
from scripts.lightFunctions import light_appear
from scripts.lightFunctions import light_strobes


lock = variables.neopixel_lock
def controlStrand(threadKey):
	if threadKey == 1:
		pixels = variables.pixels1
		lightCount = variables.lightCount1
		lightingEvent = variables.lightingEvents_strand1[0]
		triggerQueue = variables.strand1Queue
	elif threadKey == 2:
		pixels = variables.pixels2
		lightCount = variables.lightCount2
		lightingEvent = variables.lightingEvents_strand2[0]
		triggerQueue = variables.strand2Queue
	running = True
	while(running):
		triggerName, triggerType, triggerTime = triggerQueue.get()
		trigger = (triggerName, triggerType)
		strandLower = lightingEvent.strandRange[0]
		strandUpper = lightingEvent.strandRange[1]
		startDelay = lightingEvent.startDelay
		stopDelay = lightingEvent.stopDelay
		strandRange = strandUpper - strandLower
		startTrigger = (lightingEvent.startTrigger.name, lightingEvent.startType)
		stopTrigger = (lightingEvent.stopTrigger.name, lightingEvent.stopType)
		now = time.monotonic()
		
		if (trigger == startTrigger):
			time.sleep(startDelay)
			if("strobe_in" in lightingEvent.data.lower()):
				now = time.monotonic()
				light_strobes.strobeIn(lightingEvent.color, pixels, lightCount) 
				elapsedTime = (time.monotonic() - now)
				if (startTrigger == stopTrigger):
					stopDelay -= elapsedTime
				# ~ print(round(elapsedTime, 3))
			light_appear.appear(lightingEvent.color, [strandLower, strandUpper], pixels, lightCount)

		if (trigger == stopTrigger):
			time.sleep(stopDelay)
			if("strobe_out" in lightingEvent.data.lower()):
				print("holla")
				light_strobes.strobeOut(lightingEvent.color, pixels, lightCount) 
			elif ("fade_out" in lightingEvent.data.lower()):
				y = 0
			
			pixels.fill((0,0,0))
			with lock:
				pixels.show()
			lightingEvent = lightingEvent.nextEvent
			if(lightingEvent == None):
				running = False
