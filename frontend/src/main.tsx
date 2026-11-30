import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

/* Offline bundled open-licensed fonts (zero runtime CDN requests) */
import "@fontsource-variable/plus-jakarta-sans/wght.css";
import "@fontsource/noto-sans/400.css";
import "@fontsource/noto-sans/500.css";
import "@fontsource/noto-sans/600.css";
import "@fontsource/noto-sans/700.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/500.css";
import "@fontsource/noto-sans-devanagari/600.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "@fontsource/noto-sans-tamil/400.css";
import "@fontsource/noto-sans-tamil/500.css";
import "@fontsource/noto-sans-tamil/600.css";
import "@fontsource/noto-sans-tamil/700.css";
import "@fontsource/noto-sans-telugu/400.css";
import "@fontsource/noto-sans-telugu/500.css";
import "@fontsource/noto-sans-telugu/600.css";
import "@fontsource/noto-sans-telugu/700.css";
import "@fontsource/noto-sans-kannada/400.css";
import "@fontsource/noto-sans-kannada/500.css";
import "@fontsource/noto-sans-kannada/600.css";
import "@fontsource/noto-sans-kannada/700.css";
import "@fontsource/noto-sans-malayalam/400.css";
import "@fontsource/noto-sans-malayalam/500.css";
import "@fontsource/noto-sans-malayalam/600.css";
import "@fontsource/noto-sans-malayalam/700.css";

import "./styles/tokens.css";
import "./styles/app.css";
import { App } from "./app/App";
import { registerAppShellWorker } from "./voice/swRegistration";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root mount element (#root) was not found in index.html.");
}

void registerAppShellWorker();

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
