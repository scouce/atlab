import "./style.css";

const app = document.querySelector<HTMLElement>("#app");

if (!app) {
  throw new Error("No se encontró el contenedor principal");
}

app.innerHTML = "<h1>MAI ATMO</h1><p>Preparando el road trip.</p>";
