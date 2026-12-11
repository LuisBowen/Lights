import time
import datetime
import board
import neopixel
from rpi_ws281x import Adafruit_NeoPixel, Color
import random 
from scripts import variables

lightCount = variables.lightCount1  # Number of LED pixels.
pixels = variables.pixels1
lock = variables.neopixel_lock

def splashOut(low, high, color1, color2, stop_event):
	for it in range(high - low + 1):
		with lock:
			pixels[low + it] = color2
	time.sleep(0.075)	
	interval = int((high - low + 1) / 2)
	if ((high - low + 1) % 2 == 0):
		i = low + interval
		j = i - 1
	else:
		i = low + interval 
		j = low +  interval 
	while (j >= low):
		if(not stop_event.is_set()):
			time.sleep(0.012)
			with lock:
				pixels[i] = color1
				pixels[j] = color1
			i = i + 1
			j = j - 1
		else: 
			j = 0


def splashIn(low, high, color1, color2, stop_event):
	for it in range(high - low + 1):
		with lock:
			pixels[low + it] = color1
	j = low 
	i = high
	while (j < i):
		if(not stop_event.is_set()):
			with lock:
				pixels[i] = color2
				pixels[j] = color2
			j += 1
			i -= 1
			time.sleep(0.012)
		else:
			j = i
	if (i == j):
		with lock:
			pixels[i] = color2
		time.sleep(0.012)
		
		
def lightSplashOut (low, high, color, stop_event):
	i = low 
	while (i<=high):
		with lock:
			pixels[i] = color
		i += 1
	time.sleep(0.075)
	splashOut(low, high, (0,0,0), color, stop_event)
	
def lightSplashIn (low, high, color, stop_event):
	i = low 
	while (i<=high):
		with lock:
			pixels[i] = color
		i += 1
	time.sleep(0.075)
	splashIn(low, high, color, (0,0,0), stop_event)
	
	
def splashInSplashOut(low, high, color, stop_event):
	splashIn(low, high, (0,0,0), color, stop_event)
	time.sleep(0.075)
	splashOut(low, high, (0,0,0), color, stop_event)
	time.sleep(0.05)

def splashOutSplashIn(low, high, color, stop_event):
	splashOut(low, high, color, (0,0,0), stop_event)
	time.sleep(0.075)
	splashIn(low, high, color, (0,0,0), stop_event)
	time.sleep(0.05)
	

	
# ~ lightSplashOut(low, high, (110, 210, 50), None)
# ~ time.sleep(1)
# ~ low += 10
# ~ high += 10
# ~ lightSplashIn(low, high, (210, 10, 250), None)
# ~ time.sleep(1)
# ~ low += 10
# ~ high += 10
# ~ splashInSplashOut(low, high, (210, 10, 250), None)
# ~ time.sleep(1)
# ~ low += 10
# ~ high += 10
# ~ splashOutSplashIn(low, high, (10, 210, 50), None)


