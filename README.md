# Personal Portfolio Website

Interactive single-page portfolio website featuring a terminal-inspired interface, mathematical ASCII rendering, and modular content configuration.

## Live Demo
- URL: https://yogiriskypratama.vercel.app

## Features & Navigation
- Fixed-viewport layout (`100vw` x `100vh`) with smooth Scroll-to-Morph transitions and top-right navigation (`HOME`, `ABOUT`,`CREDENTIALS`, `WORKS`, `CONTACT`).
- Real-time image-to-ASCII portrait sampling with scanline glitch effects and cursor wave interactions.
- 3D rotating ASCII emblem and interactive project cards with direct repository links.

## Project Structure
- `assets/` : Portrait image, brand logos, and project previews
- `css/` : Theme variables, typography, and viewport styling
- `js/` : Configuration data, ASCII rendering engine, 3D projection, and UI interactions
- `index.html` : Main semantic layout and navigation structure
- `README.md` : Project documentation

## Run Locally
1. Open a terminal in the root project directory.
2. Start a local static server:
   ```bash
   python -m http.server 8000
