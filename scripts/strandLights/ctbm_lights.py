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
print(mido.get_input_names())
print("_________________________\n\n")
input_port = mido.open_input('FANTOM-06 07 08:FANTOM-06 07 08 MIDI 1 20:0')
running = True
section = "Start"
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

	
def splashOut(low, high):
	#time.sleep(0.02)
	middle = int( (low + high) / 2)
	j = middle 
	i = middle - 1
	if (middle % 2 == 1):
		x = 0
		pixels[middle] = (0,0,0)
		i = middle - 1
		j = middle + 1
	while (i >= low):
		time.sleep(0.012)
		pixels[i] = (0,0,0)
		pixels[j] = (0,0,0)
		i = i - 1
		j = j + 1
		
def fadeout(speed, green, red, blue):
	i = 0
	greenInterval = int(green / 5)
	blueInterval = int(blue / 5)
	redInterval = int(red / 5)
	while (i < 4):
		print("g: " + str(green) + "r:" + str(red) + "b: " + str(blue))
		pixels.fill((green, red, blue))
		green = green - greenInterval 
		red = red - redInterval 
		blue = blue - blueInterval
		i = i + 1
		time.sleep(0.012)
	pixels.fill((0,0,0))
		
		
	

def lightShow():
	global currTrigger
	global running
	global section 
	trig = currTrigger
	if (trig.section != section):
		section = trig.section
		if (trig.section  == "Verse"):
			for i in range(lightCount):
				pixels[i] = (0,0,0)
				pixels[i] = purple
		if (trig.section  == "PreChorus"):
			for i in range(lightCount):
				pixels[i] = (0,0,0)
				pixels[i] = yellow
			time.sleep(0.15)
			pixels.fill((0,0,0))
		if (trig.section == "Chorus"):
			for i in range(lightCount):
				pixels[i] = (0,0,0)
				pixels[i] = softPink
	else:
		low = trig.lights[0]
		high = trig.lights[1]
		
		if (section == "Verse"):
			while (low < high):
				pixels[low] = (trig.color[0], trig.color[1], trig.color[2])
				low = low + 1
			time.sleep(0.075)			
			splashOut(trig.lights[0], trig.lights[1])
		elif (section == "PreChorus"):
			pixels.fill((trig.color[0], trig.color[1], trig.color[2]))
			time.sleep(0.28)
			fadeout(1, trig.color[0], trig.color[1], trig.color[2])
			pixels.fill((0,0,0))
		else:
			low = trig.lights[0]
			high = trig.lights[1]
			while (low < high):
				pixels[low] = (trig.color[0], trig.color[1], trig.color[2])
				low = low + 1
			#time.sleep(0.1)
		priorTrigger = trig
	if(section != "PreChorus"):
		for i in range(37):
			pixels[i] = (0,0,0)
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
prechorusTrigger3 = Trigger("PreChorus", "PreChorus_Trigger_3", ['D5', 'G5', 'A#5'], [prechorusTrigger4a, prechorusTrigger4b, prechorusTrigger4c], [255,255,255], [0, 73])
prechorusTrigger2 = Trigger("PreChorus", "PreChorus_Trigger_2", ['D5', 'F5', 'A5'], [prechorusTrigger3], [224, 13, 242], [0, 73])
prechorusTrigger1 = Trigger("PreChorus", "PreChorus_Trigger_1", ['C5', 'D5', 'D#5', 'G5'], [prechorusTrigger2], [255, 100, 0], [0, 73])

verseTrigger7b = Trigger("Verse", "Verse_Trigger_7B", ['D6', 'F6', 'A6'], [], [0,0,255], [10, 20])
verseTrigger7a = Trigger("Verse", "Verse_Trigger_7A", ['F6', 'C7'], [], [0,0,255], [19, 27])
verseTrigger6 = Trigger("Verse", "Verse_Trigger_6", ['C6', 'A6'], [verseTrigger7a, verseTrigger7b], [35,35,255], [21, 30])
verseTrigger5 = Trigger("Verse", "Verse_Trigger_5", ['F6', 'A#6'], [verseTrigger6], [0,255,55], [21, 29])
verseTrigger4 = Trigger("Verse", "Verse_Trigger_4", ['G6', 'C7'], [verseTrigger5], [220,220,225], [20, 25])
verseTrigger3 = Trigger("Verse", "Verse_Trigger_3", ['A6', 'C7'], [verseTrigger4], [255,25,15], [19, 27])
verseTrigger2 = Trigger("Verse", "Verse_Trigger_2", ['E6', 'A6', 'C7'], [verseTrigger3], [15,255,25], [18, 29])
verseTrigger1 = Trigger("Verse", "Verse_Trigger_1", ['G6', 'A6', 'A#6', 'D7',], [verseTrigger2], [15,25,255], [17, 26])


verseTrigger1.set_nextTrigger([verseTrigger1, verseTrigger2])
verseTrigger2.set_nextTrigger([verseTrigger2, verseTrigger3])
verseTrigger3.set_nextTrigger([verseTrigger3, verseTrigger4])
verseTrigger4.set_nextTrigger([verseTrigger4, verseTrigger5])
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
		for msg in input_port:
			#currTime = time.time()
			#elapsedTime = round(currTime - startTime, 3)
			if((msg.type == 'note_on') | (msg.type == 'note_off')):
				pitch = notes[(msg.note % 12)] + str(int((msg.note / 12)))
				if(msg.type == 'note_on'):
					notesOn.append(pitch)
				elif(msg.type == 'note_off'):
					try:
						notesOn.remove(pitch)
					except:
						print(pitch+ ": already removed")
				for trig in currTrigger.nextTrigger:
					x = input_port.iter_pending()
					if (checkForTrigger(trig)):
						for i in x:
							pass
						notesOn.clear()
						currTrigger = trig
						lightShow()
						
						
						#print("hello")
			#			print("\n			       " + trig.name)
			
					
					
			
	#	time.sleep(0.01)


if __name__ == '__main__':
	songScene()



	
