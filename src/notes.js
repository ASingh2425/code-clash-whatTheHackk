// Checked facts about real features, each with the page it came from.
// The AI may state how a real feature works only from this list.
// Everything else it says about a new button is marked as a guess.
export const NOTES = [
  {
    match: /^voice chat$/i,
    fact: 'A WhatsApp group voice chat is live audio inside a group. Starting one does not ring anyone. People can join and leave when they like.',
    say: {
      hi: 'WhatsApp में “Voice chat” का मतलब है पूरे ग्रुप से सीधी बातचीत। इसे दबाने पर लोग आपको सुन सकते हैं। ज़रूरत न हो तो छोड़ दीजिए।',
      en: 'On WhatsApp, “Voice chat” means talking live with the whole group. If you press it, people may hear you. If you do not need it, leave it alone.',
    },
    title: 'WhatsApp Blog: voice chat for groups of all sizes',
    url: 'https://blog.whatsapp.com/voice-chat-on-whatsapp-audio-hangouts-for-groups-of-all-sizes',
  },
];

export const noteFor = (label) => NOTES.find((n) => n.match.test((label || '').trim())) || null;
