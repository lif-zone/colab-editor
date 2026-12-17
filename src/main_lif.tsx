// lif-kernel starts here instead of main.tsx (web_exports in package.json)
import React from "react";
globalThis.React ||= React; // for JSX files
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
await import("./collab_lif.js"); // replaces NodeJS server.js
await import("./main.tsx");
