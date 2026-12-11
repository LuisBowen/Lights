



import time
import datetime
from scripts import variables
from scripts import testVariables
from ola.ClientWrapper import ClientWrapper
import array
import threading

wrapper = None
UNIVERSE = 1

def dmxSent(state): 
	if not state.Succeeded():
		print("dmx fails")

def sendColor(color):
	r, g, b = color 
	data = array.array('B', [g, r, b, 0, 255, 0])
	wrapper.Client().SendDmx(UNIVERSE, data, dmxSent)
	
# ~ def controlDMX():
	# ~ global wrapper
	# ~ wrapper = ClientWrapper()
	# ~ ready.set()
	# ~ wrapper.Run()
	
def changeColor(color):
	wrapper._ss.Execute(lambda : sendColor(color))


def setupDMX():
	global wrapper
	wrapper = ClientWrapper()
	wrapper.Run()
	
	
def controlDMX():
	dmxThread = threading.Thread(target=setupDMX)
	dmxThread.start()
	time.sleep(1)
	changeColor((120,220, 20))
	lightingEvent = variables.lightingEvents_dmx[0]
	triggerQueue = variables.dmxQueue
	running = True
	while running:
		triggerName, triggerType, triggerTime = triggerQueue.get()
		trigger = (triggerName, triggerType)
		color = (lightingEvent.color[0], lightingEvent.color[1], lightingEvent.color[2]) 
		startTrigger = (lightingEvent.startTrigger.name, lightingEvent.startType)
		stopTrigger = (lightingEvent.stopTrigger.name, lightingEvent.stopType)
		if (trigger == startTrigger):
			time.sleep(lightingEvent.startDelay)
			changeColor(color)	
		if (trigger == stopTrigger):
			time.sleep(lightingEvent.stopDelay)
			changeColor((0,0,0))
			lightingEvent = lightingEvent.nextEvent
			if(lightingEvent == None):
				wrapper.Stop()
				running = False


