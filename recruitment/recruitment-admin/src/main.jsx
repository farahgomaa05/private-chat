import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import OnboardingPortal from "./OnboardingPortal";
import "./index.css";

const onboardingMatch = window.location.pathname.match(
  /^\/onboarding\/([^/]+)\/?$/
);

const rootElement = onboardingMatch ? (
  <OnboardingPortal token={decodeURIComponent(onboardingMatch[1])} />
) : (
  <App />
);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>{rootElement}</React.StrictMode>
);