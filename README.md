# ASTRALIS

ASTRALIS is a browser-based 3D space explorer. Start in orbit around Earth and explore 212 charted destinations across 50 galaxies. The Milky Way, Andromeda, Whirlpool, and Sombrero are joined by 46 fictional galaxies. Browse the [galaxy roster](./GALAXIES.md) for their shapes and physics profiles.

## Run locally

From the directory containing the HTML file, start a static server with Python 3:

```sh
python3 -m http.server 8000
```

Open [ASTRALIS on localhost](http://localhost:8000/) in a WebGL-capable browser. The server opens `index.html` automatically. Serve the project over HTTP so the browser can load its JavaScript modules. There is no build step. The page fetches Three.js, Tailwind CSS, and Lucide icons from CDNs and the Inter font from Google Fonts, so use an internet connection for the first load. Press `Ctrl+C` in the terminal to stop the server.

## First flight

1. To visit Saturn, open **Settings**, turn on **Destination bar**, then select **Saturn** at the bottom of the screen. After the jump, drag across the sky to see how the rings change shape with your viewing angle. Scroll to move closer.
2. The **Cosmic Scanner** opens near Saturn and types a single stream of text. It shows the description, readings, and Rocket and Light travel times before **Object details**. At light speed the trip takes about 71 minutes. The on-screen jump has its own cinematic duration.
3. Select **Free Fly** in **Settings** to fly away from Saturn, or open **Galaxy Map** in Settings to search by name, shape, or physics. Try Winter Crown to see a ring galaxy with steeply tilted orbits. Open the **Exploration Log** from Settings to review your discoveries.

The **Flight mode** switch changes your current mode and saves it for your next visit. **Reset settings** restores Orbit, 0.5× flight speed, space audio on, and simulated objects hidden. Settings saves your choices in this browser. Enable **Free Fly helm** for on-screen thrust controls, or **Scanner controls** for Auto Tour, zoom buttons, and camera reset.

### Fly between galaxies

Open **Galaxy Map** in Settings, check **Set a Free Fly course**, and select a galaxy. The ship points toward it. Hold **W** and **Shift** to fly there. The distance indicator in the optional Free Fly helm counts down in scene units, and the destination's local systems appear as you enter. Press **G** in Free Fly to aim at your selected course or, with no course set, a galaxy ahead. With the course box cleared, selecting a galaxy jumps there directly.

Between galaxies, hover over a galaxy's glow to read its Galaxy Map card beside the cursor.

The Milky Way includes real nearby systems such as Proxima Centauri, TRAPPIST-1, and 51 Pegasi. Enable **Destination bar** in Settings for direct travel to their stars and selected planets. The scanner links to the observations, and the 3D views use artistic surfaces and scaled positions.

Generated survey systems have **Simulated Star** and **Simulated Planet** hover labels and are scenery for Free Fly. Use **Show simulated objects** in Settings to control their visibility.

### Controls

| Action | Control |
| --- | --- |
| Orbit a destination | Drag the sky or use the arrow keys. Scroll or use the zoom buttons to change distance. |
| Explore a surface | Select the descent button in the bottom-left corner while in orbit. Move the mouse to look around and hold it near either side of the scene to keep turning. You can also use the arrows or drag on touchscreens. Use WASD to move, hold Shift to run, press Space to jump, use Z/X to turn left or right, and use Q/E to move the view slightly up or down. **Free Fly Helm** shows on-screen camera controls. Select **Return to orbit** or press Escape to take off. |
| Look around in free flight | Move the mouse crosshair over the sky to aim. Click and drag for direct steering, or drag on a touchscreen. Enable **Aiming ring** in Settings to see the selected direction as the view turns toward it. |
| Face a galactic center | Press Space in space to face the center of the current galaxy, or the Milky Way while between galaxies. From orbit, this switches to Free Fly. |
| Identify and orbit an object | Hover over a charted object to see its name and type beside the cursor. In Free Fly, double-click the object shown in the Cosmic Scanner to enter Orbit immediately, or stay close and keep its center on-screen for two seconds to begin a gradual approach. After leaving orbit, fly out of range before it can engage automatically again. |
| Fly forward, backward, or sideways | W/S thrust along or against the selected aim direction, and A/D strafe across it. In Free Fly the arrow keys work too. |
| Roll the view | Hold Z to roll left or X to roll right around the view axis. The roll builds speed as you hold the key and eases to a stop when you release it. |
| Ascend, descend, or boost | Use E to ascend, Q to descend, and hold Shift while moving to boost. On touchscreens, hold the on-screen thrust or boost controls. |
| Browse destinations | Use `[` and `]` for the previous and next stops. Keys 1–9 select the corresponding stop when available in the current galaxy. |
| View the whole galaxy | Enable **Galaxy View button** in Settings, then select **Galaxy View**. Drag to rotate or scroll to zoom. |
| Enter or exit Cinematic View | Select **Cinematic View** or press H. Fullscreen and scanner visibility can be changed in Settings. The landing button stays available in orbit. On the surface, Cinematic View hides the status card and follows the same scanner setting. |

The **Surface Scanner** opens after descent with site observations and catalog readings. Jump gravity is scaled for gameplay. For cataloged moons, surface gravity is calculated from mean radius and GM. [JPL planetary satellite parameters](https://ssd.jpl.nasa.gov/sats/phys_par/)

The Sun’s descent shows modeled granulation and sunspots. [Inouye Solar Telescope reference images](https://nso.edu/press-release/new-images-released-by-nsfs-inouye-solar-telescope/)

### Soundtrack

Space audio starts after your first click, tap, or key press. To mute it, turn off **Space audio** in Settings. The tracks crossfade as you enter a galaxy or travel into intergalactic space. Each of the 50 galaxy mixes combines original synthesized pads with excerpts from six licensed recordings. Intergalactic Space has its own original synth track. [Soundtrack credits](./assets/audio/credits.html)

To rebuild the loops, run `python3 scripts/build_soundtracks.py /path/to/recordings` with NumPy, Node.js, FFmpeg, and MP3 copies of the six source titles named in the credits.

## How it works

| Location | Responsibility |
| --- | --- |
| `components/` | Contains 50 galaxy folders. Each galaxy folder has an `index.js` that lists its destinations in navigation order. Individual files hold each object's appearance, position, or scanner facts. |
| `src/scene.js`, `src/destination-meshes.js`, and `src/space-assets.js` | Build galaxy backgrounds and destination models and generate their textures and geometry. Scene distances and sizes are compressed for navigation. |
| `src/app.js`, `src/flight.js`, and `src/input.js` | Start the app, animate movement and travel, and bind the controls. |
| `src/interface.js` and `src/state.js` | Render the scanner and exploration log and store the current session and saved visits. The scanner computes travel time from the catalog's Earth-to-destination distance in kilometers. |
| HTML entry point and `styles.css` | Define the page layout and shared styles. |

To change the Sun, edit [its component](./components/milky-way/sun.js). Earth's [Moon component](./components/milky-way/moon.js) defines its size and orbit and is imported by [Earth](./components/milky-way/earth.js). To add a stop, give it a unique ID and add its file to the appropriate galaxy's `destinations` array. To add a moon to an existing stop, add its file and import it in that stop's `satellites` array.

The 50 charted galaxies occupy a shared, bounded 3D space with compressed separation. Near planets, the view emphasizes the local starfield. Other galaxies fade into view as you leave, and Galaxy View shows them at full exposure. The same spiral, ring, or other structure becomes visible when you fly far enough from the active galaxy. The ship keeps its position and motion as the next galaxy becomes active. Local profiles adjust orbital motion, thrust, coasting, and gravity in simulation units.

## Ideas for future development

- **Give the Solar System a clock.** Compute planet positions from approximate orbital elements and let visitors pause or advance the date. Use the same positions to calculate Earth-to-target distances in physical units before scaling the scene for display. A visitor could then find a close approach to Mars and watch its light-travel time shrink.
- **Turn the first Saturn visit into an observation.** Ask visitors to find a view where the rings appear edge-on. Compare the camera direction with the ring plane and record the observation in the exploration log. This is a small first addition that gives visitors a reason to experiment with the existing orbit controls.
- **Show where the science ends and the fiction begins.** Give each scanner entry an observed or fictional designation. For observed bodies, cite the source of measured properties and identify artistic choices such as exaggerated sizes. That lets a visitor distinguish what is known about Saturn from what was imagined for Mirach-IV.
