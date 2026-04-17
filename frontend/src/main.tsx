import React from "react";
import ReactDOM from "react-dom/client";
import { Toaster } from "react-hot-toast";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
    <Toaster
      position="bottom-right"
      toastOptions={{
        style: {
          background: "#12121C",
          color: "#fff",
          border: "1px solid #2a2a3e",
          fontFamily: "DM Sans, system-ui, sans-serif",
        },
      }}
    />
  </React.StrictMode>
);
