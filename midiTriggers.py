import time
import threading	
from scripts.lightFunctions import strandControl
from scripts.lightFunctions import dmxControl
from scripts import variables
from lightsCompiler import compilerDriver


def startThreads():
	strand1Thread = None
	if strand1Thread is not None and strand1Thread.is_alive():
		strand1Thread.join()
		
	strand1Thread = threading.Thread(target = strandControl.controlStrand, args = (1,))
	strand1Thread.start()

	strand2Thread = None
	if strand2Thread is not None and strand2Thread.is_alive():
		strand2Thread.join()
		
	strand2Thread = threading.Thread(target = strandControl.controlStrand, args = (2,))
	strand2Thread.start()

	dmxThread = None
	if dmxThread is not None and dmxThread.is_alive():
		dmxThread.join()
		
	dmxThread = threading.Thread(target = dmxControl.controlDMX)
	dmxThread.start()
	packed = [strand1Thread, strand2Thread, dmxThread]
	# ~ packed = [strand2Thread, dmxThread]
	return packed

# ~ if not dmxControl.reay.wait(timeout = 7):
	# ~ raise RuntimeError("dmx not initialized")


def checkForTrigger(trigger, watchFor, currPRESSED):
	triggerSatisfied = False
	for note in trigger.notes:
		if (watchFor == 'P'):
			triggerSatisfied = note in currPRESSED
		elif (watchFor == 'R'):
			triggerSatisfied = note not in currPRESSED
		if not triggerSatisfied:
			return triggerSatisfied
	return triggerSatisfied


def mainExecution(song_name):
	scale = {
		0 : "C",
		1 : "C#",
		2 : "D",
		3 : "D#",
		4 : "E",
		5 : "F",
		6 : "F#",
		7 : "G",
		8 : "G#",
		9 : "A",
		10 : "A#",
		11 : "B"
	} 
	compilerDriver(song_name)
	threadsPacked = startThreads()
	
	currTrigger = variables.triggersArray[0].nextTrigger
	running = True
	currPRESSED = []
	watchFor = 'P' 
	triggerLock = variables.trigger_lock
	input_port = variables.input_port
	print("	_______\n	|READY| \n 	|_____|")
	i = 0
	for clear in input_port.iter_pending():
		a = 0
	while running: 
		i += 1
		if (i % 15000 == 0):
			allDead = True
			for thread in threadsPacked:
				if thread.is_alive():
					allDead = False
			if (allDead):
				running = False
			
		for msg in input_port.iter_pending():
			if((msg.type == 'note_on') | (msg.type == 'note_off')):
				pitch = scale[(msg.note % 12)] + str(int((msg.note / 12)) - 1)
				status = msg.type[5:]	
				if (status == 'on'):
					currPRESSED.append(pitch)
				elif (status == 'off'):
					try: 
						currPRESSED.remove(pitch)
					except: 
						print(pitch + " already removed")
				sat = checkForTrigger(currTrigger, watchFor, currPRESSED)
				if (sat):
					trigger = (currTrigger.name, watchFor, time.monotonic())
					for triggerQueue in variables.triggerQueues:
						triggerQueue.put(trigger)
					with triggerLock:
						variables.uniTrigger = (currTrigger.name, watchFor)
					if (watchFor == 'R'):
						currPRESSED.clear()
						currTrigger = currTrigger.nextTrigger
						watchFor = 'P'
					elif(watchFor == 'P'):
						watchFor = 'R'
		
		
# ~ mainExecution("Bruce")
