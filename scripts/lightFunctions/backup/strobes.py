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


def strobeIn(color, speed, pixels, stop_event):
	sleeptime = 0.02
	smoothness = round(speed/ sleeptime, 5)
	if (speed not in [0.4, 0.8, 1.2]):
		raise Exception("speed not valid")	
	if (smoothness !=  int(smoothness)):
		print(round(smoothness, 50))
		raise Exception ("need better sleeptime")
	try:
		redVal = color[0]
		greenVal = color[1]
		blueVal = color[2]
	except:
		raise Exception("color not valid")
	redInt = redVal / (smoothness + 1)
	greenInt = greenVal / (smoothness + 1)
	blueInt = blueVal / (smoothness + 1)

	redTrueVal = 0 
	greenTrueVal = 0 
	blueTrueVal = 0
	with lock:
		pixels.fill((0, 0 , 0))

	sub = 0.125* sleeptime
	time.sleep(sleeptime)
	for it in range(int(smoothness)):
		if(not stop_event.is_set()):	
			i = 0
			redTrueVal = redTrueVal + redInt
			greenTrueVal = greenTrueVal + greenInt
			blueTrueVal = blueTrueVal + blueInt
			red = round(redTrueVal)
			blue = round(blueTrueVal)
			green = round(greenTrueVal)
			if(it > ( smoothness - 8)):
				sleeptime = sleeptime -  sub
			while i < 2:
				i += 1
				with lock:
					pixels.fill((red, green, blue))
				time.sleep(sleeptime)
				
				with lock:
					pixels.fill((0, 0, 0))
				time.sleep(1.5*sleeptime)
		else: 
			it = int(smoothness)
	for finFlash in range(4):
		with lock:
			pixels.fill((redVal, greenVal, blueVal))
		time.sleep(sleeptime)
		with lock:
			pixels.fill((0, 0, 0))
		time.sleep(sleeptime)
	with lock:
		pixels.fill((redVal, greenVal, blueVal))
		


def strobeOut(color, speed, stop_event):
	sleeptime = 0.02
	smoothness = round(speed/ sleeptime, 5)
	if (speed not in [0.4, 0.8, 1.2]):
		raise Exception("speed not valid")
	if (smoothness !=  int(smoothness)):
		raise Exception ("need better sleeptime")
	try:
		redVal = color[0]
		greenVal = color[1]
		blueVal = color[2]
	except:
		raise Exception("color not valid")	
				
	redInt = redVal / (smoothness + 1)
	greenInt = greenVal / (smoothness + 1)
	blueInt = blueVal / (smoothness + 1)
	redTrueVal = redVal 
	greenTrueVal = greenVal 
	blueTrueVal = blueVal
	
	plus = sleeptime * 0.125
	sleeptime = sleeptime - (7 * plus)
	
	for finFlash in range(4):
		with lock:
			pixels.fill((redVal, greenVal, blueVal))
		time.sleep(sleeptime)
		with lock:
			pixels.fill((0,0,0))
		time.sleep(sleeptime)
		
	for it in range(int(smoothness)):
		if(not stop_event.is_set()):
			i = 0
			redTrueVal = redTrueVal - redInt
			greenTrueVal = greenTrueVal - greenInt
			blueTrueVal = blueTrueVal - blueInt
			red = round(redTrueVal)
			blue = round(blueTrueVal)
			green = round(greenTrueVal)
			
			if(it < ( 7)):
				sleeptime = sleeptime + plus
			while i < 2:
				i +=1
				with lock:
					pixels.fill((red, green, blue))
				time.sleep(sleeptime)
				with lock:
					pixels.fill((0, 0, 0))
				time.sleep(1.5*sleeptime)
		else:
			it = int(smoothness)
	with lock:
		pixels.fill((0, 0, 0))


def strobeBetween(color1, color2, speed, stop_event):
	sleeptime = 0.02
	smoothness = round(speed/ sleeptime, 5)
	if (speed not in [0.4, 0.8, 1.2]):
		raise Exception("speed not valid")
	if (smoothness !=  int(smoothness)):
		raise Exception ("need better sleeptime")
	try:
		redVal1 = color1[0]
		greenVal1 = color1[1]
		blueVal1 = color1[2]
		redVal2 = color2[0]
		greenVal2 = color2[1]
		blueVal2 = color2[2]
	except:
		raise Exception("color not valid")				
	redInt = (redVal1 - redVal2 )/ (smoothness + 1)
	greenInt = (greenVal1 - greenVal2 )/ (smoothness + 1)
	blueInt = (blueVal1 - blueVal2 )/ (smoothness + 1)
	redTrueVal = redVal1 
	greenTrueVal = greenVal1 
	blueTrueVal = blueVal1	
	for it in range(int(smoothness)):
		if(not stop_event.is_set()):
			i = 0
			redTrueVal = redTrueVal - redInt
			greenTrueVal = greenTrueVal - greenInt
			blueTrueVal = blueTrueVal - blueInt
			red = round(redTrueVal)
			blue = round(blueTrueVal)
			green = round(greenTrueVal)
			while i < 2:
				i +=1
				with lock:
					pixels.fill((red, green, blue))
				time.sleep(sleeptime)
				with lock:
					pixels.fill((0, 0, 0))
				time.sleep(1.5*sleeptime)
		else:
			it = int(smoothness)
	with lock:
		pixels.fill((redVal2, greenVal2, blueVal2))
	
	
color = (250, 20, 35)
# ~ color2 = ( 10, 250, 50) 
# ~ color3  = (50, 160, 250)
# ~ test = 1.2
#choppy and slow 
# ~ pixels.fill((0,0,0))
# ~ time.sleep(2)
# ~ strobeIn(color, test)
# ~ time.sleep(1)
# ~ strobeBetween(color, color2, test)
# ~ time.sleep(1)
# ~ strobeOut(color2, test)





