# Syed Anas Quadri: Portfolio

My personal site: the products I've built, and the marketing work that finds their users.

**[See it live](https://syedanasquadri.github.io/Portfolio/)**

[![The portfolio's opening screen, with a silver flower pattern](assets/img/share.jpg)](https://syedanasquadri.github.io/Portfolio/)

## What's inside

- **An opening screen you can play with.** The 3D pattern runs the same rule as [DUA](https://github.com/syedanasquadri/BloodDonationAppFrontend), my blood donor app: alert the 10 nearest donors, then 10 more, farther out each time. Its look comes from Bidriware, the silver-inlay craft of my home town, Bidar.
- **A walk through DUA.** Scroll on a computer, or swipe on a phone, to step through the real app screens.
- **Animated project cards.** Each one tells a short story in four steps, and you can click any step to jump to it.
- **Real footage of newer projects.** A recorded tour from Explain My App, plus screens from the BMSIT&M campus game and Speckly.
- **Reels that play on the page.**
- **Made for every screen.** It adapts to phones, works with a keyboard, reduces animation for people who ask their device for less motion, and shows a flat pattern where 3D isn't available.

## Built with

| Tool | Used for |
|---|---|
| HTML, CSS, JavaScript | The whole site, with no framework |
| [three.js](https://threejs.org) | The 3D opening pattern |
| [GSAP](https://gsap.com) and ScrollTrigger | Scrolling and card animations |
| [ThreeUI](https://github.com/MengTo/threeui) | The liquid metal "Email me" button |
| [esbuild](https://esbuild.github.io) | Bundling the scripts |
| [Anek Latin](https://github.com/EkType/Anek) | The typeface |

## Run it on your computer

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
git clone https://github.com/syedanasquadri/Portfolio.git
cd Portfolio
npm install
npm run dev
```

Then open the address shown in the terminal.

## Make changes

| To change | Edit |
|---|---|
| Text and links | `index.html` |
| Colours and layout | `styles.css` |
| The 3D pattern | `src/hero.js` |
| The menu, scrolling and DUA section | `src/main.js` |
| The project cards | `src/volunteer.js`, `src/darpan.js`, `src/handbook.js` |
| How all the cards play | `src/stepper.js` |

After editing anything in `styles.css` or `src/`, run this before you commit:

```bash
npm run build
```

It bundles the scripts into `assets/js` and updates the version tags in `index.html`, so visitors never see a new page with old styling. Commit those files too.

## Deployment

Pushing to `main` updates the site on GitHub Pages. The repo is also set up for Cloudflare Workers through `wrangler.jsonc`.

## Credits

Third-party work and licences are listed in [THIRD-PARTY.md](THIRD-PARTY.md).

## Contact

[Email](mailto:syedanasquadri123@gmail.com) | [LinkedIn](https://www.linkedin.com/in/syed-anas-quadri-6025382ab/) | [GitHub](https://github.com/syedanasquadri) | [X](https://x.com/syed_anas_07)
