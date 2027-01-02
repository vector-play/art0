<p align="center">
  <a href="https://vector-play.github.io/art0/"><img src="docs/images/title.jpg" alt="The name ART0 built from balanced boulders in front of a banded giant planet, with four dark stone creatures hiding among the letters and a small gun carriage in the distance" width="100%"></a>
</p>

# ART-0

Version 0.5.36. The number goes up by 0.0.1 with every release and is set at the top of `game.js`.

You are set down on a moon called Tor in a small white gun carriage. The Cairns, who live there and are made of stone, see you, panic, and bury you under boulders. ART-0 is a browser artillery game by David M. Berry about digging yourself out of that misunderstanding. You have plenty of ways to break rock and no reason to hurt anyone. The aim is first contact.

**[Play it now](https://vector-play.github.io/art0/)** in any recent browser, on a computer or on a phone held sideways. There is nothing to install, and the game keeps your place in the browser until you choose New game. The people of the moon have a past of their own, which is told in [A History of Tor](https://vector-play.github.io/art0/history/).

## The rock comes down

<img src="docs/images/rockfall.webp" alt="A moving picture from the game. The gun carriage fires several shells into a pile of boulders, the rock hangs for a moment, and then a huge boulder drops into the gap" width="100%">

The rock holds still while you aim. Once you fire it hangs for a moment, long enough for a few more shots, and then it falls. Every stone you remove was probably holding up another, and the largest of them are far bigger than you are.

![The gun carriage buried in a pile of boulders, with a note on one stone naming it as sandstone with a crystal inside, and a dock of tools along the bottom](docs/images/dig.jpg)

The first dig hands over the tools one at a time. Beyond it lies a plain with pools to fill, a wall of mixed rock and a ledge to climb or smash, and the Cairns are watching from the far side.

## ART-0

<img src="docs/images/art0.jpg" alt="Close up of ART-0, a small off-white gun carriage with riveted plates, steel tracks and a long barrel, inside a thin curved force field" width="100%">

A small carriage, a long barrel and a force field that buckles under the weight of stone. Like everything human in the game it is bolted together, stencilled, rusting at the rivets and a long way from a workshop. The look has a name, Dilapidated Future.

![Close up of the landing ship, dark riveted plates with worn red stripes and the name NEEDLE in squared lettering, lowering ART-0 on two cables](docs/images/landing-close.jpg)

Each tool does something different to the pile.

| Tool | What it does |
| --- | --- |
| Borer | Drills a narrow channel until it is spent, and barely shakes the pile. It glances off ironstone and basalt. Drive over one on the ground to take it back |
| Melter | A sweeping laser that melts small stones. Large boulders stop it |
| Breaker | Shatters rock where it lands and shakes everything |
| Mine | Burrows into a boulder, then bursts it from inside. Stand well back, or behind rock |
| Glue | Seals a ceiling so that you can tunnel beneath it. Blasts crack the seal |
| Pulse | Shoves loose stone away without breaking it |
| Jets | Hold for a leap on cold gas. They fold away behind plates when they aren't in use, and a full tank is good for one long jump |

Hyperspace is there for emergencies. Each jump is likelier to fail than the last.

## The Cairns

![Close up of five Cairns standing in a row on a ridge, grey faceted bodies with carved lines, large dark eyes and a small stone balanced on each head](docs/images/cairns.jpg)

They throw rocks because they are frightened. To begin with they are little more than shapes and eyes in the dark, and you see them more clearly as they come to trust you. Their design is by Hedda the Amazing.

<img src="docs/images/cairn-hiding.jpg" alt="Two dark Cairns peering out from behind the boulders of the title page" width="100%">

They also sing. Each song is a few notes at different heights, and you answer by bursting a Chime shell at the same heights in the same order. Nothing you carry among the Cairns can harm them.

![The singing. Four coloured bands cross the sky, marked Low, Middle, High and Top, and a Chime shell bursts in the Middle band as the Cairns look on from a stepped ledge](docs/images/songs.jpg)

## Five kinds of rock

![A wall of mixed rock in front of the giant planet, blue, violet, red and white, sandy, and black with glowing orange cracks](docs/images/wall.jpg)

| Sandstone | Frostrock | Glassrock | Ironstone | Firestone |
| :---: | :---: | :---: | :---: | :---: |
| <img src="docs/images/rock-sand.jpg" alt="Sandstone" width="160"> | <img src="docs/images/rock-ice.jpg" alt="Frostrock" width="160"> | <img src="docs/images/rock-glass.jpg" alt="Glassrock" width="160"> | <img src="docs/images/rock-iron.jpg" alt="Ironstone" width="160"> | <img src="docs/images/rock-fire.jpg" alt="Firestone" width="160"> |
| The common rock of Tor. The right tool depends on its size | Melts at any size, and floats | Light passes through it, but one shock wave shatters it | Shells skid off, so burst it from inside | Full of gas. Drill it before anything hot comes near |

A pale sixth kind, Breathstone, is full of cold gas. Drill it close by and the gas goes into ART-0's tank for the jets.

Point at a rock to see what it is and which tool suits it. The probe goes further, and shows what a rock is made of, what it weighs and what it is holding up. Some rocks have dull gold seams. They hold crystals that recharge you, which careful tools set free and blasts shatter.

<img src="docs/images/probe.jpg" alt="The probe reading a sandstone boulder, with its minerals, hardness and weight, and a warning that it is holding up two others" width="70%">

First contact teaches you to see the fault in a rock. Point the Borer at the line until it locks on, and the rock opens along it. What you have learnt is kept in the browser and can be reread from the title screen and from Help.

## ELIZA

<img src="docs/images/eliza.jpg" alt="ELIZA's green screen. Asked whether the roof is safe, she answers that there are nine rocks above you and the heaviest is 7.1 tonnes. Told I am afraid, she answers, so is everyone on this moon tonight, which part of it is loudest" width="80%">

Call ELIZA with <kbd>E</kbd>, or from the dock, and ask about the rock you are pointing at, the roof, the crystals or the way out. Questions the instruments can answer go to a script called PROBE. Everything else goes to CARRIAGE, which finds a keyword and turns your own words back to you.

She is inspired by the ELIZA that Joseph Weizenbaum described in 1966, and everything she says was written for this game. The JavaScript is adapted from [Anthony Hay's recreation](https://github.com/anthay/ELIZA), which he placed in the public domain under CC0. Everything runs in the page and nothing you type leaves it.

## The sky, and Spacewar!

![The landing ship standing on its legs in front of the banded giant Gabbro, with ART-0 hanging beneath it](docs/images/landing.jpg)

Tor is a moon of the banded giant Gabbro, which rises and sets with the sun and its sister moons. About eight minutes in, the sun slips behind it.

<img src="docs/images/planetarium.jpg" alt="A round display showing the Needle and the Wedge circling a star in front of Orion, Taurus and Eridanus" width="45%" align="right">

The game borrows from [Spacewar!](https://spacewar1962.github.io/spacewar/), written for the PDP-1 at MIT in 1961 and 1962 by Steve Russell with Martin Graetz, Wayne Wiitanen, Dan Edwards, Peter Samson, Alan Kotok and Robert A. Saunders.

- Peter Samson wrote the Expensive Planetarium in March 1962 to put a real night sky behind Spacewar! Its 469 stars are the bright stars over this game, in their true places. The fainter stars around them are invented.
- Cairns' Song is Johann Sebastian Bach's Prelude in C, BWV 846. The music is inspired by the version by Peter Samson for the PDP-1, and is made fresh in the game.
- Hyperspace keeps the original's eight jumps, and each jump adds an eighth to the odds of failure.
- The About box shows the original at play on a round display. The Needle and the Wedge, drawn from the original outline tables, circle the star in front of the Expensive Planetarium.
- The probe's round tube follows the PDP-1's display.

<br clear="right">

## Controls

| | Computer | Phone |
| --- | --- | --- |
| Aim and fire | Point and click, or <kbd>Space</kbd> | Right pad to aim, then tap it or press Fire |
| Drive | <kbd>A</kbd> <kbd>D</kbd> or the arrow keys | Left pad |
| Choose a tool | The number keys, or the dock | The dock |
| Look inside a rock | <kbd>Q</kbd> | Probe |
| Name the stars | <kbd>C</kbd> | Probe, then Sky |
| Talk to ELIZA | <kbd>E</kbd> | ELIZA |
| Hyperspace | <kbd>H</kbd> | Jump |

## Run it yourself

It is a static site with no build step. Download the repository and serve the folder, for example with `python3 -m http.server`, or simply open `index.html` in a browser.

<details>
<summary>What each file does</summary>

- `index.html` holds the page, the styles and the controls
- `game.js` holds the game
- `eliza.js` holds ELIZA, with her two scripts, PROBE and CARRIAGE, both written for the game
- `stars.js` holds the 469 stars of Peter Samson's Expensive Planetarium
- `planetarium.js` draws the picture in the About box, Spacewar! in front of the Expensive Planetarium, and holds the credits
- `cairns.js` draws the Cairns. Their design is by Hedda the Amazing
- `volcano.js` draws the two volcanoes and keeps the time of their eruptions
- `song.js` holds Cairns' Song, Johann Sebastian Bach's Prelude in C, BWV 846, as notes, and the sounds that play it
- `song.mp3` is the ending, laid down ahead of time from those notes, and `hall.mp3` holds two echoes that the singing in the game is played through. `rocks.mp3` holds the sounds of stones landing, breaking and falling into water, `cairns.mp3` the voice of the Cairns, `landing.mp3` the ship coming down, the winch that lowers ART-0, the thud as it lands and the ship leaving, `belt.mp3` the wind round a thrown stone and the thump when it comes down, and `machines.mp3` what ART-0 and its tools sound like
- `crystals.js` draws the crystals as real minerals
- `levels.js` holds the music and sound levels, and the Sound panel in the About box
- `theme.js` plays `requiem.mp3`, the music under the title page
- `names.js` holds the names of the stone people and their worlds, in one place
- `constellations.js` holds the names and figures of the constellations, which are easy to change
- `ship.js` draws the ship that sets you down
- `wreck.js` draws the scenery of the last level, and lends `ship.js` its plating and lettering
- `carriage.js` draws ART-0 and its kit, the drone, flags, stakes, mines, shells and satellites
- `hard.js` draws the gun carriage, its field and the ground shadows
- `paint.js` generates and lights the stone, sand and slate, with no image files
- `matter.min.js` is Matter.js 0.20.0, the physics library by Liam Brummitt, under the MIT licence
- `history/` holds A History of Tor
- `docs/images/` holds the pictures on this page, all taken from the game

</details>

## Credits

Designed by David M. Berry. The Cairns' design is by Hedda the Amazing. The stars are from the Expensive Planetarium, which Peter Samson wrote for Spacewar!, and the music is inspired by the version by Peter Samson for the PDP-1. The title page music is *Requiem for Joe Plant* by meme (2026), made with [Abliterator](https://vector-lab-tools.github.io/abliterator/). Spacewar! is by Steve Russell with Martin Graetz, Wayne Wiitanen, Dan Edwards, Peter Samson, Alan Kotok and Robert A. Saunders. ELIZA is inspired by Joseph Weizenbaum's program of 1966, with JavaScript adapted from Anthony Hay's recreation. The physics is Matter.js by Liam Brummitt.

## Copyright

Copyright © 2027 David M. Berry. All rights reserved. Matter.js and the code adapted from Anthony Hay's ELIZA keep their own terms, which are the MIT licence and CC0.
