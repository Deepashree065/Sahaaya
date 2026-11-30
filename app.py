from flask import Flask, render_template, request, jsonify
import sqlite3
from datetime import datetime
import os
from dotenv import load_dotenv
from sarvamai import SarvamAI
load_dotenv()

app = Flask(__name__)

sarvam_client = SarvamAI(
    api_subscription_key=os.getenv("SARVAM_API_KEY")
)


@app.route("/api/transcribe", methods=["POST"])
def transcribe_audio():
    audio_file = request.files.get("audio")

    if not audio_file:
        return jsonify({"error": "No audio received"}), 400

    try:
        response = sarvam_client.speech_to_text.transcribe(
            file=audio_file.stream,
            model="saaras:v4",
            language_code="unknown",
            mode="transcribe"
        )

        return jsonify({
            "transcript": response.transcript,
            "language_code": response.language_code
        })

    except Exception as e:
        print("Sarvam transcription error:", str(e))
        return jsonify({"error": "Transcription failed"}), 500


@app.route("/api/speak", methods=["POST"])
def speak_text():
    data = request.get_json(silent=True) or {}

    text = data.get("text", "").strip()
    language = data.get("language", "en-IN")
    print("TTS received text:",text)
    print("TTS received language:",language)
    allowed_languages = [
        "en-IN", "kn-IN", "hi-IN", "ta-IN", "te-IN"
    ]

    if not text or language not in allowed_languages:
        return jsonify({"error": "Invalid text or language"}), 400

    try:
        audio = sarvam_client.text_to_speech.convert(
            text=text,
            language_code=language,
            model="bulbul:v3",
            speaker="shubh"
        )
        print("TTS language:", language)
        print("TTS audio type:", type(audio.audios[0]))
        print("TTS audio preview:", str(audio.audios[0])[:80])
        return jsonify({"audio": audio.audios[0]})

    except Exception as e:
        print("Sarvam speech error:", str(e))
        return jsonify({"error": "Voice generation failed"}), 500
DATABASE = "sahaaya.db"


def get_db_connection():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


# Cr@app.route("/api/transliterate-name", methods=["POST"])
def transliterate_name():
    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    language = data.get("language", "en-IN")

    allowed_languages = [
        "en-IN", "hi-IN", "kn-IN", "ta-IN", "te-IN"
    ]

    if not name or language not in allowed_languages:
        return jsonify({"error": "Invalid name or language"}), 400

    if language == "en-IN":
        return jsonify({"name": name})

    try:
        result = sarvam_client.text.transliterate(
            input=name,
            source_language_code="en-IN",
            target_language_code=language
        )

        return jsonify({
            "name": result.transliterated_text
        })

    except Exception as e:
        print("Name transliteration error:", str(e))
        return jsonify({"error": "Name conversion failed"}), 500

def init_db():
    conn = get_db_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS reminders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            remind_at TEXT NOT NULL,
            created_at TEXT NOT NULL,
            category TEXT DEFAULT 'General',
            language TEXT DEFAULT 'en-IN'
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS appointments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            doctor TEXT NOT NULL,
            hospital TEXT,
            appointment_date TEXT NOT NULL,
            appointment_time TEXT NOT NULL,
            reason TEXT,
            created_at TEXT NOT NULL
        )
    """)

    columns = [
        row["name"] for row in
        conn.execute("PRAGMA table_info(reminders)").fetchall()
    ]

    if "category" not in columns:
        conn.execute("""
            ALTER TABLE reminders
            ADD COLUMN category TEXT DEFAULT 'General'
        """)
    if "language" not in columns:
        conn.execute("""
            ALTER TABLE reminders
            ADD COLUMN language TEXT DEFAULT 'en-IN'
        """)

    conn.execute("""
        CREATE TABLE IF NOT EXISTS caregivers (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            relationship TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()


# Home page
@app.route("/")
def home():
    return render_template("index.html")


# Create reminder
@app.route("/api/reminders", methods=["POST"])
def create_reminder():
    data = request.get_json(silent=True) or {}

    title = data.get("title", "").strip()
    remind_at = data.get("remind_at", "").strip()
    category = data.get("category", "General").strip()
    language = data.get("language", "en-IN").strip()

    allowed_languages = [
        "en-IN", "kn-IN", "hi-IN", "ta-IN", "te-IN"
    ]

    if not title or not remind_at:
        return jsonify({"error": "Title and time are required"}), 400

    if language not in allowed_languages:
        language = "en-IN"

    try:
        datetime.fromisoformat(remind_at)
    except ValueError:
        return jsonify({"error": "Invalid date or time"}), 400

    conn = get_db_connection()

    cursor = conn.execute("""
        INSERT INTO reminders
        (title, remind_at, created_at, category, language)
        VALUES (?, ?, ?, ?, ?)
    """, (
        title,
        remind_at,
        datetime.now().isoformat(),
        category or "General",
        language
    ))

    reminder_id = cursor.lastrowid
    conn.commit()
    conn.close()

    return jsonify({
        "message": "Reminder saved!",
        "id": reminder_id,
        "language": language
    }), 201
# Get all saved reminders
@app.route("/api/reminders", methods=["GET"])
def get_reminders():
    conn = get_db_connection()

    rows = conn.execute("""
        SELECT id, title, remind_at, category, language
        FROM reminders
        ORDER BY remind_at ASC
    """).fetchall()

    conn.close()

    return jsonify([dict(row) for row in rows])
# Save doctor appointment
@app.route("/api/appointments", methods=["POST"])
def save_appointment():
    data = request.get_json(silent=True) or {}

    doctor = data.get("doctor", "").strip()
    hospital = data.get("hospital", "").strip()
    appointment_date = data.get("date", "").strip()
    appointment_time = data.get("time", "").strip()
    reason = data.get("reason", "").strip()

    if not doctor or not appointment_date or not appointment_time:
        return jsonify({"error": "Doctor, date and time are required"}), 400

    conn = get_db_connection()

    cursor = conn.execute("""
        INSERT INTO appointments
        (doctor, hospital, appointment_date, appointment_time, reason, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        doctor,
        hospital,
        appointment_date,
        appointment_time,
        reason,
        datetime.now().isoformat()
    ))

    appointment_id = cursor.lastrowid
    conn.commit()
    conn.close()

    return jsonify({
        "message": "Appointment saved successfully!",
        "id": appointment_id
    }), 201


# Get saved doctor appointments
@app.route("/api/appointments", methods=["GET"])
def get_appointments():
    conn = get_db_connection()

    rows = conn.execute("""
        SELECT id, doctor, hospital, appointment_date,
               appointment_time, reason
        FROM appointments
        ORDER BY appointment_date ASC, appointment_time ASC
    """).fetchall()

    conn.close()

    return jsonify([dict(row) for row in rows])


# Get saved caregiver
@app.route("/api/caregiver", methods=["GET"])
def get_caregiver():
    conn = get_db_connection()

    row = conn.execute(
        "SELECT name, phone, relationship FROM caregivers WHERE id = 1"
    ).fetchone()

    conn.close()

    if row is None:
        return jsonify({"message": "No caregiver saved yet."})

    return jsonify(dict(row))
@app.route("/api/caregiver", methods=["POST"])
def save_caregiver():
    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    phone = data.get("phone", "").strip()
    relationship = data.get("relationship", "").strip()

    if not name or not phone or not relationship:
        return jsonify({"error": "All caregiver details are required"}), 400

    conn = get_db_connection()

    conn.execute("""
        INSERT OR REPLACE INTO caregivers
        (id, name, phone, relationship)
        VALUES (1, ?, ?, ?)
    """, (name, phone, relationship))

    conn.commit()
    conn.close()

    return jsonify({
        "message": "Caregiver saved successfully!"
    }), 201


init_db()


if __name__ == "__main__":
    app.run(debug=True)
@app.route("/api/appointments", methods=["POST"])
def save_appointment():
    data = request.get_json(silent=True) or {}

    doctor = data.get("doctor", "").strip()
    hospital = data.get("hospital", "").strip()
    appointment_date = data.get("date", "").strip()
    appointment_time = data.get("time", "").strip()
    reason = data.get("reason", "").strip()

    if not doctor or not appointment_date or not appointment_time:
        return jsonify({"error": "Doctor, date and time are required"}), 400

    try:
        datetime.strptime(appointment_date, "%Y-%m-%d")
        datetime.strptime(appointment_time, "%H:%M")
    except ValueError:
        return jsonify({"error": "Invalid appointment date or time"}), 400

    conn = get_db_connection()

    cursor = conn.execute("""
        INSERT INTO appointments
        (doctor, hospital, appointment_date, appointment_time, reason, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        doctor,
        hospital,
        appointment_date,
        appointment_time,
        reason,
        datetime.now().isoformat()
    ))

    appointment_id = cursor.lastrowid
    conn.commit()
    conn.close()

    return jsonify({
        "message": "Appointment saved successfully!",
        "id": appointment_id
    }), 201
@app.route("/api/appointments", methods=["GET"])
def get_appointments():
    conn = get_db_connection()

    rows = conn.execute("""
        SELECT id, doctor, hospital, appointment_date,
               appointment_time, reason
        FROM appointments
        ORDER BY appointment_date ASC, appointment_time ASC
    """).fetchall()

    conn.close()

    return jsonify([dict(row) for row in rows])