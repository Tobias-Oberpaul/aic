// The install prompt and commands, once per language. The build puts them into the
// documentation's install section and the home page's install box ({{installPrompt}},
// {{installCommands}}, {{firmwareCommands}}, {{firmware…}}), so what visitors copy on the
// home page is exactly what the documentation shows.
//
// FIRMWARE pins the factory image for a first install: the release asset and its SHA-256.
// Update all three fields with each firmware release (docs/firmware-install-documentation.md
// in the firmware repository).
export const FIRMWARE = {
  version: '0.1.4',
  board: 'Waveshare ESP32-S3-Touch-AMOLED-2.16',
  file: 'AI-Companion-Firmware-0.1.4-2.16-factory.bin',
  url: 'https://github.com/Tobias-Oberpaul/aic/releases/download/install-0.1.4/AI-Companion-Firmware-0.1.4-2.16-factory.bin',
  sha256: '3b742156f23f3c8a11f5a130b983612cf31b48d2a8d6aa680541a41e4716c8aa',
};

const COMMANDS = `git clone https://github.com/Tobias-Oberpaul/aic-app.git
cd aic-app
npm run app:setup
npm run app:launch`;

const FIRMWARE_COMMANDS = `python3 -m pip install --user esptool
curl -LO ${FIRMWARE.url}
shasum -a 256 ${FIRMWARE.file}
python3 -m esptool --chip esp32s3 write_flash 0x0 ${FIRMWARE.file}`;

export const INSTALL = {
  en: {
    commands: COMMANDS,
    firmwareCommands: FIRMWARE_COMMANDS,
    prompt: `Set up the AI Companion on this computer.

1. Ask me which folder the project should go in.
2. Check whether Git, Node.js 24 LTS and Python 3 are installed. On macOS, also check for CMake and the Xcode Command Line Tools (needed to build Whisper for voice prompts). Tell me what is missing and ask before you install anything.
3. Clone https://github.com/Tobias-Oberpaul/aic-app.git into that folder and read its README.md and AGENTS.md.
4. In the aic-app folder, run "npm run app:setup", then "npm run app:launch".
5. Ask me whether my board already runs the AI Companion firmware (it shows the Companion's face). If it does, skip this step. If not, and only after I confirm that the board is a ${FIRMWARE.board}:
   a. Install esptool with "python3 -m pip install --user esptool" (on Windows "py -m pip install --user esptool").
   b. Download ${FIRMWARE.url}
   c. Check that its SHA-256 is exactly ${FIRMWARE.sha256}. Stop if it differs.
   d. Ask me to connect the board with a USB data cable, find its serial port, and show me the port and the command before you run it.
   e. After I confirm, run "python3 -m esptool --chip esp32s3 -p <port> write_flash 0x0 ${FIRMWARE.file}". This replaces everything on the board.
6. Never erase, write or update the firmware without my confirmation in step 5, and do not change settings outside the project folder without asking me.
7. When the app window is open, tell me to connect the Companion with a USB data cable and to wait until the app shows "Connected".`,
  },
  de: {
    commands: COMMANDS,
    firmwareCommands: FIRMWARE_COMMANDS,
    prompt: `Richte den AI Companion auf diesem Computer ein.

1. Frag mich, in welchen Ordner das Projekt soll.
2. Prüfe, ob Git, Node.js 24 LTS und Python 3 installiert sind. Prüfe unter macOS außerdem CMake und die Xcode Command Line Tools (nötig für den Build von Whisper für Sprachbefehle). Sag mir, was fehlt, und frag, bevor du etwas installierst.
3. Klone https://github.com/Tobias-Oberpaul/aic-app.git in diesen Ordner und lies dort README.md und AGENTS.md.
4. Führe im Ordner aic-app "npm run app:setup" und danach "npm run app:launch" aus.
5. Frag mich, ob auf meinem Board schon die AI-Companion-Firmware läuft (es zeigt das Gesicht des Companion). Wenn ja, überspring diesen Schritt. Wenn nein, und erst nachdem ich bestätigt habe, dass das Board ein ${FIRMWARE.board} ist:
   a. Installiere esptool mit "python3 -m pip install --user esptool" (unter Windows "py -m pip install --user esptool").
   b. Lade ${FIRMWARE.url} herunter.
   c. Prüfe, dass die SHA-256 genau ${FIRMWARE.sha256} ist. Brich ab, wenn sie abweicht.
   d. Bitte mich, das Board per USB-Datenkabel anzuschließen, finde seinen seriellen Port und zeig mir Port und Befehl, bevor du ihn ausführst.
   e. Nach meiner Bestätigung führe "python3 -m esptool --chip esp32s3 -p <Port> write_flash 0x0 ${FIRMWARE.file}" aus. Das ersetzt alles auf dem Board.
6. Lösche, schreibe oder aktualisiere die Firmware nie ohne meine Bestätigung aus Schritt 5, und ändere ohne Rückfrage nichts außerhalb des Projektordners.
7. Wenn das App-Fenster offen ist, sag mir, dass ich den Companion per USB-Datenkabel anschließen und warten soll, bis die App "Connected" zeigt.`,
  },
};
