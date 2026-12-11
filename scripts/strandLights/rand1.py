import time
import datetime
import board
import neopixel
from rpi_ws281x import Adafruit_NeoPixel, Color
import random 
import array


from scripts import variables

import os 
lock = variables.neopixel_lock

UNIVERSE = 1

# LED strip configuration:
# ~ lightCount = 74  # Number of LED pixels.
LED_DMA = 10          # DMA channel to use for generating signal (try 10)
LED_BRIGHTNESS = 255  # Set to 0 for darkest and 255 for brightest
# True to invert the signal (when using NPN transistor level shift)
LED_INVERT = False

lightCount = variables.lightCount2


pixels2 = variables.pixels2



red1 = int(random.betavariate(0.5, 0.5) * 255)
green1 = int(random.betavariate(0.5, 0.5) * 255)
blue1 = int(random.betavariate(0.5, 0.5) * 255)

red2 = int(random.betavariate(0.5, 0.5) * 255)
green2 = int(random.betavariate(0.5, 0.5) * 255)
blue2 = int(random.betavariate(0.5, 0.5) * 255)

red3 = int(random.betavariate(0.5, 0.5) * 255)
green3 = int(random.betavariate(0.5, 0.5) * 255)
blue3 = int(random.betavariate(0.5, 0.5) * 255)

red4 = int(random.betavariate(0.5, 0.5) * 255)
green4 = int(random.betavariate(0.5, 0.5) * 255)
blue4 = int(random.betavariate(0.5, 0.5) * 255)

 
color1 = (red1, green1, blue1) #white
color2 = (red2, green2, blue2)  #blue
color3 = (red3, green3, blue3) 
color4 = (red4, green4, blue4) #pink
colors = [color1, color2, color3, color4]
color1_light = (int(red1 / 5), int(green1 / 5), int(blue1 /5))
color2_light = (int(red2 / 5), int(green2 / 5), int(blue2 /5))
color3_light = (int(red3 / 5), int(green3 / 5), int(blue3 /5))
color4_light = (int(red4 / 5), int(green4 / 5), int(blue4 /5))

colors_light = [color1_light, color2_light, color3_light, color4_light]

def genColors():
	global color1
	global color2
	global color3
	global color4
		
	global red1
	global green1
	global blue1
	
	global red2
	global green2
	global blue2
	
	global red3
	global green3
	global blue3
	
	global red4
	global green4
	global blue4

	red1 = int(random.betavariate(0.5, 0.5) * 255)
	green1 = int(random.betavariate(0.5, 0.5) * 255)
	blue1 = int(random.betavariate(0.5, 0.5) * 255)

	red2 = int(random.betavariate(0.5, 0.5) * 255)
	green2 = int(random.betavariate(0.5, 0.5) * 255)
	blue2 = int(random.betavariate(0.5, 0.5) * 255)

	red3 = int(random.betavariate(0.5, 0.5) * 255)
	green3 = int(random.betavariate(0.5, 0.5) * 255)
	blue3 = int(random.betavariate(0.5, 0.5) * 255)

	red4 = int(random.betavariate(0.5, 0.5) * 255)
	green4 = int(random.betavariate(0.5, 0.5) * 255)
	blue4 = int(random.betavariate(0.5, 0.5) * 255)
 
	color1 = (red1, green1, blue1) #white
	color2 = (red2, green2, blue2)  #blue
	color3 = (red3, green3, blue3) 
	color4 = (red4, green4, blue4) #pink



def fadeIn(redVal, greenVal, blueVal, pixels, stop_event):
	redInt = int(redVal / 5) 
	greenInt = int(greenVal / 5)
	blueInt = int(blueVal / 5)
	red = 0 
	green = 0 
	blue = 0
	for it in range(5):
		if(not stop_event.is_set()):
			with lock:
				pixels.fill((red, green, blue))
			red = red + redInt
			blue = blue + blueInt
			green = green + greenInt
			#print("r: " + str(red) + " g: " + str(green) + " b: " + str(blue))
			time.sleep(0.06)
		else: 
			it = range(5)	
	
def fadeOut(redVal, greenVal, blueVal, pixels, stop_event):
	redInt = int(redVal / 5) 
	greenInt = int(greenVal / 5)
	blueInt = int(blueVal / 5)
	red = redVal 
	green = greenVal 
	blue = blueVal
	for it in range(5):
		if(not stop_event.is_set()):
			with lock:
				pixels.fill((red, green, blue))
			red = red - redInt
			blue = blue - blueInt
			green = green - greenInt
			#print("r: " + str(red) + " g: " + str(green) + " b: " + str(blue))
			time.sleep(0.06)	
		else: 
			it = range(5)	
		
def edgesIn(color, pixels, stop_event):
	for i in range(int(lightCount /2)):
		if(not stop_event.is_set()):
			with lock:
				pixels[i] = color
				pixels[lightCount - i -1] = color
			time.sleep(0.1)
		else: 
			it = range(int(lightCount /2))	
		
def middleOut(color, pixels, stop_event):
	midPoint= int(lightCount / 2)
	i = midPoint
	j = midPoint - 1
	while j >= 0:
		if(not stop_event.is_set()):
			with lock:
				pixels[i] = color 
				pixels[j] =	color
			i = i + 1
			j = j - 1
			time.sleep(0.1)
		else:
			j = -1
		
def everyOther(colorA, colorB, pixels, stop_event):
	i = 0
	j = lightCount - 1
	while (i < lightCount):
		if(not stop_event.is_set()):
			with lock:
				pixels[i] = colorA
			# ~ pixels[i+2] = color3
			i = i + 2
			time.sleep(0.08)
		else:
			i = lightCount
	while (j > 0):
		if(not stop_event.is_set()):
			with lock:
				pixels[j] = colorB
			j = j -2
			time.sleep(0.08)
		else:
			j = 0
		

def leftToRightBlank(pixels, stop_event):
	i = 0
	while (i <lightCount):
		if(not stop_event.is_set()):
			with lock:
				pixels[i] = (0,0,0)
			i = i + 1
			time.sleep(0.02)
		else:
			i = lightCount
		
		
		
		
		

		

def pattern(strand, stop_event):
	pixelsA = pixels2
		
		
	for it in range(4):
		with lock: 
			pixelsA.fill(colors[it]) 
		time.sleep(0.3) 
		with lock:
			pixelsA.fill(colors_light[it])
		time.sleep(0.3)
	while (not stop_event.is_set()):
		# ~ client.SendDmx(UNIVERSE, dmx_data, dmx_sent)
		
		if(not stop_event.is_set()):
			# ~ pixels2.fill((20,255,20))
			edgesIn(color1, pixelsA, stop_event)
			time.sleep(0.75)
			fadeOut(red1, green1, blue1, pixelsA, stop_event)
			with lock:
				pixelsA.fill((0,0,0))
			time.sleep(0.75)
			
		if(not stop_event.is_set()):	
		# ~ client.SendDmx(UNIVERSE, dmx_data2, dmx_sent)
			# ~ pixels2.fill((255,20,20))
			middleOut(color2, pixelsA, stop_event)
			time.sleep(0.75)
			fadeOut(red2, green2, blue2, pixelsA, stop_event)
			with lock:
				pixelsA.fill((0,0,0))
			time.sleep(0.75)
			
		if(not stop_event.is_set()):
		# ~ client.SendDmx(UNIVERSE, dmx_data3, dmx_sent)
			# ~ pixels2.fill((20,20,255))
			everyOther(color3, color4, pixelsA, stop_event)
			time.sleep(1.2)
			leftToRightBlank(pixelsA, stop_event)
			genColors()



