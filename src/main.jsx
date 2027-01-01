import { connectSeo } from "./seo/client.js";
import { observeBrowser, reportSignal } from "./shared/api/signals.js";
import { API_BASE_URL } from "./shared/api/reliable.js";
import { installEasternDigits } from "./shared/i18n/easternDigits.js";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "./index.css";
import App from "./App.jsx";
import { createBrowserRouter } from "react-router-dom";
import { routes } from "./app/routing/routes.jsx";
import "./styles/palette.css";
import "./styles/experience.css";
if (import.meta.env.PROD) observeBrowser(API_BASE_URL);
installEasternDigits();
const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });

const unsubscribeSeo = connectSeo(router);
if (import.meta.hot) import.meta.hot.dispose(unsubscribeSeo);

createRoot(document.getElementById("root"), {onCaughtError:()=>reportSignal("render")}).render(
  <StrictMode>
    <App router={router} />
  </StrictMode>,
);
