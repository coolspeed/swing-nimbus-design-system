import { createRoot } from "react-dom/client";
import Page from "../app/page";
import "../app/globals.css";

const container = document.getElementById("root");
if (container) {
  createRoot(container).render(<Page />);
}
