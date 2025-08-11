# chatgpt_DE-FR-Translator

Simple web app that performs live voice translation between German and French. It uses the browser's SpeechSynthesis API for spoken output and OpenAI's API for transcription and translation.

## Usage

1. Serve the folder with any static file server or open `index.html` in a modern browser.
2. Store your OpenAI API key in `localStorage` under the key `OPENAI_API_KEY`.
3. Unmute the app to start listening.

The screen is split for two speakers standing opposite each other. Conversation history is stored and can be revisited via the drop-down. Scrolling is synchronized on both sides. Voice playback speed and microphone mute/unmute can be adjusted.
