# Aman Sagar's portfolio

Source for [amansagar.vercel.app](https://amansagar.vercel.app). React, Vite and three.js.

The whole page is one 3D scene: about 16,000 cubes that start as my portrait and rebuild themselves as each part of my work while you scroll. Without WebGL, the page falls back to a photo and text.

## Run it

```sh
npm install
npm run dev
```

`npm run build` writes the site to `build/`, then fills in the page's HTML so it can be read before JavaScript runs.

## Change it

- `src/content.js`: all jobs, projects, papers, skills and links
- `src/styles.css`: colours and layout, with the palette at the top
- `src/scene.js`: the cubes. Each shape is one function in the vertex shader, and a section picks its shape with `data-shape`
- `src/portrait.webp`: the cut-out photo, 1024 × 1024 (`portrait-still.webp` is the version shown without 3D)
- `public/Aman-Sagar-Resume.pdf`: replace this file to update the résumé
