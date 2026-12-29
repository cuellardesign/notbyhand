<h1 align="center">NotByHand</h1>
<p align="center"><b>Does your website look made with AI? See what gives it away, circled on the page, and how to fix it.</b></p>
<p align="center">English · <a href="README.es.md">Español</a></p>

![The result: looks made with AI, 96%, circled in red pencil, on a scale from by hand to with AI](docs/cifra.webp)

NotByHand opens any website in a real browser, goes through the whole page and looks for the habits AI repeats: purple gradients,
identical cards, stock phrases, made-up customers. It also looks for direct traces left by generators like Lovable, v0 or Bolt.

Every sign comes with where it is, why it gives the page away and what to do about it, in plain words.

![A sign circled on the page, with a card that explains it and how to fix it](docs/fallo.webp)

## Try it

You need [Node.js](https://nodejs.org) 22 or newer, and Chrome or Edge.

1. **[Download the ZIP](../../archive/refs/heads/main.zip)** and extract it.
2. On Windows, double-click **`notbyhand.bat`**. The first run installs what's missing and builds **`NotByHand.exe`**, which is what you open from then on.
3. Type an address, or try one of the two sample sites.

On other systems, `npm ci` and `npm start` should do it, but I've only tested it on Windows. It's made for a desktop screen.

Everything runs on your computer. No account, no API key, nothing uploaded.

## What the percentage means

It says **how much the site looks like an AI-made one**. It is not proof of who made it.

- **It never says 100%.** Nobody can be sure from the outside.
- **"Proof" is kept for direct traces** of a generator in the code. Everything else is a clue.
- **People use these things too.** A real designer can like purple. If a sign doesn't apply, press *Don't count* and the figure is worked out again.
- **A low figure isn't proof either.** A well-edited AI site can pass.
- **If it can't see the page, it says so** and gives no figure.

## The report

![The first page of the report](docs/informe.webp)

One click opens a report with the most important fixes first and a crop of each sign. You can save it as a PDF.

## From the terminal

```bash
node cli.mjs https://example.com --en --html report.html
```

Add `--json` for the raw data. Run the tests with `npm test`.

## License

[MIT](LICENSE). The fonts, [Bricolage Grotesque](app/fuentes/Bricolage-OFL.txt) and [Jost](app/fuentes/Jost-OFL.txt), keep their SIL OFL 1.1 license.

Made by [Cuéllar Design](https://cuellardesign.es), with AI. Yes, we ran it on our own site.
