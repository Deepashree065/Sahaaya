/* =====================================
   SAHAAYA - VOICE ASSISTANT
===================================== */

let awaitingSOSConfirmation = false;


/* =====================================
   1. VOICE RECOGNITION
===================================== */
async function startListening() {
    if (assistantSpeaking) {
    console.log("Sahaaya is speaking. Microphone paused.");
    return;
}
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: true
        });

        const audioChunks = [];
        const recorder = new MediaRecorder(stream);
        activeRecorder = recorder;
        discardCurrentRecording = false;

        document.getElementById("status").innerText =
            "Listening... Speak now in your language.";

        recorder.ondataavailable = function(event) {
            if (event.data.size > 0) {
                audioChunks.push(event.data);
            }
        };

        recorder.onstop = async function() {
            stream.getTracks().forEach(track => track.stop());
            activeRecorder = null;

            if (discardCurrentRecording) {
                discardCurrentRecording = false;
            console.log("Recording discarded because Sahaaya was speaking.");
                return;
        }

            const audioBlob = new Blob(audioChunks, {
                type: recorder.mimeType
            });

            const formData = new FormData();
            formData.append("audio", audioBlob, "recording.webm");

            document.getElementById("status").innerText =
                "Understanding your speech...";

            try {
                const response = await fetch("/api/transcribe", {
                    method: "POST",
                    body: formData
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || "Transcription failed");
                }

                console.log("Detected language:", data.language_code);
                console.log("Transcript:", data.transcript);

                document.getElementById("userText").innerText =
                    data.transcript;

                document.getElementById("status").innerText =
                    "Detected language: " + data.language_code;

                if (activeCheckinId !== null) {
                    respondToCheckin();
                }

                processCommand(data.transcript, data.language_code);

            } catch (error) {
                console.error(error);
                document.getElementById("status").innerText =
                    "Could not understand. Please try again.";
            }
        };

        recorder.start();

        // Record for 8 seconds
        setTimeout(function() {
            if (recorder.state === "recording") {
                recorder.stop();
            }
        }, 8000);

    } catch (error) {
        console.error(error);
        document.getElementById("status").innerText =
            "Please allow microphone access.";
    }
}

/* =====================================
   2. PROCESS VOICE COMMANDS
===================================== */
async function processCommand(text, detectedLanguage) {
    const command = text.toLowerCase().trim();
    
    
    const languageMap = {
    "kannada": "kn-IN",
    "kn": "kn-IN",
    "kn-in": "kn-IN",
    "hindi": "hi-IN",
    "hi": "hi-IN",
    "hi-in": "hi-IN",
    "tamil": "ta-IN",
    "ta": "ta-IN",
    "ta-in": "ta-IN",
    "telugu": "te-IN",
    "te": "te-IN",
    "te-in": "te-IN",
    "english": "en-IN",
    "en": "en-IN",
    "en-in": "en-IN"
};

    const detected = String(detectedLanguage || "").toLowerCase();

    const language =
    detected.includes("hi") || detected.includes("hindi") ? "hi-IN" :
    detected.includes("kn") || detected.includes("kannada") ? "kn-IN" :
    detected.includes("ta") || detected.includes("tamil") ? "ta-IN" :
    detected.includes("te") || detected.includes("telugu") ? "te-IN" :
    "en-IN";

    window.sahaayaLanguage = language;

    console.log("Language saved:", language);

    let response = "";

    const messages = {
        "en-IN": {
            confirm: "Please say yes to continue or no to cancel.",
            call: "I can help you with calling assistance.",
            message: "I can help you read your messages.",
            doctor: "I can help you with a doctor appointment.",
            unknown: "Sorry, I did not understand. Please try again."
        },
        "kn-IN": {
            confirm: "ಮುಂದುವರಿಸಲು ಹೌದು ಎಂದು ಹೇಳಿ ಅಥವಾ ರದ್ದುಗೊಳಿಸಲು ಬೇಡ ಎಂದು ಹೇಳಿ.",
            call: "ನಿಮಗೆ ಕರೆ ಮಾಡಲು ನಾನು ಸಹಾಯ ಮಾಡಬಹುದು.",
            message: "ನಿಮ್ಮ ಸಂದೇಶಗಳನ್ನು ಓದಲು ನಾನು ಸಹಾಯ ಮಾಡಬಹುದು.",
            doctor: "ವೈದ್ಯರ ಅಪಾಯಿಂಟ್ಮೆಂಟ್ ಪಡೆಯಲು ನಾನು ಸಹಾಯ ಮಾಡಬಹುದು.",
            unknown: "ಕ್ಷಮಿಸಿ, ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
        },
        "hi-IN": {
            confirm: "जारी रखने के लिए हाँ कहें या रद्द करने के लिए नहीं कहें।",
            call: "मैं आपको फोन करने में मदद कर सकता हूँ।",
            message: "मैं आपके संदेश पढ़ने में मदद कर सकता हूँ।",
            doctor: "मैं डॉक्टर से अपॉइंटमेंट लेने में मदद कर सकता हूँ।",
            unknown: "माफ़ कीजिए, मैं समझ नहीं पाया। कृपया फिर से कोशिश करें।"
        },
        "ta-IN": {
            confirm: "தொடர ஆம் என்று சொல்லுங்கள் அல்லது ரத்து செய்ய இல்லை என்று சொல்லுங்கள்.",
            call: "தொலைபேசியில் அழைக்க நான் உங்களுக்கு உதவ முடியும்.",
            message: "உங்கள் செய்திகளைப் படிக்க நான் உதவ முடியும்.",
            doctor: "மருத்துவரிடம் சந்திப்பு பெற நான் உதவ முடியும்.",
            unknown: "மன்னிக்கவும், எனக்குப் புரியவில்லை. மீண்டும் முயற்சிக்கவும்."
        },
        "te-IN": {
            confirm: "కొనసాగించడానికి అవును అని చెప్పండి లేదా రద్దు చేయడానికి వద్దు అని చెప్పండి.",
            call: "ఫోన్ చేయడంలో నేను మీకు సహాయం చేయగలను.",
            message: "మీ సందేశాలను చదవడంలో నేను సహాయం చేయగలను.",
            doctor: "డాక్టర్ అపాయింట్‌మెంట్ పొందడంలో నేను సహాయం చేయగలను.",
            unknown: "క్షమించండి, నాకు అర్థం కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి."
        }
    };

    const reply = messages[language] || messages["en-IN"];
    console.log("kannada reply object:",messages["kn-IN"]);

    console.log("Selected reply:", reply);

    // Emergency confirmation
    if (awaitingSOSConfirmation) {
        if (
            ["yes", "okay", "ಹೌದು", "हाँ", "ஆம்", "అవును"]
                .some(word => command.includes(word))
        ) {
            confirmSOS();
            return;
        }f

        if (
            ["no", "cancel", "ಬೇಡ", "नहीं", "வேண்டாம்", "వద్దు"]
                .some(word => command.includes(word))
        ) {
            cancelSOS();
            return;
        }

        response = reply.confirm;
        document.getElementById("assistantText").innerText = response;
        speakResponse(response);
        return;
    }

    // Emergency commands
    const emergencyWords = [
        "emergency", "help me", "need help",
        "ಸಹಾಯ ಬೇಕು", "ನನಗೆ ಸಹಾಯ", "ತುರ್ತು",
        "मदद चाहिए", "मुझे मदद", "बचाओ",
        "आपातकाल", "உதவி வேண்டும்", "எனக்கு உதவி",
        "సహాయం కావాలి", "నాకు సహాయం"
    ];

    if (emergencyWords.some(word => command.includes(word))) {
        triggerSOS();
        return;
    }

    // Reminder commands
    const reminderWords = [
        "remind", "medicine", "medication",
        "ಔಷಧಿ", "ನೆನಪಿಸು", "ದಯವಿಟ್ಟು ನೆನಪಿಸಿ",
        "दवा", "याद दिलाओ",
        "மருந்து", "நினைவூட்டு",
        "మందు", "గుర్తు చేయి"
    ];

    if (reminderWords.some(word => command.includes(word))) {
        await createVoiceReminder(text, language);
        return;
    }

    // Calling assistance
    if (
        ["call", "phone", "ಕರೆ", "ಫೋನ್", "कॉल", "फोन",
         "அழை", "தொலைபேசி", "కాల్", "ఫోన్"]
            .some(word => command.includes(word))
    ) {
        response = reply.call;
    }

    // Read messages
    else if (
        ["message", "read", "ಸಂದೇಶ", "ಓದು",
         "संदेश", "पढ़ो", "செய்தி", "படி",
         "సందేశం", "చదువు"]
            .some(word => command.includes(word))
    ) {
        response = reply.message;
    }

    // Doctor appointments
    else if (
        ["doctor", "appointment", "ವೈದ್ಯ", "ಆಸ್ಪತ್ರೆ",
         "डॉक्टर", "अपॉइंटमेंट", "மருத்துவர்",
         "மருத்துவமனை", "డాక్టర్", "ఆసుపత్రి"]
            .some(word => command.includes(word))
    ) {
        response = reply.doctor;
    }

    else {
        response = reply.unknown;
    }

    document.getElementById("assistantText").innerText = response;
    speakResponse(response);
}



/* =====================================
   3. CREATE VOICE REMINDER
===================================== */

async function createVoiceReminder(text, language = "en-IN") {
    const command = text.trim();
    const detectedLanguage = language;

    // First check numeric time: 1:10, 12:55 PM
    const numericMatch = command.match(
        /\b(\d{1,2}):(\d{2})\s*(AM|PM)?\b/i
    );

    // Then check spoken time: 1 ಗಂಟೆ 10 ನಿಮಿಷಕ್ಕೆ
    const spokenMatch = command.match(
        /(\d{1,2})\s*(?:ಗಂಟೆ|மணி|గంటలు?|बजे|hour|hours)\s*(\d{1,2})?\s*(?:ನಿಮಿಷ\w*|நிமிட\w*|నిమిష\w*|मिनट\w*|minutes?)?/i
    );

    const timeMatch = numericMatch || spokenMatch;

    if (!timeMatch) {
        const message = "Please tell me the reminder time.";
        document.getElementById("assistantText").innerText = message;
        await speakResponse(message, detectedLanguage);
        return;
    }

    let hours = Number(timeMatch[1]);
    let minutes = Number(timeMatch[2] || 0);
    let period = numericMatch ? numericMatch[3]?.toUpperCase() : null;

    const morning = /ಬೆಳಿಗ್ಗೆ|ಬೆಳಗ್ಗೆ|सुबह|காலை|ఉదయం|morning/i.test(command);

    const afternoon = /ಮಧ್ಯಾಹ್ನ|दोपहर|பிற்பகல்|மதியம்|మధ్యాహ్నం|afternoon/i.test(command);

    const evening = /ಸಂಜೆ|शाम|மாலை|సాయంత్రం|evening/i.test(command);

    const night = /ರಾತ್ರಿ|रात|இரவு|రాత్రి|night/i.test(command);

    if (!period && afternoon) period = "PM";
    if (!period && evening) period = "PM";
    if(!period && night)period = "PM";
    if(!period && morning) period = "AM";

    
    if (period === "PM" && hours < 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
    console.log("REMINDER TIME CHECK:", {
    command,
    timeMatch: timeMatch?.[0],
    hours,
    minutes,
    period,
    morning,
    afternoon,
    evening,
    night
});

    // Ask when a 1–12 time has no AM/PM indication
    if (!period && hours >= 1 && hours <= 12) {
        const message = "Please specify morning or afternoon.";
        document.getElementById("assistantText").innerText = message;
        await speakResponse(message, detectedLanguage);
        return;
    }

    const reminderTime = new Date();
    reminderTime.setHours(hours, minutes, 0, 0);

    if (reminderTime <= new Date()) {
        reminderTime.setDate(reminderTime.getDate() + 1);
    }

    let category = "General";

    if (/medicine|medication|ಔಷಧಿ|दवा|மருந்து|మందు/i.test(command)) {
        category = "Medicine";
    }
    else if (/appointment|doctor|hospital|ವೈದ್ಯ|ವೈದ್ಯರ|ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್|மருத்துவர்|மருத்துவமனை|डॉक्टर|अपॉइंटमेंट|వైద్యుడు|అపాయింట్మెంట్/i.test(command)) {
        category = "Appointment";
    }
    else if (/call|ಅಮ್ಮನಿಗೆ ಕರೆ|ಕರೆ ಮಾಡು|பேச|కాల్ చేయి|कॉल/i.test(command)) {
        category = "Personal";
    }   

    try {
        const result = await fetch("/api/reminders", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title: command,
                remind_at: reminderTime.toISOString(),
                category: category,
                language: detectedLanguage
            })
        });

        const data = await result.json();

        if (!result.ok) {
            throw new Error(data.error || "Could not save reminder.");
        }

        const messages = {
            "en-IN": "Your reminder has been saved successfully.",
            "kn-IN": "ನಿಮ್ಮ ಜ್ಞಾಪನೆಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ.",
            "hi-IN": "आपका रिमाइंडर सफलतापूर्वक सेव हो गया है।",
            "ta-IN": "உங்கள் நினைவூட்டல் சேமிக்கப்பட்டது.",
            "te-IN": "మీ రిమైండర్ విజయవంతంగా సేవ్ చేయబడింది."
        };

        const response =
            messages[detectedLanguage] || messages["en-IN"];

        document.getElementById("assistantText").innerText = response;

        await speakResponse(response, detectedLanguage);
        await loadReminders();

    } catch (error) {
        console.error("Voice reminder error:", error);

        const response = "Sorry, I could not save your reminder.";
        document.getElementById("assistantText").innerText = response;
        await speakResponse(response, detectedLanguage);
    }
}
async function addReminder() {
const title = document.getElementById("reminderTitle").value.trim();
const reminderTime = document.getElementById("reminderTime").value;
const category = document.getElementById("reminderCategory").value;

if (!title || !reminderTime) {  
    alert("Please enter a reminder and date/time.");  
    return;  
}  

const localTime = new Date(reminderTime).toISOString();  

try {  
    const result = await fetch("/api/reminders", {  
        method: "POST",  
        headers: {  
            "Content-Type": "application/json"  
        }, 
        body: JSON.stringify({
            title: title,
            remind_at: localTime,
            category: category,
            language: window.sahaayaLanguage || "en-IN"
        }) 
         
    });  

    const data = await result.json();  

    if (!result.ok) {  
        throw new Error(data.error || "Could not save reminder.");  
    }  

    alert("Reminder saved successfully!");  

    document.getElementById("reminderTitle").value = "";  
    document.getElementById("reminderTime").value = "";  

    await loadReminders();  

} catch (error) {  
    console.error("Reminder error:", error);  
    alert(error.message || "Unable to save reminder.");  
}

}

/* =====================================
   4. TEXT TO SPEECH
===================================== */

async function speakResponse(text, language = "en-IN") {
    let audioUrl;

    try {
        const response = await fetch("/api/speak", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                text: text,
                language: language
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Voice generation failed");
        }

        const audioBytes = Uint8Array.from(
            atob(data.audio),
            c => c.charCodeAt(0)
        );

        const audioBlob = new Blob(
            [audioBytes],
            { type: "audio/wav" }
        );

        audioUrl = URL.createObjectURL(audioBlob);

        const audio = new Audio(audioUrl);
        assistantSpeaking = true;

        if (activeRecorder && activeRecorder.state === "recording") {
            discardCurrentRecording = true;
            activeRecorder.stop();
        }

        await new Promise((resolve, reject) => {
            audio.onended = resolve;
            audio.onerror = () => reject(
                new Error("Audio playback failed")
            );

            audio.play().catch(reject);
        });

    } catch (error) {
        console.error("Speech error:", error);
    } finally {
        if (audioUrl) {
            URL.revokeObjectURL(audioUrl);
        }
    }
    return speechQueue;
};


/* =====================================
   5. LOAD SAVED REMINDERS
===================================== */

async function loadReminders() {
    const list = document.getElementById("reminderList");

    if (!list) return;

    list.innerHTML = "<p>Loading reminders...</p>";

    try {
        const response = await fetch("/api/reminders");

        if (!response.ok) {
            throw new Error("Unable to load reminders.");
        }

        const reminders = await response.json();

        list.innerHTML = "";

        if (reminders.length === 0) {
            list.innerHTML = "<p>No reminders saved yet.</p>";
            return;
        }

        reminders.forEach(reminder => {
            const item = document.createElement("div");
            item.className = "reminder-item";

            const title = document.createElement("h3");
            title.textContent = reminder.title;

            const time = document.createElement("p");
            time.textContent = new Date(
                reminder.remind_at
            ).toLocaleString();

            const category = document.createElement("p");
            category.textContent =
                "Category: " + (reminder.category || "General");

            item.append(title, time, category);
            list.appendChild(item);
        });

    } catch (error) {
        list.textContent = "Unable to load reminders.";
        console.error(error);
    }
}


/* =====================================
   6. REMINDER NOTIFICATION SYSTEM
===================================== */

// Remember reminders already announced
const notifiedReminders = new Set(
    JSON.parse(
        localStorage.getItem("sahaayaNotified") || "[]"
    ).map(String)
);

function saveNotifiedReminders() {
    localStorage.setItem(
        "sahaayaNotified",
        JSON.stringify([...notifiedReminders])
    );
}

// Check reminders every 10 seconds
async function checkDueReminders() {
    try {
        const response = await fetch("/api/reminders");

        if (!response.ok) return;

        const reminders = await response.json();
        const now = new Date();

        for (const reminder of reminders) {
            const reminderId = String(reminder.id);
            const reminderTime = new Date(reminder.remind_at);

            if (
                reminderTime <= now &&
                !notifiedReminders.has(reminderId)
            ) {
                notifiedReminders.add(reminderId);
                saveNotifiedReminders();

                showReminderAlert(reminder);

                // Wait for this reminder's voice announcement
                // before processing the next one.
                await speechQueue;
            }
        }

    } catch (error) {
        console.error("Reminder check failed:", error);
    }
}


// Display reminder alert
function showReminderAlert(reminder) {
    const alertBox = document.createElement("div");

    alertBox.style.padding = "20px";
    alertBox.style.margin = "15px";
    alertBox.style.backgroundColor = "#fff0d9";
    alertBox.style.border = "2px solid #a33b3b";
    alertBox.style.borderRadius = "12px";

    // Use the language saved with this reminder
    const language = reminder.language || "en-IN";

    const spokenMessages = {
    "en-IN": "I'm reminding you: ",
    "kn-IN": "ನಾನು ನಿಮಗೆ ನೆನಪಿಸುತ್ತಿದ್ದೇನೆ: ",
    "hi-IN": "मैं आपको याद दिला रहा हूँ: ",
    "ta-IN": "நான் உங்களுக்கு நினைவூட்டுகிறேன்: ",
    "te-IN": "నేను మీకు గుర్తు చేస్తున్నాను: "
};

    const spokenMessage =
    reminder.category === "Medicine"
        ? (
            language === "kn-IN"
                ? "ನಾನು ನಿಮಗೆ ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳಲು ನೆನಪಿಸುತ್ತಿದ್ದೇನೆ."
                : language === "en-IN"
                ? "I'm reminding you to take your medicine."
                : (spokenMessages[language] || spokenMessages["en-IN"]) + reminder.title
          )
        : (spokenMessages[language] || spokenMessages["en-IN"]) + reminder.title;
    const heading = document.createElement("h2");
    heading.textContent = spokenMessage;

    const button = document.createElement("button");
    button.textContent = "I have acknowledged";

    button.onclick = function () {
        alertBox.remove();
    };

    alertBox.append(heading, button);

    const main = document.querySelector("main");

    if (main) {
        main.prepend(alertBox);
    }

    return speakResponse(spokenMessage, language);
}

/* =====================================
   7. EMERGENCY SOS
===================================== */

async function triggerSOS() {
    const language = window.sahaayaLanguage || "en-IN";
    const message = document.getElementById("sosMessage");
    console.log("SOS response language:", language);
  

    const translations = {
        "en-IN": {
            loading: "Loading caregiver details...",
            heading: "Emergency Assistance",
            noCaregiver: "No caregiver is saved. Please contact someone you trust.",
            question: "Do you want to continue with emergency assistance?",
            yes: "Yes, continue",
            no: "Cancel",
            error: "Unable to load caregiver details. Please seek help directly.",
            fallback: "Please use the emergency help button on the screen.",
            contact: "Your saved caregiver is ",
            relationship: ". Relationship: ",
            phone: ". Phone: ",
            spoken: "Your emergency contact is "
        },
        "hi-IN": {
            loading: "आपातकालीन संपर्क की जानकारी लोड हो रही है...",
            heading: "आपातकालीन सहायता",
            noCaregiver: "कोई देखभालकर्ता सेव नहीं है। कृपया किसी भरोसेमंद व्यक्ति से संपर्क करें।",
            question: "क्या आप आपातकालीन सहायता जारी रखना चाहते हैं?",
            yes: "हाँ, जारी रखें",
            no: "रद्द करें",
            error: "संपर्क की जानकारी नहीं मिल सकी। कृपया सीधे सहायता लें।",
            fallback: "कृपया स्क्रीन पर आपातकालीन सहायता बटन दबाएँ।",
            contact: "आपका आपातकालीन संपर्क है ",
            relationship: "। रिश्ता: ",
            phone: "। फोन नंबर: ",
            spoken: "आपका आपातकालीन संपर्क है "
        },
        "kn-IN": {
            loading: "ತುರ್ತು ಸಂಪರ್ಕದ ವಿವರಗಳನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ...",
            heading: "ತುರ್ತು ಸಹಾಯ",
            noCaregiver: "ಯಾವುದೇ ಆರೈಕೆದಾರರನ್ನು ಉಳಿಸಿಲ್ಲ. ದಯವಿಟ್ಟು ನಂಬಿಕೆಯ ವ್ಯಕ್ತಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
            question: "ನೀವು ತುರ್ತು ಸಹಾಯವನ್ನು ಮುಂದುವರಿಸಲು ಬಯಸುವಿರಾ?",
            yes: "ಹೌದು, ಮುಂದುವರಿಸಿ",
            no: "ರದ್ದುಮಾಡಿ",
            error: "ಸಂಪರ್ಕದ ವಿವರಗಳನ್ನು ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನೇರವಾಗಿ ಸಹಾಯ ಪಡೆಯಿರಿ.",
            fallback: "ದಯವಿಟ್ಟು ಪರದೆಯಲ್ಲಿರುವ ತುರ್ತು ಸಹಾಯ ಬಟನ್ ಬಳಸಿ.",
            contact: "ನಿಮ್ಮ ತುರ್ತು ಸಂಪರ್ಕ ",
            relationship: "। ಸಂಬಂಧ: ",
            phone: "। ಫೋನ್ ಸಂಖ್ಯೆ: ",
            spoken: "ನಿಮ್ಮ ತುರ್ತು ಸಂಪರ್ಕ "
        },
        "ta-IN": {
            loading: "அவசர தொடர்பு விவரங்கள் ஏற்றப்படுகின்றன...",
            heading: "அவசர உதவி",
            noCaregiver: "பராமரிப்பாளர் சேமிக்கப்படவில்லை. நம்பகமான ஒருவரைத் தொடர்பு கொள்ளுங்கள்.",
            question: "அவசர உதவியைத் தொடர விரும்புகிறீர்களா?",
            yes: "ஆம், தொடரவும்",
            no: "ரத்துசெய்",
            error: "தொடர்பு விவரங்களைப் பெற முடியவில்லை. நேரடியாக உதவி பெறுங்கள்.",
            fallback: "திரையில் உள்ள அவசர உதவி பொத்தானைப் பயன்படுத்தவும்.",
            contact: "உங்கள் அவசர தொடர்பு ",
            relationship: "। உறவு: ",
            phone: "। தொலைபேசி எண்: ",
            spoken: "உங்கள் அவசர தொடர்பு "
        },
        "te-IN": {
            loading: "అత్యవసర సంప్రదింపు వివరాలు లోడ్ అవుతున్నాయి...",
            heading: "అత్యవసర సహాయం",
            noCaregiver: "సంరక్షకుడి వివరాలు సేవ్ చేయలేదు. మీరు నమ్మే వ్యక్తిని సంప్రదించండి.",
            question: "మీరు అత్యవసర సహాయాన్ని కొనసాగించాలనుకుంటున్నారా?",
            yes: "అవును, కొనసాగించండి",
            no: "రద్దు చేయండి",
            error: "సంప్రదింపు వివరాలు పొందలేకపోయాము. దయచేసి నేరుగా సహాయం పొందండి.",
            fallback: "దయచేసి స్క్రీన్‌పై ఉన్న అత్యవసర సహాయం బటన్‌ను ఉపయోగించండి.",
            contact: "మీ అత్యవసర సంప్రదింపు వ్యక్తి ",
            relationship: "। సంబంధం: ",
            phone: "। ఫోన్ నంబర్: ",
            spoken: "మీ అత్యవసర సంప్రదింపు వ్యక్తి "
        }
    };

    const t = translations[language] || translations["en-IN"];
    console.log("SOS selected language:",language);

    if (!message) {
        speakResponse(t.fallback, language);
        return;
    }

    message.textContent = t.loading;

    try {
        const response = await fetch("/api/caregiver");

        if (!response.ok) {
            throw new Error("Could not load caregiver.");
        }

        const caregiver = await response.json();

        message.innerHTML = "";

        const heading = document.createElement("h2");
        heading.textContent = t.heading;

        const description = document.createElement("p");

        if (caregiver.name) {
            description.textContent =
                t.contact + caregiver.name +
                t.relationship + caregiver.relationship +
                t.phone + caregiver.phone;
        } else {
            description.textContent = t.noCaregiver;
        }

        const question = document.createElement("p");
        question.textContent = t.question;

        const yesButton = document.createElement("button");
        yesButton.textContent = t.yes;
        yesButton.onclick = confirmSOS;

        const noButton = document.createElement("button");
        noButton.textContent = t.no;
        noButton.onclick = cancelSOS;

        message.append(
            heading,
            description,
            question,
            yesButton,
            noButton
        );

        awaitingSOSConfirmation = true;

        let displayName = caregiver.name;

if (caregiver.name && language !== "en-IN") {
    try {
        const nameResponse = await fetch("/api/transliterate-name", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: caregiver.name,
                language: language
            })
        });

        const nameData = await nameResponse.json();

        if (nameResponse.ok && nameData.name) {
            displayName = nameData.name;
        }
    } catch (error) {
        console.error("Name transliteration error:", error);
    }
}

    const spokenMessage = caregiver.name
    ? t.spoken + displayName + " " + t.question
    : t.noCaregiver;
        document.getElementById("assistantText").innerText = spokenMessage;

        console.log("Full SOS sentence:", spokenMessage);
        console.log("SOS speech language:", language);

        speakResponse(spokenMessage, language);
        

    } catch (error) {
        console.error(error);
        message.textContent = t.error;
        speakResponse(t.error, language);
    }
}

// Confirm SOS
async function confirmSOS() {
    awaitingSOSConfirmation = false;

    const language = window.sahaayaLanguage || "en-IN";
    console.log("SOS confirmation language:",language);

    const messages = {
        "en-IN": "Your emergency request has been confirmed. Please contact your emergency contact now.",
        "kn-IN": "ನಿಮ್ಮ ತುರ್ತು ಸಹಾಯದ ವಿನಂತಿಯನ್ನು ದೃಢೀಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಈಗ ನಿಮ್ಮ ತುರ್ತು ಸಂಪರ್ಕವನ್ನು ಸಂಪರ್ಕಿಸಿ.",
        "hi-IN": "आपका आपातकालीन अनुरोध पुष्टि हो गया है। कृपया अभी अपने आपातकालीन संपर्क से संपर्क करें।",
        "ta-IN": "உங்கள் அவசர உதவி கோரிக்கை உறுதிப்படுத்தப்பட்டது. இப்போது உங்கள் அவசர தொடர்பை அணுகவும்.",
        "te-IN": "మీ అత్యవసర సహాయ అభ్యర్థన నిర్ధారించబడింది. దయచేసి ఇప్పుడు మీ అత్యవసర సంప్రదింపును సంప్రదించండి."
    };

    const confirmation = messages[language] || messages["en-IN"];

    document.getElementById("sosMessage").innerHTML =
        `<h2>${confirmation}</h2>
         <p>This is a demonstration. No real call or message has been sent.</p>`;

    await speakResponse(confirmation, language);
}

// Cancel SOS
function cancelSOS() {
    awaitingSOSConfirmation = false;

    document.getElementById("sosMessage").innerHTML =
        "<p>Emergency request cancelled.</p>";

    speakResponse("Emergency request cancelled.");
}


/* =====================================
   8. SAVE CAREGIVER
===================================== */

async function saveCaregiver() {
    const name =
        document.getElementById("caregiverName").value.trim();

    const phone =
        document.getElementById("caregiverPhone").value.trim();

    const relationship =
        document.getElementById("caregiverRelation").value.trim();

    if (!name || !phone || !relationship) {
        alert("Please fill in all caregiver details.");
        return;
    }

    try {
        const response = await fetch("/api/caregiver", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name,
                phone: phone,
                relationship: relationship
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Could not save caregiver.");
        }

        document.getElementById("caregiverDetails").innerText =
            "Caregiver saved: " + name + " (" + relationship + ")";

        alert("Caregiver saved successfully!");

    } catch (error) {
        console.error(error);
        alert(error.message || "Unable to save caregiver.");
    }
}


/* =====================================
   9. LOAD SAVED CAREGIVER
===================================== */

async function loadCaregiver() {
    try {
        const response = await fetch("/api/caregiver");

        if (!response.ok) return;

        const data = await response.json();

        if (data.name) {
            document.getElementById("caregiverName").value =
                data.name;

            document.getElementById("caregiverPhone").value =
                data.phone;

            document.getElementById("caregiverRelation").value =
                data.relationship;

            document.getElementById("caregiverDetails").innerText =
                "Saved caregiver: " + data.name +
                " (" + data.relationship + ")";
        }

    } catch (error) {
        console.error("Unable to load caregiver:", error);
    }
}
async function callCaregiver() {
    try {
        const response = await fetch("/api/caregiver");
        const data = await response.json();

        if (!response.ok || !data.phone) {
            alert("Please save a caregiver's phone number first.");
            return;
        }

        const confirmed = confirm(
            "Do you want to call " + data.name + "?"
        );

        if (confirmed) {
            window.location.href = "tel:" + data.phone;
        }

    } catch (error) {
        console.error("Call assistance error:", error);
        alert("Unable to load caregiver details.");
    }
}


/* =====================================
   10. START APPLICATION
===================================== */

document.addEventListener("DOMContentLoaded", function() {
    loadCaregiver();
    loadReminders();
    checkDueReminders();

    setInterval(checkDueReminders, 10000);

    pollCheckin();
    setInterval(pollCheckin, 30000);
});

let speechQueue = Promise.resolve();
let assistantSpeaking = false;
let activeRecorder = null;
let discardCurrentRecording = false;

function speakResponse(text, language = "en-IN") {
    speechQueue = speechQueue.then(async () => {
        let audioUrl;

        try {
            const response = await fetch("/api/speak", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ text, language })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Voice generation failed");
            }

            const audioBytes = Uint8Array.from(
                atob(data.audio),
                c => c.charCodeAt(0)
            );

            const audioBlob = new Blob([audioBytes], {
                type: "audio/wav"
            });

            audioUrl = URL.createObjectURL(audioBlob);

            const audio = new Audio(audioUrl);

            await new Promise((resolve, reject) => {
                audio.onended = resolve;
                audio.onerror = reject;
                audio.play().catch(reject);
            });

        } catch (error) {
            console.error("Speech error:", error);
        } finally {
            if (audioUrl) {
                URL.revokeObjectURL(audioUrl);
            }
        }
    });

    return speechQueue;
}
async function openDoctorAppointments() {
    const panel = document.getElementById("doctorAppointmentsPanel");

    panel.style.display = "block";
    panel.scrollIntoView({ behavior: "smooth" });
        await loadDoctorAppointments();
}

async function saveDoctorAppointment() {
    const doctor = document.getElementById("doctorName").value.trim();
    const hospital = document.getElementById("hospitalName").value.trim();
    const date = document.getElementById("appointmentDate").value;
    const time = document.getElementById("appointmentTime").value;
    const reason = document.getElementById("appointmentReason").value.trim();

    if (!doctor || !date || !time) {
        alert("Please enter the doctor's name, date and time.");
        return;
    }

    try {
        const response = await fetch("/api/appointments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                doctor: doctor,
                hospital: hospital,
                date: date,
                time: time,
                reason: reason
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Could not save appointment.");
        }

        alert("Appointment saved successfully!");
            await loadDoctorAppointments();

        document.getElementById("doctorName").value = "";
        document.getElementById("hospitalName").value = "";
        document.getElementById("appointmentDate").value = "";
        document.getElementById("appointmentTime").value = "";
        document.getElementById("appointmentReason").value = "";

    } catch (error) {
        console.error("Appointment error:", error);
        alert(error.message || "Unable to save appointment.");
    }
}
async function loadDoctorAppointments() {
    try {
        const response = await fetch("/api/appointments");
        const appointments = await response.json();

        const list = document.getElementById("appointmentList");
        list.innerHTML = "<h3>My Appointments</h3>";

        if (appointments.length === 0) {
            list.innerHTML += "<p>No appointments saved yet.</p>";
            return;
        }

        appointments.forEach(item => {
            const card = document.createElement("div");
            card.className = "appointment-card";

            card.innerHTML = `
                <h3>${item.doctor}</h3>
                <p>${item.hospital || "Hospital not specified"}</p>
                <p>${item.appointment_date} at ${item.appointment_time}</p>
                <p>${item.reason || "No reason specified"}</p>
            `;

            list.appendChild(card);
        });

    } catch (error) {
        console.error("Could not load appointments:", error);
    }
}
const sampleMessages = [
    {
        sender: "Amma",
        message: "How are you? Please call me when you are free."
    },
    {
        sender: "Roopa",
        message: "Your doctor appointment is scheduled for tomorrow."
    },
    {
        sender: "Friend",
        message: "Don't forget our meeting today."
    }
];

function openReadMessages() {
    const panel = document.getElementById("readMessagesPanel");

    panel.style.display = "block";
    panel.scrollIntoView({ behavior: "smooth" });

    const list = document.getElementById("sampleMessageList");
    list.innerHTML = "<h3>Your Messages</h3>";

    sampleMessages.forEach((item, index) => {
        const card = document.createElement("div");
        card.className = "appointment-card";

        const heading = document.createElement("h3");
        heading.textContent = item.sender;

        const message = document.createElement("p");
        message.textContent = item.message;

        card.append(heading, message);
        list.appendChild(card);
    });
}

async function readAllMessages() {
    const language = window.sahaayaLanguage || "en-IN";

    for (const item of sampleMessages) {
        const message = `${item.sender} says: ${item.message}`;

        await speakResponse(message, language);

        // Small pause between messages
        await new Promise(resolve => setTimeout(resolve, 700));
    }
}


/* =====================================
   11. DAILY CHECK-IN
===================================== */
let activeCheckinId = null;

const CHECKIN_PROMPTS = {
    "en-IN": "Good morning! How are you today? Please tap the button or say you are fine.",
    "hi-IN": "नमस्ते! आप आज कैसे हैं? कृपया बटन दबाएं या बताएं कि आप ठीक हैं।",
    "kn-IN": "ನಮಸ್ಕಾರ! ನೀವು ಇಂದು ಹೇಗಿದ್ದೀರಿ? ದಯವಿಟ್ಟು ಬಟನ್ ಒತ್ತಿ ಅಥವಾ ನೀವು ಚೆನ್ನಾಗಿದ್ದೀರಿ ಎಂದು ಹೇಳಿ.",
    "ta-IN": "வணக்கம்! இன்று நீங்கள் எப்படி இருக்கிறீர்கள்? பொத்தானை அழுத்தவும் அல்லது நலமாக இருப்பதாகச் சொல்லுங்கள்.",
    "te-IN": "నమస్కారం! మీరు ఈ రోజు ఎలా ఉన్నారు? దయచేసి బటన్ నొక్కండి లేదా మీరు బాగున్నారని చెప్పండి."
};

async function pollCheckin() {
    if (activeCheckinId !== null) return;   // already showing one

    try {
        const response = await fetch("/api/checkin/pending");
        const data = await response.json();

        if (!data.pending) return;

        activeCheckinId = data.id;
        document.getElementById("checkinCard").style.display = "block";
        document.getElementById("checkinCard").scrollIntoView({ behavior: "smooth" });

        const language = document.getElementById("language").value || "en-IN";
        speakResponse(CHECKIN_PROMPTS[language] || CHECKIN_PROMPTS["en-IN"], language);

    } catch (error) {
        console.error("Check-in poll error:", error);
    }
}

async function respondToCheckin() {
    if (activeCheckinId === null) return;

    const id = activeCheckinId;
    activeCheckinId = null;
    document.getElementById("checkinCard").style.display = "none";

    try {
        await fetch("/api/checkin/respond", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: id })
        });
    } catch (error) {
        console.error("Check-in respond error:", error);
        activeCheckinId = id;   // retry on next poll
    }
}
