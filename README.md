# ASTRALIS

ASTRALIS is a browser-based 3D space explorer. Start in orbit around Earth and explore 212 charted destinations across 50 galaxies. The Milky Way, Andromeda, Whirlpool, and Sombrero are joined by 46 fictional galaxies. Browse the [galaxy roster](./GALAXIES.md) for their shapes and physics profiles.

## Run locally

From the directory containing the HTML file, start a static server with Python 3:

```sh
python3 -m http.server 8000
```

Open [ASTRALIS on localhost](http://localhost:8000/) in a WebGL-capable browser. The server opens `index.html` automatically. Serve the project over HTTP so the browser can load its JavaScript modules. There is no build step. The page fetches Three.js, Tailwind CSS, and Lucide icons from CDNs and the Inter font from Google Fonts, so use an internet connection for the first load. Press `Ctrl+C` in the terminal to stop the server.

## First flight

1. Select **Saturn** in the destination strip at the bottom of the screen. After the jump, drag across the sky to see how the rings change shape with your viewing angle. Scroll to move closer.
2. Find **Travel Time From Earth** in the **Cosmic Scanner**. If the panel is closed, open it with the scanner button in the top bar. Switch between **Rocket**, **Light (1c)**, and **Warp 1000c**. Each divides Saturn’s catalog distance from Earth by the selected speed. With the light preset, the result is about 71 minutes. The on-screen jump has its own cinematic duration.
3. Switch to free flight and fly away from Saturn, or open the galaxy map and search by name, shape, or physics. Try Winter Crown to see a ring galaxy with steeply tilted orbits. The autopilot tour cycles through the current galaxy. The exploration log stores discoveries in this browser’s local storage.

### Fly between galaxies

Open **Galaxies**, check **Set a Free Fly course**, and select a galaxy. The ship points toward it. Hold **W** and **Shift** to fly there. The distance indicator counts down in scene units, and the destination's local systems appear as you enter. Press **G** in Free Fly to aim at your selected course or, with no course set, a galaxy ahead. With the course box cleared, selecting a galaxy jumps there directly.

### Controls

| Action | Control |
| --- | --- |
| Orbit a destination | Drag the sky or use the arrow keys. Scroll or use the zoom buttons to change distance. |
| Look around in free flight | Move the mouse over the sky to aim. The view eases toward the reticle, more slowly between galaxies. Click and drag for direct steering anywhere, or drag on a touchscreen. |
| Fly forward, backward, or sideways | Aim with the mouse reticle. W/S thrust along or against its direction, and A/D strafe across it. In free flight the arrow keys work too. |
| Tilt around the horizontal axis | Hold Z to pitch up or X to pitch down. In Orbit and Galaxy View, the camera circles the selected body or galaxy while keeping it centered. |
| Ascend, descend, or boost | Use E to ascend, Q to descend, and hold Shift while moving to boost. On touchscreens, hold the on-screen thrust or boost controls. |
| Browse destinations | Use `[` and `]` for the previous and next stops. Keys 1–9 select the corresponding stop when available in the current galaxy. |
| View the whole galaxy | Select the galaxy overview, then drag to rotate or scroll to zoom. |
| Hide or restore the interface | Press H for cinematic view. |

### Soundtrack

Use **Toggle Space Audio** to start the current galaxy's ambient loop. The tracks crossfade when the active galaxy changes. Each of the 50 mixes combines original synthesized pads with excerpts from six licensed recordings. [Soundtrack credits](./assets/audio/credits.html)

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
