// main.js — boot: read the URL, start the game in #app.
import { createGame } from "./game.js";

createGame(document.querySelector("#app"), new URLSearchParams(location.search));
