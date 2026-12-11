import time
import datetime
import board
import neopixel
from rpi_ws281x import Adafruit_NeoPixel, Color
import random 
from scripts import variables

# LED strip configuration:
lightCount = variables.lightCount1  # Number of LED pixels.
LED_DMA = 10          # DMA channel to use for generating signal (try 10)
LED_BRIGHTNESS = 255  # Set to 0 for darkest and 255 for brightest
# True to invert the signal (when using NPN transistor level shift)
LED_INVERT = False

lock = variables.neopixel_lock

pixels = variables.pixels1 


def snakeRight(fadeTail, center, color1, color2, speed, stop_event):
	if ((speed > 100) | (speed < 1)):
		raise Exception("speed not valid")
	speed = speed - 1
	subInt = (0.03 - 0.00005) / 100
	sleepTime =  0.03 - (subInt * speed) 
	#print("speed : ", speed, "\nsleeptime : ", sleepTime)
	colorFade = (int(color2[0] / 8), int(color2[1] / 8), int(color2[2] / 8))
	block = center + (2 * fadeTail)
	i = 0
	while (i < (lightCount + block)):
		if(not stop_event.is_set()):
			with lock:
				pixels.fill(color1)
			spot = i - block 
			for it in range(fadeTail):
				if ((spot >= 0) & (spot < lightCount)):
					with lock:
						pixels[spot] = colorFade
				spot = spot + 1
			for it in range(center):
				if ((spot >= 0) & (spot < lightCount)):
					with lock:
						pixels[spot] = color2
				spot = spot + 1
			for it in range(fadeTail):
				if ((spot >= 0) & (spot < lightCount)):
					with lock:
						pixels[spot] = colorFade
				spot = spot + 1
			i = i +1
			time.sleep(sleepTime)
		else: 
			i = lightCount+ block
	with lock:
		pixels.fill(color1)
	

def snakeLeft(fadeTail, center, color1, color2, speed, stop_event):
	if ((speed > 100) | (speed < 1)):
		raise Exception("speed not valid")
	speed = speed - 1
	subInt = (0.03 - 0.00005) / 100
	sleepTime =  0.03 - (subInt * speed) 
	#print("speed : ", speed, "\nsleeptime : ", sleepTime)
	colorFade = (int(color2[0] / 8), int(color2[1] / 8), int(color2[2] / 8))
	block = center + (2 * fadeTail)
	i = lightCount + block
	while (i > 0):
		if(not stop_event.is_set()):
			with lock:
				pixels.fill(color1)
			spot = i - block 
			for it in range(fadeTail):
				if ((spot >= 0) & (spot < lightCount)):
					with lock:
						pixels[spot] = colorFade
				spot = spot + 1
			for it in range(center):
				if ((spot >= 0) & (spot < lightCount)):
					with lock:
						pixels[spot] = color2
				spot = spot + 1
			for it in range(fadeTail):
				if ((spot >= 0) & (spot < lightCount)):
					with lock:
						pixels[spot] = colorFade
				spot = spot + 1
			i = i - 1
			time.sleep(sleepTime)
		else:
			i = 0
	with lock:
		pixels.fill(color1)
	

def snakeIn(fadeTail, center, direction, color, speed, count, stop_event):
	if (not((direction == "R") | (direction == "L"))):
		raise Exception("direction  invalid")
	order = []
	if(direction == "R"):
		order = ["R", "L"]
	elif(direction == "L"):
		order = ["L", "R"]
	i = 0
	while (i < count):
		currDirection = order[i % 2]	
		
		if (currDirection == "R"):
			snakeRight(fadeTail, center, (0,0,0), color, speed, stop_event)
		if (currDirection == "L"):
			snakeLeft(fadeTail, center, (0,0,0), color, speed, stop_event)
		time.sleep(0.005)
		i += 1;
	with lock:
		pixels.fill(color)
	

def snakeBetween(fadeTail, center, direction, color1, color2, speed, count, stop_event):
	if (not((direction == "R") | (direction == "L"))):
		raise Exception("direction  invalid")
	order = []
	if(direction == "R"):
		order = ["R", "L"]
	elif(direction == "L"):
		order = ["L", "R"]
	i = 0
	while (i < count):
		currDirection = order[i % 2]	
		
		if (currDirection == "R"):
			snakeRight(fadeTail, center, color1, color2, speed, stop_event)
		if (currDirection == "L"):
			snakeLeft(fadeTail, center, color1, color2, speed, stop_event)
		time.sleep(0.005)
		i += 1;
	with lock:
		pixels.fill(color2)
	


# ~ color = (240, 30, 45)
# ~ color2 = ( 10, 250, 50) 

# ~ fadeTail = 3
# ~ center = 4

# ~ time.sleep(0.4)
# ~ snakeIn(fadeTail, center, "L", (240, 30, 45), 1, 3, None)
# ~ time.sleep(1.25)
# ~ pixels.fill(color2)
# ~ time.sleep(0.3)
# ~ snakeBetween(fadeTail, center, "R", color2, (200,40,10), 100, 8, None)




