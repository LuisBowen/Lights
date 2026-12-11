import time
import datetime
import board
import neopixel
from rpi_ws281x import Adafruit_NeoPixel, Color
import random 
from scripts import variables

lock = variables.neopixel_lock
# LED strip configuration:
lightCount = variables.lightCount1  # Number of LED pixels.
LED_DMA = 10          # DMA channel to use for generating signal (try 10)
LED_BRIGHTNESS = 255  # Set to 0 for darkest and 255 for brightest
# True to invert the signal (when using NPN transistor level shift)
LED_INVERT = False


pixels = variables.pixels1

#smoothness will be 1 - 10
#speed will be 1 - 10
def fadeIn(color, smoothness, speed, stop_event):
	INPUT_CONSTANT = 100
	SPEED_CONSTANT = 16
	
	if ((smoothness < 1) | (smoothness > 500)):
		raise Exception("smoothness value not valid")
	if ((speed < 1) | (speed > INPUT_CONSTANT)):
		raise Exception("speed value not valid")
	try:
		redVal = color[0]
		greenVal = color[1]
		blueVal = color[2]
	except:
		raise Exception("color not valid")
	speedDict = {}

	for it in range(speed):
		sleepDiff = SPEED_CONSTANT / speed
		speedDict[(it + 1)] = round(SPEED_CONSTANT  - ((sleepDiff * it)), 4)
			
	redInt = redVal / (smoothness + 1)
	greenInt = greenVal / (smoothness + 1)
	blueInt = blueVal / (smoothness + 1)
	redTrueVal = 0 
	greenTrueVal = 0 
	blueTrueVal = 0
	with lock:
		pixels.fill((0, 0 , 0))
	sleeptime = speedDict[speed] / (smoothness + 1) 
	time.sleep(sleeptime)
	for it in range(smoothness):
		if(not stop_event.is_set()):
			redTrueVal = redTrueVal + redInt
			greenTrueVal = greenTrueVal + greenInt
			blueTrueVal = blueTrueVal + blueInt
			red = round(redTrueVal)
			blue = round(blueTrueVal)
			green = round(greenTrueVal)
			with lock:
				pixels.fill((red, green, blue))
			time.sleep(sleeptime)
		else: 
			it = smoothness
	with lock:
		pixels.fill((redVal, greenVal, blueVal))


#smoothness will be 1 - 10
#speed will be 1 - 10
def fadeOut(color, smoothness, speed, stop_event):
	INPUT_CONSTANT = 100
	SPEED_CONSTANT = 16
	
	if ((smoothness < 1) | (smoothness > 500)):
		raise Exception("smoothness value not valid")
	if ((speed < 1) | (speed > INPUT_CONSTANT)):
		raise Exception("speed value not valid")
	try:
		redVal = color[0]
		greenVal = color[1]
		blueVal = color[2]
	except:
		raise Exception("color not valid")
	speedDict = {}

	for it in range(speed):
		sleepDiff = SPEED_CONSTANT / speed
		speedDict[(it + 1)] = round(SPEED_CONSTANT  - ((sleepDiff * it)), 4)
			
	redInt = redVal / (smoothness + 1)
	greenInt = greenVal / (smoothness + 1)
	blueInt = blueVal / (smoothness + 1)
	redTrueVal = redVal 
	greenTrueVal = greenVal 
	blueTrueVal = blueVal
	with lock:
		pixels.fill((redVal, greenVal , blueVal))
	sleeptime = speedDict[speed] / (smoothness + 1) 
	time.sleep(sleeptime)
	for it in range(smoothness):
		if(not stop_event.is_set()):
			redTrueVal = redTrueVal - redInt
			greenTrueVal = greenTrueVal - greenInt
			blueTrueVal = blueTrueVal - blueInt
			red = round(redTrueVal)
			blue = round(blueTrueVal)
			green = round(greenTrueVal)
			with lock:
				pixels.fill((red, green, blue))
			time.sleep(sleeptime)
		else: 
			it = smoothness
	with lock:
		pixels.fill((0, 0, 0))
	
	


#smoothness will be 1 - 10
#speed will be 1 - 10
def fadeBetween(color1, color2, smoothness, speed, stop_event):
	INPUT_CONSTANT = 100
	SPEED_CONSTANT = 16
	
	if ((smoothness < 1) | (smoothness > 500)):
		raise Exception("smoothness value not valid")
	if ((speed < 1) | (speed > INPUT_CONSTANT)):
		raise Exception("speed value not valid")
	try:
		redVal1 = color1[0]
		greenVal1 = color1[1]
		blueVal1 = color1[2]
		redVal2 = color2[0]
		greenVal2 = color2[1]
		blueVal2 = color2[2]
	except:
		raise Exception("color not valid")
	speedDict = {}

	for it in range(speed):
		sleepDiff = SPEED_CONSTANT / speed
		speedDict[(it + 1)] = round(SPEED_CONSTANT  - ((sleepDiff * it)), 4)
			
	redInt = (redVal1 - redVal2 )/ (smoothness + 1)
	greenInt = (greenVal1 - greenVal2 )/ (smoothness + 1)
	blueInt = (blueVal1 - blueVal2 )/ (smoothness + 1)
	redTrueVal = redVal1 
	greenTrueVal = greenVal1 
	blueTrueVal = blueVal1
	with lock:
		pixels.fill((redVal1, greenVal1 , blueVal1))
	sleeptime = speedDict[speed] / (smoothness + 1) 
	time.sleep(sleeptime)
	for it in range(smoothness):
		if(not stop_event.is_set()):
			redTrueVal = redTrueVal - redInt
			greenTrueVal = greenTrueVal - greenInt
			blueTrueVal = blueTrueVal - blueInt
			red = round(redTrueVal)
			blue = round(blueTrueVal)
			green = round(greenTrueVal)
			with lock:
				pixels.fill((red, green, blue))
			time.sleep(sleeptime)
		else:
			it = smoothness
	with lock:
		pixels.fill((redVal2, greenVal2, blueVal2))
	
	
	
# ~ color = (250, 22, 180)
# ~ color2 = ( 120, 240, 58) 

# ~ #choppy and slow 
# ~ pixels.fill((0,0,0))
# ~ time.sleep(2)
# ~ fadeIn(color, 2, 2)
# ~ time.sleep(1)

# ~ #smooth and slow
# ~ pixels.fill((0,0,0))
# ~ time.sleep(2)
# ~ fadeIn(color, 95, 10)
# ~ time.sleep(3)
# ~ fadeOut(color, 95, 10)

#smooth and fast
# ~ pixels.fill((0,0,0))
# ~ time.sleep(2)
# ~ fadeIn(color, 95, 95)
# ~ time.sleep(3)
# ~ fadeOut(color, 95, 95)

# ~ time.sleep(1)
# ~ pixels.fill(color)
# ~ time.sleep(1)
# ~ fadeBetween(color, color2, 90, 75)
# ~ time.sleep(3)
# ~ fadeBetween(color2, color, 90, 75)
# ~ time.sleep(3)
