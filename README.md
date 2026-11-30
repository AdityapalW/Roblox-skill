# Roblox Shorts Studio

A local browser studio for building animated shorts with reusable characters, props and sets. The editor runs locally using Node.js and a browser.

## Run Studio

```sh
cd studio
npm ci
npm run dev
```

Open http://127.0.0.1:5210/. The Studio includes cast, wardrobe, sets, props, camera and animation tracks, captions, and local video export. See [Studio documentation](studio/README.md) and the [film language guide](docs/film-language.md).

## Scenery exports

Five reusable 3D environments: Itlay, School, Suburban, Beach, and Mountain.

Each folder contains a Studio project with preset cameras, a standalone glTF model, and a manifest. School includes separate door props. Suburban includes a separate lamplight layer and streetlight model.

- **For the browser Studio:** Open the map’s `.blockfilm` file as a project.
- **For Blender:** Choose File → Import → glTF 2.0, then select the map’s main `.gltf` file. Import separate props as needed.

The maps use procedural geometry and textures, with selected CC0 photo textures from [Poly Haven](https://polyhaven.com/).
