# QuizQuest (Expo Go)
QuizQuest is an offline Android app for students who practice with quiz reviewers saved as PDFs. Import a PDF quiz (multiple choice, true/false, or identification), and the app automatically detects the questions and answers. You can then play it like a game with scores, streaks, and a timer, replay it with the questions shuffled, practice only the questions you got wrong, and track your progress on a profile. Everything works without internet and stays on your device.

## Setup (VS Code terminal)
```bash
npx create-expo-app@latest QuizQuest --template blank
cd QuizQuest
npx expo install expo-document-picker expo-image-picker expo-sqlite expo-asset react-native-webview react-native-safe-area-context
npm install pdfjs-dist@3.11.174
```
Then copy this project's files over the new project (replace App.js, add `src/`, `scripts/`, `metro.config.js`) and run:
```bash
node scripts/copy-pdfjs.js     # copies pdf.js into assets/pdfjs (offline PDF reading)
npx expo start -c
```
Scan the QR code with Expo Go (phone and PC on the same Wi-Fi).

## Test PDF format
1. Question text
A. option
B. option
C. option
D. option
Answer: B

2. Identification question text
Answer: Mitochondria
