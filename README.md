# Cube Engine Mirror

An unofficial archive of Cube Engine Games, Classic Cube, and Cube 2: Sauerbraten. Original project material remains credited to its authors. The mirror is for historical reference.

The repository contains the site source. GitHub Pages serves the static export in `docs/`, and the game packages are stored as GitHub Release assets. The deployed site is [Cube Engine Mirror](https://caffeinatedandroid.github.io/cube-engine-mirror/).

## Build

Use Node.js 22 or newer. Run `npm run build` and `npm run check` to build and verify the local mirror. Run `npm run build:pages` to regenerate the GitHub Pages site. There are no npm dependencies to install.

The local preview can be started with `./scripts/preview.sh`. It binds to loopback and uses a local self-signed certificate. Place any local game packages in the `downloads/` directory for the preview's download endpoints.
