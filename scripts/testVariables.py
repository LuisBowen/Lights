from scripts.lightFunctions import light_fades
from scripts.lightFunctions import light_strobes
from scripts.lightFunctions import light_snake
from scripts.lightFunctions import light_scatter
from scripts.lightFunctions import light_splash
#SCATTER
aSequence = [
				light_scatter.scatterIn, 
				light_scatter.scatterBetween, 
				light_scatter.scatterOut, 
				light_scatter.scatterIn_random,
				light_scatter.scatterBetween_random
				 ]
aSequenceParams = [
					((0,255,0), 80, 4), 
					((0, 255, 0), (120, 25, 240), 20, 1), 
					((120, 25, 240), 50, 6),
					((230, 25, 24), 75, 2), 
					((230, 25, 24), (30, 250, 124), 90, 3)
					]
aIndex = 0

#FADES
xSequence = [
				light_fades.fadeIn, 
				light_fades.fadeBetween, 
				light_fades.fadeOut
				]
xSequenceParams = [
					((120, 230, 10), 10, 8), 
					((120, 230, 10), (20, 25, 240), 10, 8), 
					((20, 25, 240), 10, 8)
					]
xIndex = 0

#STROBES
ySequence = [
				light_strobes.strobeIn, 
				light_strobes.strobeBetween, 
				light_strobes.strobeOut
				]
ySequenceParams = [
					((10, 120, 240), 0.4), 
					((10, 120, 240), (40, 225, 120), 0.4), 
					((40, 225, 120), 1.2)
					]
yIndex = 0

#SNAKES
bSequence = [
				light_snake.snakeIn, 
				light_snake.snakeBetween, 
				light_snake.snakeIn, 
				light_snake.snakeBetween
				]
bSequenceParams = [
					(2, 3, "L", (240, 30, 45), 1, 3), 
					(3, 5, "L", (240, 30, 45), (10, 200, 10), 20, 1),
					(2, 2, "R", (40, 80, 245), 90, 6),
					(1, 3, "L", (40, 80, 245), (110, 220, 10), 95, 10)
					]
bIndex = 0


splashLow = 1
splashHigh = 10
splashSequence = [
				light_splash.lightSplashOut,
				light_splash.lightSplashIn,
				light_splash.splashInSplashOut,
				light_splash.splashOutSplashIn
				]
splashSequenceParams = [
						(110, 210, 50),
						(220, 20, 50),
						(250, 10, 150),
						(220, 220, 10)
						]
splashIndex = 0

