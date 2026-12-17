// lif-kernel starts here instead of main.tsx (web_exports in package.json)
import React from "react";
globalThis.React ||= React; // for JSX files
await import("./main.tsx");
