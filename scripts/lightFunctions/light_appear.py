import time
import datetime
import board
import neopixel
from rpi_ws281x import Adafruit_NeoPixel, Color
import random 
from scripts import variables

lock = variables.neopixel_lock


def appear(color, strandRange,  pixels, lightCount):
	strandlower = strandRange[0]
	strandUpper = strandRange[1]
	strandRange = strandUpper - strandlower
	if (strandRange == lightCount):
		pixels.fill(color)
	else :
		i = strandlower
		while (i < strandUpper):
			pixels[i] = color
			i += 1
	with lock:
		pixels.show()







