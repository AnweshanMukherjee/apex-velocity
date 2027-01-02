# Apex Velocity 1.0.0
Static web game: upload this whole folder to any web server. Local test: `python3 -m http.server`.

Everything is self-contained: Three.js r128 is in `js/vendor/`, fonts are the system's,
textures and sounds are generated in code, and the models are our own .glb files.

## Files
- js/config.js: riders, bikes, engines, unlock points
- js/materials.js: canvas-generated textures and shared materials
- js/world.js: renderer, road, terrain, buildings, trees
- models/*.glb: bikes, rider, car, auto, lorry, helicopter
- models/source/: Blender (bpy) scripts that build them; `python3 build.py` rebuilds all
- js/models.js (generated from the .glb files), js/glb.js: model data and loader
- js/bikes.js, js/graphics.js: bikes and riders; vehicles, rocks, barriers
- js/realism.js: sky, reflections, lighting, bloom and lens effects
- js/fx.js: particles (sparks, debris, smoke, dust, rain)
- js/strike.js: punch, kick and flinch animation
- js/net.js: online races for up to four friends (direct links through the free PeerJS service, with free public MQTT servers as backup)
- js/mqtt.js: the small client for that backup route
- js/hazards.js: police helicopter
- js/people.js: lifelike riders, police, presenter and crowd
- js/scenes.js: podium, arrest and time-up story scenes
- js/cinema.js: rails, lamps, signs, finish and arrest scenes
- js/game.js: race logic and input
- js/dashboard.js, js/hud.js, css/hud.css: dashboard
- js/menu.js: menus, garage, music
- js/engine.js: race sounds (music plays only on the menus)
- js/quality.js: graphics levels (Auto, Low, Medium, High) and the loading screen
