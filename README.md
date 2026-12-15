# Intergalactic

Intergalactic is a browser-based 3D space explorer. Start in orbit around Earth and explore 219 charted destinations across 51 galaxies. Real galaxy names identify stylized models. Invented destinations are labeled fictional. Earth completes an orbit in 146 seconds. All known orbital periods use that same scale (365.256 days per Earth year), including moons and binary stars. Fictional systems use three times their original orbital speeds. Axial rotation retains its separate timing. Body sizes and distances are stylized for gameplay. Browse the [galaxy roster](./GALAXIES.md) for their shapes and physics profiles.

## Play

[Play Intergalactic](https://sarwar-shafee.github.io/Intergalactic/)

## Run locally

From the directory containing the HTML file, start a static server with Python 3:

```sh
python3 -m http.server 8000
```

Open [Intergalactic on localhost](http://localhost:8000/) in a WebGL-capable browser. The server opens `index.html` automatically. Serve the project over HTTP so the browser can load its JavaScript modules. There is no build step. The page fetches Three.js, Tailwind CSS, and Lucide icons from CDNs and the Inter font from Google Fonts, so use an internet connection for the first load. Press `Ctrl+C` in the terminal to stop the server.

## Settings

The cockpit gear opens Quick settings for flight speed, space audio, simulated objects, and the aiming ring. The destination bar and the Galaxy Map and Exploration Log icons are visible by default. Start Auto Tour from Quick settings.

## First flight

The flight guide opens when a page load starts in Earth orbit. It covers mouse and keyboard controls on desktop and touch gestures on phones. The guide closes when you leave Earth orbit or dismiss it. Returning to Earth during the same flight does not reopen it.

1. To visit Saturn, open **Quick settings**, turn on **Destination bar**, then scroll the destination list on the left and select **Saturn**. After the jump, drag across the sky to see how the rings change shape with your viewing angle. Scroll to move closer.
2. The **Cosmic Scanner** opens near Saturn and types a single stream of text. It shows the description, readings, and Rocket and Light travel times before **Object details**. At light speed the trip takes about 71 minutes. The on-screen jump has its own cinematic duration.
3. Select **Free Fly** in **Settings** to fly away from Saturn, or select the **Galaxy Map** icon to search by name, shape, or physics. Try Hoag’s Object to see a ring galaxy with steeply tilted orbits. Select the **Exploration Log** icon to review your discoveries.

The **Flight mode** switch changes your current mode and saves it for your next visit. **Reset settings** restores Orbit, 1× flight speed, and space audio on. The Universe Tour button, galaxy object counts, and simulation options are off by default. Settings saves your choices in this browser. Enable **Free Fly helm** for on-screen thrust controls, **Flight compass** for the separate Free Fly navigation panel, or **Scanner controls** for zoom buttons and camera reset. The **Status bar** checkbox controls the status display in orbit and on surfaces.

### Universe Tour

In **Settings**, check **Universe Tour button**, then open **Universe Tour** in the cockpit to browse 16 science stops. Choose **Travel there** to enter orbit or **View galaxy** for a wider view. At Kepler-16 b, choose **Descend to clouds** to see both stars in the same sky. The tour includes interactive science illustrations for Neptune’s proposed diamond rain, a magnetar burst, the Crab supernova, and the GW150914 black hole merger. At the final two stops, drag the schematic cosmic web to rotate it, change the map scale, and toggle the predicted lensing in the hypothetical cosmic string scene. Each stop links to its scientific reference.

### Auto Tour

Choose an **Auto Tour start mode** in Quick settings or on the Settings page, then select the **Auto Tour** button. **Start from beginning** hyper-boosts to Earth first. **Resume** uses your full-tour checkpoint or the nearest eligible stop from your Exploration Log. With no progress, Resume starts at Earth. The full tour visits the charted destinations in each galaxy before boosting to the next. It shows a 360° view after each available descent, returns to orbit, and circles destinations that have no descent. After the final object, the ship boosts to the outer flight boundary and turns to show the Cosmic Web.

**Short Tour** follows the 14-stop itinerary listed in Settings. It includes descents on Earth, the Moon, the Sun’s modeled photosphere, Neptune’s simulated diamond rain, Kepler-16 b’s cloud deck, and two fictional worlds in other galaxies. After M87*, hyper-boost carries you to a simulated pair of orbiting black holes, a distant galaxy cluster, and finally the Cosmic Web. Select **Short Tour** again to resume an interrupted short run. The full tour has a separate checkpoint.

The tour requests fullscreen and ignores flight controls. Select **Stop Auto Tour**, exit fullscreen, or press **,** to open Quick settings and stop the tour. The Exploration Log saves your checkpoint in this browser. Resuming revisits the interrupted stop. A **Landed** stamp marks a touchdown, and a check mark records exploration, including atmospheric or simulated stellar descents.

### Fly between galaxies

Use the **Galaxy Map** icon to jump to a galaxy or visit the **Cosmic Web** observation point at the end of the list. To fly between galaxies manually, enter Free Fly and press **G** to aim toward a galaxy ahead. Hold **W** and **Shift** to fly there. The distance indicator in the optional Free Fly helm counts down in scene units, and the destination’s local systems appear as you enter.

Between galaxies, hover over a galaxy's glow to read its Galaxy Map card beside the cursor. From inside a galaxy, distant galaxies remain visible as small colored points. Keep flying outward past the outermost galaxies. Your ship slows as their individual views fade into the larger cosmic web. **Flight Limit** marks the edge of the flight area. You can look around and fly back from there. Enable **Simulated objects** in Quick settings or **Settings → Simulation** to see fictional galaxy formations beyond the web from the boundary.

The Milky Way includes real nearby systems such as Proxima Centauri, TRAPPIST-1, and 51 Pegasi. Enable **Destination bar** in Quick settings for direct travel to every navigable object in the current galaxy. Moons and other companions appear beside their parent object. The scanner links to the observations, and the 3D views use artistic surfaces and scaled positions.

Generated survey systems have **Simulated Star** and **Simulated Planet** hover labels and are scenery for Free Fly. Use **Simulated objects** in Settings to control their visibility.

### Controls

| Action | Control |
| --- | --- |
| Orbit a destination | Drag the sky or use the arrow keys. Scroll or use the zoom buttons to change distance. |
| Explore a surface | Select the descent button in the bottom-left corner while in orbit. Move the mouse to look around and hold it near any edge to keep turning. You can look from straight down to straight up and turn all the way around horizontally. You can also use the arrows or drag on touchscreens. Use WASD to move, hold Shift to run, press Space to jump, use Z/X to turn left or right, and use Q/E to move the view slightly up or down. **Free Fly Helm** shows on-screen camera controls. Select **Takeoff** or press Escape to take off. |
| Look around in free flight | Move the mouse crosshair over the sky to aim. Click and drag for direct steering, or drag on a touchscreen. Enable **Aiming ring** in Quick settings to see the selected direction as the view turns toward it. |
| Face the last visited object | Press Space in space to turn gradually toward the last object you orbited or passed close enough to scan. This works across galaxies. From orbit or Galaxy View, it switches to Free Fly. |
| Identify and orbit an object | Select **Orbit** near an object or double-click or double-tap a visible destination to enter orbit. Your first click or tap locks onto the object, so a fast-moving moon can move before you finish the gesture. Distant targets get a short hyper-boost. In Free Fly, keeping a nearby object centered for two seconds also starts a gradual approach. |
| Fly forward, backward, or sideways | W/S thrust along or against the selected aim direction, and A/D strafe across it. In Free Fly the arrow keys work too. |
| Roll the view | Hold Z to roll left or X to roll right around the view axis. The roll builds speed as you hold the key and eases to a stop when you release it. |
| Ascend, descend, or boost | Use E to ascend, Q to descend, and hold Shift while moving to boost. On touchscreens, hold the on-screen thrust or boost controls. |
| Browse destinations | Use `[` and `]` for the previous and next stops. Keys 1–9 select the corresponding stop when available in the current galaxy. |
| View the whole galaxy | Enable **Galaxy View button** in Settings, then select **Galaxy View**. Drag to rotate or scroll to zoom. |
| Enter or exit Cinematic View | Select **Cinematic View** to enter and the exit icon to leave, or press H. The eye shows or hides cockpit controls while staying in Cinematic View. Fullscreen, eye, and scanner visibility can be changed in Settings. The landing button stays available in orbit. On the surface, Cinematic View hides the status card and follows the same scanner setting. |

On phones, **Mobile controller** in Settings shows Boost on the left, direction controls on the right, and a **Space** button that faces your last visited object. The controller is available from orbit. The fullscreen button requests landscape orientation on supported browsers. On a surface, the movement and jump buttons appear beside **Takeoff**. In Cinematic View, tap the eye to show or hide cockpit controls without leaving fullscreen. Drag to steer or orbit, and pinch to zoom in orbit or Galaxy View.

The **Surface Scanner** opens after descent with site observations and catalog readings. Jump gravity is scaled for gameplay. For cataloged moons, surface gravity is calculated from mean radius and GM. [JPL planetary satellite parameters](https://ssd.jpl.nasa.gov/sats/phys_par/)

The Sun’s descent shows modeled granulation and sunspots. [Inouye Solar Telescope reference images](https://nso.edu/press-release/new-images-released-by-nsfs-inouye-solar-telescope/)

### Soundtrack

Space audio starts after your first click, tap, or key press. In Settings, choose **Warm ambient** or **Cinematic ambient** for the Milky Way, or turn off **Space audio**. The tracks crossfade as you enter a galaxy or travel into intergalactic space. The Milky Way and intergalactic tracks are original compositions. M87 uses the intergalactic track. The other mixes combine original synth layers with excerpts from licensed recordings. [Soundtrack credits](./assets/audio/credits.html)

Landings and simulated descents crossfade to a distinct ambient score for each destination. Earth has synthesized birdsong and wind, icy worlds have soft bells, and stars and volcanic worlds have low, warm pulses. Ocean worlds, cloud decks, rocky bodies, and pulsars have their own musical palettes. Returning to orbit crossfades back to the galaxy soundtrack. The **Space audio** setting controls both.

Rebuild the two Milky Way loops with `python3 scripts/build_soundtracks.py --milky-way-only` using NumPy and FFmpeg. To rebuild the full set, run `python3 scripts/build_soundtracks.py /path/to/recordings` with Node.js and MP3 copies of the six source titles named in the credits.

## How it works

| Location | Responsibility |
| --- | --- |
| `components/` | Contains the galaxy catalogs. Each galaxy folder has an `index.js` that lists its destinations in navigation order. Individual files hold each object's appearance, position, or scanner facts. |
| `src/scene.js`, `src/destination-meshes.js`, and `src/space-assets.js` | Build galaxy backgrounds and destination models and generate their textures and geometry. Scene distances and sizes are compressed for navigation. |
| `src/app.js`, `src/flight.js`, and `src/input.js` | Start the app, animate movement and travel, and bind the controls. |
| `src/interface.js` and `src/state.js` | Render the scanner and exploration log and store the current session and saved visits. The scanner computes travel time from the catalog's Earth-to-destination distance in kilometers. |
| HTML entry point and `styles.css` | Define the page layout and shared styles. |

To change the Sun, edit [its component](./components/milky-way/sun.js). Earth's [Moon component](./components/milky-way/moon.js) defines its size and orbit and is imported by [Earth](./components/milky-way/earth.js). To add a stop, give it a unique ID and add its file to the appropriate galaxy's `destinations` array. To add a moon to an existing stop, add its file and import it in that stop's `satellites` array.

The 51 charted galaxies occupy a shared, bounded 3D space with compressed separation. Near planets, the view emphasizes the local starfield. Other galaxies fade into view as you leave, and Galaxy View shows them at full exposure. The same spiral, ring, or other structure becomes visible when you fly far enough from the active galaxy. The ship keeps its position and motion as the next galaxy becomes active. Local profiles adjust orbital motion, thrust, coasting, and gravity in simulation units.

## Ideas for future development

- **Give the Solar System a clock.** Compute planet positions from approximate orbital elements and let visitors pause or advance the date. Use the same positions to calculate Earth-to-target distances in physical units before scaling the scene for display. A visitor could then find a close approach to Mars and watch its light-travel time shrink.
- **Turn the first Saturn visit into an observation.** Ask visitors to find a view where the rings appear edge-on. Compare the camera direction with the ring plane and record the observation in the exploration log. This is a small first addition that gives visitors a reason to experiment with the existing orbit controls.

## Checking the simulation

Run `node scripts/check-orbits.mjs` with Node 24 to check the configured scale, catalog and orbital periods. The starting phases and orientations are for gameplay. The planets use approximate eccentricities and inclinations, and moons use simplified circular tracks. The scanner retains fixed travel examples independent of the animation.

Reference tables include [planetary parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html), [orbital elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html), [moon orbits](https://ssd.jpl.nasa.gov/sats/elem/) and [JPL satellite counts](https://ssd.jpl.nasa.gov/sats/discovery.html). Moon totals are a snapshot and can change as discoveries are confirmed.
