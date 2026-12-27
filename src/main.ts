import { createApp } from "vue"
import "./style.css"
import App from "./App.vue"

createApp(App).mount("#app")

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .register(new URL("sw.js", document.baseURI))
    .then((registration) => {
      const notifyUpdate = () => {
        window.dispatchEvent(new CustomEvent("aeris:sw-update", { detail: registration }))
      }

      if (registration.waiting) {
        notifyUpdate()
      }

      registration.addEventListener("updatefound", () => {
        const installing = registration.installing
        if (!installing) return
        installing.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            notifyUpdate()
          }
        })
      })
    })
    .catch(() => {})
}
