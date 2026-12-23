# Colab Editor [Live Demo](https://colab-editor.pub.site)
<div align="center">
  <a href="https://colab-editor.pub.site"><img src="./demo.png" /></a>
</div>
This is demo for colaborative editor using Quill Editor and React

# LIF serverless: No code - no server - public blockchain hosting

## 1. Try it live
https://colab-editor.pub.site

It runs on all the LIF sites, such as https://colab-editor.bright.life and
https://colab-editor.lif.net

Each document has its own url: `https://colab-editor.pub.site/?doc=NAME`

## 2. Run it locally
```
npx lif-serve
```
Then open http://localhost:3000

No build! No `npm install`! No need for the websocket sharing server
(`node ./server.js`)!

## 3. How it works
The project runs on [LIF](https://github.com/lif-zone/lif-kernel) as it is:

- **No build**: the domain runs directly off this GitHub repository. What
  `vite` and `yarn build` do (TypeScript, JSX, the npm packages) is done
  inside the browser, by the LIF service worker. The `lif` section of
  `package.json` tells it how.
- **No server**: `server.js` is not used. It was ported from running on
  the server to running on the clients, in `src/colab_lif.js`: every page
  holds the whole document ([Yjs](https://github.com/yjs/yjs) merges the
  edits) and is connected to the other pages of the same document.
- **Public blockchain hosting**: `colab-editor` is registered in the LIF
  blockchain (see [WHOIS](https://whois.pub.site/?q=colab-editor.pub.site))
  and points to this repository, so there is no hosting that can go down.

### Browser to browser (b2b)
LIF lets a browser open a communication channel directly to any other
browser or server, by *topics*:

- `lifnet.listen(TOPIC, ...)` - listen for connections on `TOPIC`,
  such as `"colab-editor/my-document"`.
  Similar to`tcp.listen()`, `http.listen()` and `websocket.listen()`
- `lifnet.connect(TOPIC, ...)` - connect to a `TOPIC`,
  such as `"colab-editor/my-document"`.
  Similar to `tcp.connect`, `http.fetch()` and `websocket.connect()`

Every page of a document serves the topic `colab-editor/NAME` and connects
to the other pages that serve it, even if they are on different domains
and servers (pub.site, lif.net...). `App.tsx` is not aware of it: it opens
its WebSocket to `/api/editor` as before, and `src/colab_lif.js` answers
the same messages as `server.js` does.

# Build and host with Vite
The host server of the demo is no longer available:

Demo: https://colab-editor.jamesisme.com

## Setup
Install dependencies:
```
yarn install
```

Then start project
```
yarn dev
```
## Build
### Native build
To build the project, run:
```
yarn build
```
Then start project with:
```
yarn start
```
### Docker build

The project can also be built with Docker
```
docker build -t colab-editor .
```
Then start with Docker compose
```
docker compose up -d
```
Then you should be able to access the app at `http://localhost:3030`
