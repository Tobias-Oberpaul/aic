// The install prompt and commands, once per language. The build puts them into the
// documentation's install section and the home page's install box ({{installPrompt}},
// {{installCommands}}), so what visitors copy on the home page is exactly what the
// documentation shows.
const COMMANDS = `git clone https://github.com/Tobias-Oberpaul/aic-app.git
cd aic-app
npm run app:setup
npm run app:launch`;

export const INSTALL = {
  en: {
    commands: COMMANDS,
    prompt: `Set up the AI Companion desktop app on this computer.

1. Ask me which folder the project should go in.
2. Check whether Git and Node.js 24 LTS are installed. On macOS, also check for CMake and the Xcode Command Line Tools (needed to build Whisper for voice prompts). Tell me what is missing and ask before you install anything.
3. Clone https://github.com/Tobias-Oberpaul/aic-app.git into that folder and read its README.md and AGENTS.md.
4. In the aic-app folder, run "npm run app:setup", then "npm run app:launch".
5. Do not flash, erase or update the Companion's firmware, and do not change settings outside the project folder without asking me.
6. When the app window is open, tell me to connect the Companion with a USB data cable and to wait until the app shows "Connected".`,
  },
  de: {
    commands: COMMANDS,
    prompt: `Richte die AI Companion Desktop-App auf diesem Computer ein.

1. Frag mich, in welchen Ordner das Projekt soll.
2. Prüfe, ob Git und Node.js 24 LTS installiert sind. Prüfe unter macOS außerdem CMake und die Xcode Command Line Tools (nötig für den Build von Whisper für Sprachbefehle). Sag mir, was fehlt, und frag, bevor du etwas installierst.
3. Klone https://github.com/Tobias-Oberpaul/aic-app.git in diesen Ordner und lies dort README.md und AGENTS.md.
4. Führe im Ordner aic-app "npm run app:setup" und danach "npm run app:launch" aus.
5. Flashe, lösche oder aktualisiere die Firmware des Companion nicht, und ändere ohne Rückfrage nichts außerhalb des Projektordners.
6. Wenn das App-Fenster offen ist, sag mir, dass ich den Companion per USB-Datenkabel anschließen und warten soll, bis die App "Connected" zeigt.`,
  },
};
