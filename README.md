## QuizQuest (Expo Go)
QuizQuest is an offline Android app for students who practice with quiz reviewers saved as PDFs. Import a PDF quiz (multiple choice, true/false, or identification), and the app automatically detects the questions and answers. You can then play it like a game with scores, streaks, and a timer, replay it with the questions shuffled, practice only the questions you got wrong, and track your progress on a profile. Everything works without internet and stays on your device.

## The Problem

Students often prepare for quizzes by re-reading notes or answering PDF reviewers. This has a few problems:

- It is passive and gets boring fast, so motivation drops.
- Checking answers means flipping to an answer key or asking someone.
- There is no record of progress or weak areas.
- You cannot replay a quiz in a different order or practice only what you missed.
- Other quiz apps make you type every question and need internet all the time.

## The Solution

QuizQuest works fully offline. Import any PDF quiz (multiple choice, true/false, or identification) and the app detects the questions and answers automatically. You review the result, fix anything that was read wrong, and save it.

## Who It Is For
- Students who practice with quiz reviewers saved as PDFs
= Teachers who make PDF quizzes for their students

## Features
# Importing

- Pick a PDF from your device and preview the detected questions and answers
- Edit the quiz title, question text, or correct answer before saving
- Delete any question you do not want
- Supports answers placed right after each question ("Answer: B") or in an answer key at the end ("1-B, 2-A")
- True/false quizzes are converted to two choices (A. True, B. False)
- Clear error messages for non-PDF files, empty PDFs, unreadable PDFs, or PDFs with no questions found

## Playing

- Multiple choice and identification questions (identification ignores uppercase/lowercase and extra spaces)
- Instant "Correct" or "Incorrect" feedback with the right answer shown
- Timer and streak counter during every round
- Unlimited attempts, with the question order shuffled each round
- Results screen with score (for example 8/10), accuracy, time, and best streak
- Each quiz on Home shows your best Play score and fastest time

## Practice

- Practice any quiz from the Quizzes tab without changing your Play stats (only a separate practice best score and time are saved)
- Practice my mistakes from the Profile tab: pick one quiz or "All quizzes" and review only the questions you missed in your latest Play round. The picker shows how many questions you missed in each quiz

## Profile and Progress

- Set a nickname and profile photo (or skip both and use the default avatar)
- Overall accuracy, best streak, total rounds played, and saved quizzes (Play rounds only)
- Best score for each saved quiz
- Reset progress while keeping your saved quizzes

## Reminders

- Pick a saved quiz, choose one or more study dates on a calendar, and set a time
- Turn each reminder on or off, edit it, or delete it

## Other

- Search your quizzes by title on the Home and Quizzes tabs
- Bottom navigation between Home, Quizzes, Reminders, and Profile
- Loading screen with the QuizQuest logo and its own app icon
- Everything is stored on the device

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
