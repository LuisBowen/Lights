import time
import mido
import rtmidi
import asyncio
import fnmatch
import board
import neopixel
import threading	

lightCount = 74  # Number of LED pixels.
pixels = neopixel.NeoPixel(board.D18, lightCount, brightness = 0.9, auto_write = True, pixel_order = neopixel.GRB)
pixels[3] = (40,0,0)
pixels.show()

yellow = (255, 100, 0)
purple = (224, 13, 242)
softPink = (253, 44, 9)

mido.set_backend('mido.backends.rtmidi')
#print(mido.get_input_names())
#print("_________________________\n\n")
#input_port = mido.open_input('FANTOM-06 07 08:FANTOM-06 07 08 MIDI IN1 20:0')
currTrigger_Lock = threading.Lock()
running = True
class Trigger:
	def __init__(self, section, name, notes, nextTrigger, color, lights):
		self.section = section
		self.name = name
		self.notes = notes
		self.nextTrigger = nextTrigger
		self.color = color
		self.lights = lights

	def set_nextTrigger(self, nextTrigger):
		self.nextTrigger = nextTrigger

def lightShow():
	global currTrigger
	global running
	trig = currTrigger
	if (trig.section  == "Verse"):
		for i in range(37):
			pixels[i] = (0,0,0)
			pixels[i + 37] = softPink
	if (trig.section  == "PreChorus"):
		for i in range(37):
			pixels[i] = (0,0,0)
			pixels[i + 37] = yellow
	if (trig.section == "Chorus"):
		for i in range(37):
			pixels[i] = (0,0,0)
			pixels[i + 37] = purple
	
	low = trig.lights[0]
	high = trig.lights[1]
	while (low < high):
		pixels[low] = (trig.color[0], trig.color[1], trig.color[2])
		low = low + 1
	priorTrigger = trig
#	time.sleep(0.0001)

chorusTrigger8b = Trigger("Chorus", "Chorus_Trigger_8b", ['D3'], [], [0,0,255], [10, 20])
chorusTrigger7b = Trigger("Chorus", "Chorus_Trigger_7b", ['G3', 'G4'], [chorusTrigger8b], [0,0,255], [10, 20])
chorusTrigger6b = Trigger("Chorus", "Chorus_Trigger_6b", ['F3', 'F6', 'D#7'], [chorusTrigger7b], [0,0,255], [10, 20])
chorusTrigger5b = Trigger("Chorus", "Chorus_Trigger_5b", ['D#3', 'G6', 'D#7'], [chorusTrigger6b], [0,0,255], [10, 20])
chorusTrigger4b = Trigger("Chorus", "Chorus_Trigger_4b", ['G6', 'A#6'], [chorusTrigger5b], [0,0,255], [10, 20])
chorusTrigger3b = Trigger("Chorus", "Chorus_Trigger_3b", ['A#3', 'F6'], [chorusTrigger4b], [0,0,255], [10, 20])
chorusTrigger2b = Trigger("Chorus", "Chorus_Trigger_2b", ['F3', 'F6', 'D#7'], [chorusTrigger3b], [0,0,255], [10, 20])
chorusTrigger1b = Trigger("Chorus", "Chorus_Trigger_1b", ['D#3', 'G6', 'D#7'], [chorusTrigger2b], [0,0,255], [10, 20])

chorusTrigger4a = Trigger("Chorus", "Chorus_Trigger_4a", ['G5', 'A#5'], [], [0,0,255], [10, 20])
chorusTrigger3a = Trigger("Chorus", "Chorus_Trigger_3a", ['A#4', 'F5'], [chorusTrigger4a], [0,0,255], [10, 20])
chorusTrigger2a = Trigger("Chorus", "Chorus_Trigger_2a", ['F4', 'F5', 'D#6'], [chorusTrigger3a], [0,0,255], [10, 20])
chorusTrigger1a = Trigger("Chorus", "Chorus_Trigger_1a", ['D#4', 'G5', 'D#6'], [chorusTrigger2a], [0,0,255], [10, 20])

prechorusTrigger5c = Trigger("PreChorus", "PreChorus_Trigger_5c", ['F3'], [chorusTrigger1a], [0,0,255], [10, 20])
prechorusTrigger4c = Trigger("PreChorus", "PreChorus_Trigger_4c", ['G#3'], [prechorusTrigger5c], [0,0,255], [10, 20])
prechorusTrigger5b = Trigger("PreChorus", "PreChorus_Trigger_5b", ['F3'], [], [0,0,255], [10, 20])
prechorusTrigger4b = Trigger("PreChorus", "PreChorus_Trigger_4b", ['D#3', 'D#4'], [prechorusTrigger5b], [0,0,255], [10, 20])
prechorusTrigger5a = Trigger("PreChorus", "PreChorus_Trigger_5a", ['D3'], [], [0,0,255], [10, 20])
prechorusTrigger4a = Trigger("PreChorus", "PreChorus_Trigger_4a", ['D#5', 'G5', 'C6'], [prechorusTrigger5a], [0,0,255], [10, 20])
prechorusTrigger3 = Trigger("PreChorus", "PreChorus_Trigger_3", ['D5', 'G5', 'A#5'], [prechorusTrigger4a, prechorusTrigger4b, prechorusTrigger4c], [0,0,255], [10, 20])
prechorusTrigger2 = Trigger("PreChorus", "PreChorus_Trigger_2", ['D5', 'F5', 'A5'], [prechorusTrigger3], [0,0,255], [10, 20])
prechorusTrigger1 = Trigger("PreChorus", "PreChorus_Trigger_1", ['C5', 'D5', 'D#5', 'G5'], [prechorusTrigger2], [0,0,255], [10, 20])

verseTrigger7b = Trigger("Verse", "Verse_Trigger_7B", ['D6', 'F6', 'A6'], [], [0,0,255], [10, 20])
verseTrigger7a = Trigger("Verse", "Verse_Trigger_7A", ['F6', 'C7'], [], [0,0,255], [10, 20])
verseTrigger6 = Trigger("Verse", "Verse_Trigger_6", ['C6', 'A6'], [verseTrigger7a, verseTrigger7b], [35,35,255], [22, 28])
verseTrigger5 = Trigger("Verse", "Verse_Trigger_5", ['F6', 'A#6'], [verseTrigger6], [0,255,55], [22, 28])
verseTrigger4 = Trigger("Verse", "Verse_Trigger_4", ['G6', 'C7'], [verseTrigger5], [0,0,255], [21, 24])
verseTrigger3 = Trigger("Verse", "Verse_Trigger_3", ['F6', 'A6', 'C7'], [verseTrigger4], [255,0,0], [20, 26])
verseTrigger2 = Trigger("Verse", "Verse_Trigger_2", ['E6', 'A6', 'C7'], [verseTrigger3], [0,255,0], [19, 28])
verseTrigger1 = Trigger("Verse", "Verse_Trigger_1", ['G6', 'A6', 'A#6', 'D7',], [verseTrigger2], [0,0,255], [18, 25])

verseTrigger7a.set_nextTrigger([verseTrigger1, prechorusTrigger1])
verseTrigger7b.set_nextTrigger([verseTrigger1, prechorusTrigger1])
prechorusTrigger5a.set_nextTrigger([prechorusTrigger1, verseTrigger1])
prechorusTrigger5b.set_nextTrigger([prechorusTrigger1, verseTrigger1])
chorusTrigger4a.set_nextTrigger([chorusTrigger1a, verseTrigger1, chorusTrigger1b])

currTrigger = Trigger("Start", "startingTrigger",[], [verseTrigger1], [0, 0, 0] , [10, 20])

startTime = time.time()
notesOn = []
notes = {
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

def checkForTrigger(trigger):
	triggerSatisfied = False
	#print(str(notesOn) +"-----"+ str(trigger.notes))
	for note in trigger.notes:
		triggerSatisfied = (len(fnmatch.filter(notesOn, note)) > 0)
		if not triggerSatisfied:
			return triggerSatisfied
	return triggerSatisfied

def songScene():
	global currTrigger
	global running
	while running: 
		if (input() == ' '):
			trig = currTrigger.nextTrigger[0]
			currTrigger = currTrigger.nextTrigger[0]
			lightShow()
			print("\n			       " + trig.name)	
		elif (input() == '1'):
			trig = currTrigger.nextTrigger[1]
			currTrigger = currTrigger.nextTrigger[1]
			lightShow()
			print("\n			       " + trig.name)
		elif (input() == '2'):
			trig = currTrigger.nextTrigger[2]
			currTrigger = currTrigger.nextTrigger[2]
			lightShow()
			print("\n			       " + trig.name)
		#time.sleep(0.01)


if __name__ == '__main__':
	songScene()


	
