import time
import datetime
import board
import neopixel
from rpi_ws281x import Adafruit_NeoPixel, Color
import random 
from scripts import variables
import threading

# LED strip configuration:
lightCount = variables.lightCount1  # Number of LED pixels.
lock = variables.neopixel_lock

pixels = variables.pixels1

def scatter(color1, color2, speed, blocksize, stop_event):
	if ((speed <= 0) | (speed > 100)):
		raise Exception("speed invalid")
	if ((blocksize < 1) | (blocksize > 6)):
		raise Exception("blocksize Invalid")
	sleeptime = 0.03 - ((0.0003) * (speed - 1))
	arr = random.sample(range(lightCount), lightCount)
	with lock:
		pixels.fill((color1))
	for it in range(lightCount):
		if(not stop_event.is_set()):
			with lock:
				pixels.fill(color1)
				for b in range(blocksize):
					pixels[(arr[it] + b) %lightCount] = color2
			time.sleep(sleeptime)
		else:
			break
	
	

def scatterRandom(color1, speed, blocksize, stop_event):
	if ((speed <= 0) | (speed > 100)):
		raise Exception("speed invalid")
	if ((blocksize < 1) | (blocksize > 6)):
		raise Exception("blocksize Invalid")
	sleeptime = 0.03 - ((0.0003) * (speed - 1))
	arr = random.sample(range(lightCount), lightCount)
	arr2 = random.sample(range(250), 250)
	with lock:
		pixels.fill((color1))
	for it in range(lightCount):
		if(not stop_event.is_set()):
			with lock:
				color2 = (arr2[it % lightCount], arr2[(it + 5) % lightCount], arr2[(it + 10) % lightCount])
				pixels.fill(color1)
				for b in range(blocksize):
					pixels[(arr[it] + b) %lightCount] = color2
			time.sleep(sleeptime)
		else:
			break
	

def scatterFill(color, speed, stop_event):
	if ((speed <= 0) | (speed > 100)):
		raise Exception("speed invalid")
	sleeptime = 0.03 - ((0.0003) * (speed - 1))
	arr = random.sample(range(lightCount), lightCount)
	for it in range(lightCount):
		if(not stop_event.is_set()):
			with lock:
				pixels[arr[it]] = color
			time.sleep(sleeptime)
		else: 
			break
		

def scatterFillRandom(speed, stop_event):
	if ((speed <= 0) | (speed > 100)):
		raise Exception("speed invalid")
	sleeptime = 0.03 - ((0.0003) * (speed - 1))
	arr2 = random.sample(range(255), 255)
	
	arr = random.sample(range(lightCount), lightCount)
	for it in range(lightCount):
		color2 = (arr2[it % lightCount], arr2[(it + 5) % lightCount], arr2[(it + 10) % lightCount])
		if(not stop_event.is_set()):
			with lock:
				pixels[arr[it]] = color2
			time.sleep(sleeptime)
		else: 
			break
		

def scatterIn_random(color, speed, blocksize, stop_event):
	scatterRandom((0,0,0), speed, blocksize, stop_event)
	pixels.fill((0,0,0))
	time.sleep(0.1)
	scatterFillRandom(speed, stop_event)
	pixels.fill(color)


def scatterIn(color, speed, blocksize, stop_event):
	scatter((0,0,0), color, speed, blocksize, stop_event)
	pixels.fill((0,0,0))
	time.sleep(0.1)
	scatterFill(color, speed, stop_event)


def scatterOut(color, speed, blocksize, stop_event):
	scatter(color, (0, 0, 0), speed, blocksize, stop_event)
	pixels.fill(color)
	time.sleep(0.1)
	scatterFill((0,0,0), speed, stop_event)


def scatterBetween(color1, color2, speed, blocksize, stop_event):
	scatter(color1, color2, speed, blocksize, stop_event)
	pixels.fill(color1)
	time.sleep(0.1)
	scatterFill(color2, speed, stop_event)


def scatterBetween_random(color1, color2, speed, blocksize, stop_event):
	scatterRandom(color1, speed, blocksize, stop_event)
	pixels.fill(color1)
	time.sleep(0.1)
	scatterFill(color2, speed, stop_event)



# ~ scatterIn((0,255,0), 80, 4, None)
# ~ time.sleep(1)
# ~ scatterBetween((0,255,0), (150, 20, 250), 40, 6, None)
# ~ time.sleep(1)
# ~ scatterOut((150,20,250), 50, 1, None)
# ~ time.sleep
# ~ pixels.fill((10, 250, 20))
# ~ time.sleep(1)
# ~ scatterRandom((10, 250, 20), 20, 3, None)
# ~ pixels.fill((10,250, 20))
# ~ time.sleep(1)
# ~ pixels.fill((0,0,0))
# ~ time.sleep(0.2)
# ~ scatterRandom((0, 0, 0), 80, 6, None)
# ~ pixels.fill((0, 0, 0))
# ~ color = (255, 0, 100)

# ~ scatterFill(color, 90)
# ~ time.sleep(1)
# ~ scatter(color, (0, 0, 0), 85, 3)
# ~ scatterFill((0, 0, 0), 90)
# ~ scatter((250, 200, 250), (100, 250, 100), 90, 5)
# ~ scatterFill((100, 250, 100), 95)

