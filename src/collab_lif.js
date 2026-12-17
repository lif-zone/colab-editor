// Collaboration over LIF, in place of server.js: there is no server, every
// page holds the whole document (Yjs merges the edits of all the pages), and
// is connected to every other page of the same document.
// App.tsx is not aware of it: it opens a WebSocket to /api/editor, and gets a
// LifSocket, which answers the same messages as server.js does.
// The document is chosen by the url: ?doc=NAME
import * as Y from "yjs";
import { fromBase64, toBase64 } from "lib0/buffer";
import { lifnet, rg_id_get } from "lif-kernel/lifnet";

const SCAN_MS = 3000;
const doc = new URLSearchParams(location.search).get("doc") || "default";
const topic = "colab-editor/" + doc;

// The first text must be the very same Yjs edit in all the pages (same client
// id), or else each page that joins adds its own copy of it.
// The text ends with a newline, as the text of Quill always does
function firstText() {
  const ydoc = new Y.Doc();
  ydoc.clientID = 1;
  ydoc.getText("text").insert(0, "Hello world\n");
  return Y.encodeStateAsUpdate(ydoc);
}

function newUser() {
  const n = Math.floor(Math.random() * 1000);
  return {
    id: crypto.randomUUID(),
    name: `User ${n}`,
    color: `hsl(${Math.floor(Math.random() * 360)}, 70%, 45%)`,
  };
}

class LifSocket {
  user = newUser();
  selection = null;
  links = new Set(); // connections to other pages: {sock, rgId, user}
  closed = false;

  constructor() {
    this.ydoc = new Y.Doc();
    Y.applyUpdate(this.ydoc, firstText());
    this.ytext = this.ydoc.getText("text");
    this.ytext.observe((event) => {
      if (event.transaction.origin !== this) {
        this.toApp("CHANGE", { ops: event.delta });
      }
    });
    this.ydoc.on("update", (update, origin) => {
      if (origin === this) {
        this.toPages("update", { update: toBase64(update) });
      }
    });
    // the caller sets its onopen and onmessage after the constructor
    setTimeout(() => !this.closed && this.onopen?.(), 0);
  }

  // WebSocket functions that App.tsx uses

  send(msg) {
    const { type, data } = JSON.parse(msg);
    switch (type) {
      case "LOGIN":
        this.toApp("AUTHENTICATED", this.user);
        this.toApp("USER_LIST", []);
        this.toApp("INIT", { ops: this.ytext.toDelta() });
        this.join();
        break;
      case "CHANGE":
        this.ydoc.transact(() => {
          this.ytext.applyDelta(data.ops, { sanitize: false });
        }, this);
        break;
      case "USER_CURSOR_CHANGED":
        this.selection = data.selection;
        this.toPages("cursor", { selection: data.selection });
        break;
    }
  }

  close() {
    this.closed = true;
    clearTimeout(this.timer);
    this.listener?.close();
    this.links.forEach((link) => link.sock.close());
  }

  toApp(type, data) {
    if (!this.closed) {
      this.onmessage?.({ data: JSON.stringify({ type, data }) });
    }
  }

  // The other pages

  toPages(method, params) {
    this.links.forEach((link) => link.sock.notify(method, params));
  }

  join() {
    this.listener = lifnet.listen(topic, ({ sock }) => {
      this.sockInit(sock);
      return {};
    });
    this.scan();
  }

  // connect to the pages we are not connected to yet. Runs all the time: for
  // pages that could not be reached, and after being offline
  async scan() {
    try {
      while (!this.closed && (await this.connectNext()));
    } catch (err) {
      console.error("collab: scan failed", err);
    }
    if (!this.closed) {
      this.timer = setTimeout(() => this.scan(), SCAN_MS);
    }
  }

  async connectNext() {
    const known = new Set([rg_id_get()]);
    this.links.forEach((link) => known.add(link.rgId));
    const { sock, rg, error } = await lifnet.connect(
      topic,
      {},
      {
        rg_block: (rg) => known.has(rg.id),
        sock_init: (sock) => this.sockInit(sock),
      }
    );
    if (error) {
      return false;
    }
    const link = this.linkAdd(sock, rg.id);
    const hello = await sock.call("hello", this.hello());
    if (!hello || hello.error) {
      sock.close();
      return false;
    }
    this.onHello(link, hello);
    return true;
  }

  sockInit(sock) {
    let link;
    sock.method("hello", (hello) => {
      link = this.linkAdd(sock, hello.rgId);
      const answer = this.hello();
      this.onHello(link, hello);
      return answer;
    });
    sock.method("update", ({ update }) => this.onUpdate(update));
    sock.method("cursor", ({ selection }) => {
      link ||= [...this.links].find((l) => l.sock === sock);
      if (link?.user) {
        this.toApp("USER_CURSOR_CHANGED", { userId: link.user.id, selection });
      }
    });
  }

  linkAdd(sock, rgId) {
    const link = { sock, rgId, user: null };
    this.links.add(link);
    sock.on("close", () => {
      this.links.delete(link);
      if (link.user && !this.hasUser(link.user.id)) {
        this.toApp("USER_LEAVED", { id: link.user.id });
      }
    });
    return link;
  }

  // two pages that connect to each other at the same moment have two links
  hasUser(id) {
    return [...this.links].some((link) => link.user?.id === id);
  }

  // what a page tells another one when they connect
  hello() {
    return {
      rgId: rg_id_get(),
      user: this.user,
      selection: this.selection,
      update: toBase64(Y.encodeStateAsUpdate(this.ydoc)),
    };
  }

  onHello(link, { user, selection, update }) {
    const isNew = !this.hasUser(user.id);
    link.user = user;
    if (isNew) {
      this.toApp("USER_JOINED", user);
    }
    this.onUpdate(update);
    if (selection) {
      this.toApp("USER_CURSOR_CHANGED", { userId: user.id, selection });
    }
  }

  onUpdate(update) {
    Y.applyUpdate(this.ydoc, fromBase64(update));
  }
}

const NativeWebSocket = globalThis.WebSocket;
globalThis.WebSocket = class WebSocket extends NativeWebSocket {
  constructor(url, protocols) {
    if (new URL(url, location.href).pathname === "/api/editor") {
      return new LifSocket();
    }
    super(url, protocols);
  }
};
