import time
import datetime
import board
import neopixel
from rpi_ws281x import Adafruit_NeoPixel, Color
import random 

# LED strip configuration:
lightCount = 74  # Number of LED pixels.
LED_DMA = 10          # DMA channel to use for generating signal (try 10)
LED_BRIGHTNESS = 255  # Set to 0 for darkest and 255 for brightest
# True to invert the signal (when using NPN transistor level shift)
LED_INVERT = False


pixels = neopixel.NeoPixel(board.D18, lightCount, brightness = 0.5, auto_write = True, pixel_order = neopixel.RGB)


color1 = (120, 120, 120) #white
color2 = (15, 15, 90)  #blue
color3 = (150, 5, 80) 
color4 = (15, 160, 10) #pink
colors = [color1, color2, color3, color4]
color1_light = (24, 24, 24)
color2_light = (3, 3, 18)
color3_light = (30, 1, 16)
color4_light = (3, 32, 2)

colors_light = [color1_light, color2_light, color3_light, color4_light]

def fadeIn(redVal, greenVal, blueVal):
	redInt = int(redVal / 5) 
	greenInt = int(greenVal / 5)
	blueInt = int(blueVal / 5)
	red = 0 
	green = 0 
	blue = 0
	for it in range(5):
		pixels.fill((red, green, blue))
		red = red + redInt
		blue = blue + blueInt
		green = green + greenInt
		#print("r: " + str(red) + " g: " + str(green) + " b: " + str(blue))
		time.sleep(0.06)	
	
def fadeOut(redVal, greenVal, blueVal):
	redInt = int(redVal / 5) 
	greenInt = int(greenVal / 5)
	blueInt = int(blueVal / 5)
	red = redVal 
	green = greenVal 
	blue = blueVal
	for it in range(5):
		pixels.fill((red, green, blue))
		red = red - redInt
		blue = blue - blueInt
		green = green - greenInt
		#print("r: " + str(red) + " g: " + str(green) + " b: " + str(blue))
		time.sleep(0.06)	
		

count = 0

for it in range(4): 
	pixels.fill(colors[it]) 
	pixels.show()
	time.sleep(0.3) 
	pixels.fill(colors_light[it])
	time.sleep(0.3)

while True:
	nextColor = (count + 1) % 4
	fadeIn(colors[count][0], colors[count][1], colors[count][2]) 
	for i in range(lightCount + 3):
		if (i == 0):
			pixels[i] = colors_light[nextColor]
			#pixels[1] = colors_light[nextColor]
			#pixels[2] = colors_light[nextColor]
		elif (i == 1):
			pixels[0] = colors_light[nextColor]
			pixels[i] = colors_light[nextColor]
			#pixels[2] = colors_light[nextColor]
			#pixels[3] = colors_light[nextColor] 
		elif (i == 72):
			pixels[i - 3] = colors[count]
			pixels[70] = colors_light[nextColor]
			pixels[71] = colors_light[nextColor]
			pixels[i] = colors[nextColor]
			pixels[73] = colors_light[nextColor]
		elif (i == 73):
			pixels[i - 3] = colors[count]
			pixels[71] = colors_light[nextColor]
			pixels[72] = colors_light[nextColor]
			pixels[i] = colors[nextColor]
		elif (i == 74):
			pixels[i - 3] = colors[count]
			pixels[73] = colors_light[nextColor]
			pixels[72] = colors_light[nextColor]
		elif (i == 75):
			pixels[i - 3] = colors[count]
			pixels[73] = colors_light[nextColor]
		elif (i == 76):
			pixels[i - 3] = colors[count]
		else:
			pixels[i - 3] = colors[count]
			pixels[i - 2] = colors_light[nextColor]
			pixels[i - 1] = colors_light[nextColor]
			pixels[i] = colors[nextColor]
			pixels[i + 1] = colors_light[nextColor]
			pixels[i + 2] = colors_light[nextColor]
		time.sleep(0.03)
	time.sleep(0.7)
	fadeOut(colors[count][0], colors[count][1], colors[count][2]) 
	count = nextColor


# Main program logic follows:
#if __name__ == '__main__':
	
	
	#print(str(redStart) + ", " + str(greenStart) + ", " + str(blueStart))
	#print(str(redEnd) + ", " + str(greenEnd) + ", " + str(blueEnd))
	#print("random: " + str(startPixel))
	#print("time: " + str(timeChunk))

	#print("hi")
		


