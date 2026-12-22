# GameDev Tools
Browser tools for game developers. Files are processed locally and never uploaded.

- **Spritesheet maker**: images to a PNG sheet
- **Color picker**: read pixel colors and export solid color images
- **Animation to sheet**: GIF, MP4 and WebM to a PNG sheet

## Run locally (Node 20+)
    npm install
    npm run dev

## Deploy to GitHub Pages
1. Create a repository and push this folder to the `main` branch (include the hidden `.github` folder).
2. In the repository, open Settings > Pages and set Source to **GitHub Actions**.
3. Push again, or run the workflow from the Actions tab.

## Add a tool
Create a component in `src/tools/` and add it to the `TOOLS` list in `src/App.jsx`.
