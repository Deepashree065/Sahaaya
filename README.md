SAHAAYA – Your Voice, Your Independence

A Multilingual Voice Assistant for Everyday Independence

About the Project

SAHAAYA is a voice-first personal assistant designed to help elderly people and individuals who face difficulties using traditional digital interfaces.

It aims to make everyday activities easier through voice interaction in multiple Indian languages.

Problem Statement

Many elderly people face challenges using smartphones and digital applications due to limited digital literacy, visual difficulties, and complex interfaces.

SAHAAYA addresses this problem through a simple voice-based interface that supports everyday assistance.

Key Features

- Multilingual Voice Interaction: Supports English, Kannada, Hindi, Tamil and Telugu.
- Voice Reminders: Create and receive reminders through voice commands.
- Medicine Reminders: Get reminders to take medicines.
- Caregiver Assistance: Save caregiver contact information and access calling assistance.
- Doctor Appointments: Save and view doctor appointment details.
- Read Messages: Listen to sample messages through voice output.
- Emergency SOS: Provides an emergency assistance confirmation flow.

Technology Stack

Component| Technology
Backend| Python, Flask
Frontend| HTML, CSS, JavaScript
Database| SQLite
Speech Recognition| Sarvam AI – Saaras v4
Text-to-Speech| Sarvam AI – Bulbul v3
Environment Management| Python Virtual Environment

Supported Languages

- English
- Kannada
- Hindi
- Tamil
- Telugu

Project Structure

Sahaaya/
│
├── app.py
├── requirements.txt
├── .gitignore
├── README.md
│
├── templates/
│   └── index.html
│
└── static/
    ├── style.css
    └── script.js

Installation and Setup

1. Clone the repository

git clone https://github.com/Deepashree065/Sahaaya.git

2. Open the project folder

cd Sahaaya

3. Create a virtual environment

python -m venv venv

4. Activate the virtual environment

For Windows:

venv\Scripts\activate

5. Install dependencies

pip install -r requirements.txt

6. Configure the API key

Create a ".env" file in the project root:

SARVAM_API_KEY=your_api_key_here

Get your API key from the Sarvam AI developer platform.

Never upload your API key to GitHub.

7. Run the application

python app.py

Open your browser and visit:

http://127.0.0.1:5000

Privacy and Safety

- API credentials are stored in a local environment file.
- Caregiver information and reminders are stored in a local SQLite database.
- Emergency SOS is a demonstration flow and does not automatically contact emergency services.
- Read Messages currently uses sample messages and does not connect to actual SMS or WhatsApp accounts.
- Doctor appointments are saved records, not live hospital bookings.

Future Enhancements

- Real emergency contact integration.
- Secure SMS and messaging integration.
- Improved multilingual language detection.
- Caregiver notifications.
- Cloud-based data backup.
- Docker deployment.

Project Information

Project Name: SAHAAYA
Tagline: Your Voice, Your Independence
Category: AI-powered Accessibility Assistant
GitHub: https://github.com/Deepashree065/Sahaaya

---

SAHAAYA – Making everyday life simpler through voice and technology.
## Daily Check-in (Inactivity Alert)
Every day at 9 AM (IST) Sahaaya asks "How are you today?" in the selected language.
The user taps **I'm fine** or replies by voice. If there is no response within 30 minutes,
an alert is recorded for the caregiver (`caregiver_alerts` table; SMS hook in `notify_caregiver()`).

Settings (optional, in `.env`): `CHECKIN_HOUR=9`, `CHECKIN_GRACE_MINUTES=30`.
Demo: `curl -X POST http://127.0.0.1:5000/api/checkin/test`

**Limitations:** the page must be open to speak the prompt; alerts are stored and printed, not yet sent as real SMS.
