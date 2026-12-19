# install
The install prompt, the commands and the pinned firmware image, once per language.
- `install.mjs` — English and German agent prompt plus the terminal commands. The build fills `{{installPrompt}}` and `{{installCommands}}` in the documentation install section and the home install box, so both always show the same text. The prompt asks the agent to confirm before installing system software and never to flash, erase or update the firmware.
[Local navigation](website-documentation.md)

`FIRMWARE` pins the factory image for a first install (version, file, release URL, SHA-256). Update it with each firmware install release; the firmware repository's docs/firmware-install-documentation.md describes the release.
