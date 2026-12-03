import "./page.css";
import { registerUu5 } from "./prepare-loader.js";
import Uu5 from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import { createRoot } from "react-dom/client";
import { App } from "./app.jsx";

registerUu5(Uu5, Uu5Elements);
if (!window.uu5Environment) window.uu5Environment = {};

createRoot(document.getElementById("root")).render(<App />);
