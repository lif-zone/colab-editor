# Colab Editor
<div align="center">
  <img src="./demo.png" />
</div>
This is demo for colaborative editor using Quill Editor and React

Demo: https://colab-editor.jamesisme.com

Demo on LIF (no server): https://colab-editor.pub.site

# Setup
Install dependencies:
```
yarn install
```

Then start project
```
yarn dev
```
# Build
## Native build
To build the project, run:
```
yarn build
```
Then start project with:
```
yarn start
```
## Docker build

The project can also be built with Docker
```
docker build -t colab-editor .
```
Then start with Docker compose
```
docker compose up -d
```
Then you should be able to access the app at `http://localhost:3030`

# Run on LIF
The project also runs on [LIF](https://github.com/lif-zone/lif-kernel), as
it is, with no build and no server: https://colab-editor.pub.site

- **No build**: the domain runs directly off this GitHub repository. What
  `vite` and `yarn build` do (TypeScript, JSX, the npm packages) is done
  inside the browser, by the LIF service worker. The `lif` section of
  `package.json` tells it how.
- **No server**: `server.js` is not used. Its work is done by the pages
  themselves, in `src/colab_lif.js`: every page holds the whole document
  ([Yjs](https://github.com/yjs/yjs) merges the edits) and is connected
  to the other pages of the same document, browser to browser.
- **A forever domain**: `colab-editor` is registered in the LIF blockchain
  (see [WHOIS](https://whois.pub.site/?q=colab-editor.pub.site)) and
  points to this repository, so there is no hosting that can go down.

Each document has its own url: `https://colab-editor.pub.site/?doc=NAME`

## How the pages talk to each other
LIF lets a browser talk to any other browser or server, by *topics*:

- `lifnet.listen(topic, ...)` - serve a topic, as `listen()` of a server
- `lifnet.connect(topic, ...)` - connect to one that serves the topic, as
  `connect()` of a client

Every page of a document serves the topic `colab-editor/NAME` and connects
to the other pages that serve it. `App.tsx` is not aware of it: it opens
its WebSocket to `/api/editor` as before, and `src/colab_lif.js` answers
the same messages as `server.js` does.

## Run on LIF locally
```
npm run serve
```
Then open http://localhost:3000
