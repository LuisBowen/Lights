import json
import random 
from scripts import variables
from scripts import colors



class Note:
    def __init__(self, startTime, duration, 
                    inTrigger, objectId, pitchName, triggerID):
        self.startTime = float(startTime)
        self.duration = float(duration)
        self.inTrigger = inTrigger 
        self.objectId = int(objectId)
        self.pitchName = pitchName 
        self.triggerID = triggerID
    def __str__(self):
        strRet = str(self.pitchName)+ "-" + str(self.objectId)
        return strRet 

class Trigger:
    def __init__(self, name, notes, nextTrigger, triggersArray, notesArray):
        self.name = name
        self.notes = notes
        if("nop" in self.name):
            self.nextTrigger = nextTrigger
        else:
            self.nextTrigger = getTriggerFromName(nextTrigger, triggersArray)
    def __str__(self):
        pitchNames = []
        name = self.name
        nextTrigger = "XXX"
        for n in self.notes:
            # ~ pitchNames.append(getNoteFromID(n, notesArray).pitchName)
            pitchNames.append(n)
        if (self.nextTrigger) is not None:
            nextTrigger = self.nextTrigger.name

        strRet = name + "-" + str(pitchNames) + "---->" + nextTrigger
        return strRet


class LightingEvent:
    def __init__(self, light, color, rangeBottom, rangeTop, 
                startTrigger, startDelay, startType,
                stopTrigger, stopDelay, stopType, 
                nextEvent, eventID, triggersArray, eventsArray, data):
        if (light == 1):
            self.light = "strand1"
        elif (light == 2):
            self.light = "strand2"
        elif (light == 3):
            self.light = "DMX"
        self.color = colorTranslator(color)
        self.strandRange = [rangeBottom, rangeTop]
        self.startTrigger = getTriggerFromName(startTrigger, triggersArray)
        self.startDelay = float(startDelay)
        self.startType = startType
        self.stopTrigger = getTriggerFromName(stopTrigger, triggersArray)
        self.stopDelay = float(stopDelay)
        self.stopType = stopType
        self.nextEvent = getEventFromName(nextEvent, eventsArray)
        self.name = eventID
        self.data = data
    def __str__(self):
        strRet = self.light + "-" + self.startTrigger.name + self.startType +"-" + self.stopTrigger.name + self.stopType + \
                "\n" + str(self.color) + " on range " + str(self.strandRange) + "\n" + self.name\
                + "\n__________________________" 
        return strRet


def note_numberToName(note):
    notes = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    n = notes[note % 12]
    o = str(int((note / 12)))
    pitch = n + o
    return pitch

def colorTranslator(colorName):
    BRIGHTNESS_CONSTANT = 3
    brightnessLevels = {1:10, 2:20, 3:40}
    brightnessMultiple = brightnessLevels[BRIGHTNESS_CONSTANT]
    
    
    color = colors.colorsDict[colorName]
    ret = ((color[0]*brightnessMultiple), (color[1]*brightnessMultiple), (color[2]*brightnessMultiple))
    return ret

def getTriggerFromName(triggerName, triggersArray):
    if triggerName == None:
        return None
    for trig in triggersArray:
        if trig.name == triggerName:
            return trig
    else: 
        return None

def getEventFromName(eventName, eventsArray):
    if eventName == None:
        return None
    for event in eventsArray:
        if event.name == eventName:
            return event
    else: 
        return None

def getNoteFromID(noteID, notesArray):
    for note in notesArray:
        if note.objectId == noteID:
            return note
    return None 

def triggerScan(trigger1, trigger2, notesArray, triggersArray):
    start = 0
    stop = 0
    if trigger1.name == "head-nop":
        start = 0
    else:
        start = max(trigger1.notes)

    stop = min(trigger2.notes)
    notes = trigger2.notes
    notesLen = len(notes)
    start = start + notesLen
    while (start < stop):
        #analyze this chunk of notes - goes into notes_inbetween
        i = 0
        notes_inbetween = [] 
        notes_inbetween_pitches = []
        notes_inbetween_times = []
        while i < notesLen:
            n = getNoteFromID((start - i), notesArray)
            notes_inbetween.append(n)
            notes_inbetween_pitches.append(n.pitchName)
            arrMin = n.startTime
            arrMax = arrMin + n.duration
            arrTime = []
            while (arrMin <= arrMax):
                arrTime.append(round(arrMin,3))
                arrMin += 0.01
            notes_inbetween_times.append(arrTime)
            i += 1
        start += 1

        notes_inbetween = notes_inbetween[::-1]
        notes_inbetween_pitches = notes_inbetween_pitches[::-1]
        notes_inbetween_times = notes_inbetween_times[::-1]

        #does this chunk match the notes for the next trigger?
        allNotes = True 
        for note in notes:
            if not ((getNoteFromID(note, notesArray).pitchName) in (notes_inbetween_pitches)):
                allNotes = False
        
        timeOverlap = True
        for it in range(len(notes_inbetween_times)):
            i = it + 1
            while i < len(notes_inbetween_times):
                arr1 = notes_inbetween_times[it]
                arr2 = notes_inbetween_times[i]
                overlap = not set(arr1).isdisjoint(arr2)
                if not overlap:
                    timeOverlap = False
                i += 1


        if (allNotes & timeOverlap):
            global nopCount
            name = "trigger" + "-nop" + str(nopCount)
            nopCount += 1
            notes_new = []
            for n_ib in notes_inbetween:
                 notes_new.append(n_ib.objectId)
            triggerNop = Trigger(name, notes_new, trigger1.nextTrigger, triggersArray, notesArray)
            trigger1.nextTrigger = triggerNop
            return True
       
    return False 



def parseJson(notesArray, triggersArray, eventsArray, songName):
    f = "songs/"+songName +"/"+songName +"Export.json"
    
    with open(f, "r") as file:
        data = json.load(file)
        notes = data["notes"]
        triggers = data["triggers"]["nodes"][::-1]
        l_es = data["lightingEvents"]["nodes"][::-1]
        
        for note in notes:
            startTime = note["startTime"]
            duration = note["duration"]
            inTrigger = note["inTrigger"]
            objectId = note["id"]
            pitchName = note["pitchName"]
            triggerID = note["triggerId"]
            n = Note(startTime, duration, inTrigger, objectId, pitchName, triggerID)
            notesArray.append(n)

        triggerTail = Trigger("tail-nop", [], None, triggersArray, notesArray)
        triggersArray.append(triggerTail)
        for trigger in triggers:
            name = trigger["id"]
            notes = trigger["noteIds"]
            nextTrigger = trigger["next"]
            t = Trigger(name, notes, nextTrigger, triggersArray, notesArray)
            triggersArray.append(t)
        triggerHead = Trigger("head-nop", [], None, triggersArray, notesArray)
        triggersArray.append(triggerHead)
        triggersArray[1].nextTrigger = triggerTail
        triggersArray = triggersArray[::-1]
        triggerHead.nextTrigger = triggersArray[1]

        for l_e in l_es:
            light = l_e["light"]
            color = l_e["color"]
            rangeBottom = l_e["rangeBottom"]
            rangeTop = l_e["rangeTop"]
            startTrigger = l_e["startTriggerId"]
            startDelay = l_e["startDelay"]
            startType = l_e["startType"]
            stopTrigger = l_e["stopTriggerId"]
            stopDelay = l_e["stopDelay"]
            stopType = l_e["stopType"]
            nextEvent = l_e["next"]
            name = l_e["id"]
            data = l_e["data"]
            e = LightingEvent(light, color, rangeBottom, rangeTop, 
                                startTrigger, startDelay, startType,
                                stopTrigger, stopDelay, stopType,
                                nextEvent, name, triggersArray, eventsArray, data)
            eventsArray.append(e)
        eventsArray = eventsArray[::-1]
        
    ret = [notesArray, triggersArray, eventsArray]
    return ret


def triggersAddNOPS(triggersArray, notesArray):
    tr = 0
    end = len(triggersArray)
    while (tr < end - 2):
        check = triggerScan(triggersArray[tr], triggersArray[tr + 1], notesArray, triggersArray)
        if check:
            triggersArray_new = []
            cur = triggersArray[0]
            while cur != None:
                triggersArray_new.append(cur)
                cur = cur.nextTrigger
            triggersArray = triggersArray_new
            end = len(triggersArray)
        tr += 1


nopCount = 1
def compilerDriver(songname):
    notesArray = []
    triggersArray = []
    eventsArray = []
    # ~ nopCount = 1
    packed = parseJson(notesArray, triggersArray, eventsArray, songname)
    notesArray = packed[0]
    triggersArray = packed[1]
    eventsArray = packed[2]
    triggersAddNOPS(triggersArray, notesArray)
    
    
    trig = triggersArray[0]
    newArr = []
    j = True
    while j:
        newArr.append(trig)
        if "tail" in trig.name:
           j = False
        else:
           trig = trig.nextTrigger
        
    triggersArray = newArr
    for t in triggersArray:
        note_pitches = []
        for note in t.notes:
            note_pitches.append(getNoteFromID(note, notesArray).pitchName)
        t.notes = note_pitches
        t.notes = note_pitches
        # ~ print(t)


    strand1 = []
    strand2 = []
    dmx = []
    for e in eventsArray:
        if e.light == "strand1":
            strand1.append(e)
        elif e.light == "strand2":
            strand2.append(e)
        elif e.light == "DMX":
            dmx.append(e)
    for it in range(len(strand1)):
        if (it == len(strand1) - 1):
            strand1[it].nextEvent = None
        else:
            strand1[it].nextEvent = strand1[it+1]
    
    for it2 in range(len(strand2)):
        if (it2 == len(strand2) - 1):
            strand2[it2].nextEvent = None
        else:
            strand2[it2].nextEvent = strand2[it2+1]
    
    for d in range(len(dmx)):
        if (d == len(dmx) - 1):
            dmx[d].nextEvent = None
        else:
            dmx[d].nextEvent = dmx[d+1]
            
    variables.triggersArray = triggersArray
    variables.lightingEvents_strand1 = strand1
    variables.lightingEvents_strand2 = strand2
    variables.lightingEvents_dmx = dmx
        


    
