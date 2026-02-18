# 1

Create Ajastin website here, make it have mobile first look, and i need some cards, that open full screen dialogs, that have back button on low right and i need one card, called Ääniajastin, when this is clicked it opens the dialog that has javascript code at tts-timer.js

the page has HH:mm:ss  time in the center
Tts clock has play/pause/stop icon buttons below that to control the time

and some buttons above it , that can be controlled what time it reads aloud using tts. Min  button for reading minuutti,  10 Sek button for reading the sekunti, the tts is always reading stuff like "1 min" or "40 sek"   

next i will tell you how to do tts-clock "Äänikello" Now implement the home screen and "Ääniajastin"

you may do web search and use some ready component library for basic css, if you do so, please download the css library, it should be basic minimal, and popular, not bootstrap, much more modern, tailwind is overkill




# 2 

Great now implement äänikello into tts-clock.js and refactor the tts logic into tts-service.js

The äänikello should have buttons to control what time it reads, 1 min 10 min, 30 min

In 1 min it should read the current minutes of hour like this for example
11 minuuttia
1 minuutti
in 10 min it should read the whole clock like this
Kello on 10:29   i hope tts reads that "kymmenen kaksikymmentäyhdeksän"

Then on medium like 10:30 it should read
Kello on puoli 11

in full hour, it should read 
Kello on tasan 10
Kello on tasan 1
Kello on tasan 15
Kello on tasan 24  (dont use 0 for midnight)


Implement full feature with similar ux like Ääniajastin has

# 3

Update Äänikello.
In the start read the full current time in hours and minutes like this.
Kello on 10:29   i hope tts reads that "kymmenen kaksikymmentäyhdeksän"

Then if minute timer is on read every minute.
If minute button is clicked also activate 10 min and 1 hour buttons
So top priority is to read the full hour, then 2nd priority 10 min tts text, then the minute tts text.

Instead of play/pause/stop there should be only one button that toggles the tts on and off, when tts is on.

Ääni päällä/Ääni pois päältä should be the button text