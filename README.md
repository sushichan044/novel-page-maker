# novel-page-maker

Write and preview Japanese manuscripts, then export typeset pages as a PDF, or as images with alt text. Drafts and manuscript settings are saved in the browser.

## Development

Install [mise](https://mise.jdx.dev/) to set up Vite+.

```bash
mise install
vp install
vp dev
```

## Build

Run `vp run build` to compile the React Router server and client assets for Cloudflare Workers. The Worker renders the workspace shell, and the browser restores the local draft after hydration.
