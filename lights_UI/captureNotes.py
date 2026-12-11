import time
import mido
import rtmidi
import json 


def captureDriver(stop_event):
	print("hello")
	counter = 0

	mido.set_backend('mido.backends.rtmidi')
	input_port = mido.open_input('DeepMind12:DeepMind12 MIDI 1 20:0')
	print(input_port)
	running = True
	start = round(time.monotonic(), 2)
	msgs = []
	noteObjects = []
	jsonObjects = []
	while not stop_event.is_set():
		counter +=1
		for msg in input_port.iter_pending():
			if stop_event.is_set():
				break
			if((msg.type == 'note_on') | (msg.type == 'note_off')):
				counter += 1
				now = round(round(time.monotonic(), 2) - start, 2)
				val = (msg.note, msg.type, now)
				msgs.append(val)
			stop_event.wait(0.0005)
	input_port.close()
		

	for it in range(len(msgs)):
		cur = msgs[it]
		if (cur[1] =='note_on'):
			noteOpen = True
			j = it + 1
			while noteOpen:
				nextNote = msgs[j]
				if ((nextNote[1] == 'note_off') & (nextNote[0] == cur[0])):
					 startTime = cur[2]
					 duration = round(nextNote[2] - startTime, 2)
					 pitch = cur[0]
					 noteOpen = False
					 noteObj = [pitch, startTime, duration]
					 noteObjects.append(noteObj)
				j += 1

	setToZero = noteObjects[0][1]
	
	for notOb in noteObjects:
		notOb[1] = round(notOb[1] - setToZero, 2)
		data = {
			"id": -1,
			"pitchName": "-",
			"note": notOb[0],
			"startTime":notOb[1],
			"duration": notOb[2],
			"inTrigger" : False
		}
		# ~ json_text = json.dumps(data)
		# ~ print(json_text)
		jsonObjects.append(data)
		
	
	return jsonObjects
		
