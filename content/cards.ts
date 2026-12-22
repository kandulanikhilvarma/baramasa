export const cardLangs = ["en", "te", "hi", "ta", "bn", "kn"] as const;
export type CardLang = (typeof cardLangs)[number];
export const cardLangNames: Record<CardLang, string> = { en: "English", te: "తెలుగు", hi: "हिन्दी", ta: "தமிழ்", bn: "বাংলা", kn: "ಕನ್ನಡ" };
export const occasions = ["festival", "birthday", "missing", "thanks"] as const;
export type Occasion = (typeof occasions)[number];
export const occasionNames: Record<"en" | "te" | "hi", Record<Occasion, string>> = {
  en: { festival: "Festival", birthday: "Birthday", missing: "Missing you", thanks: "Thank you" },
  te: { festival: "పండుగ", birthday: "పుట్టినరోజు", missing: "గుర్తొస్తున్నారు", thanks: "కృతజ్ఞతలు" },
  hi: { festival: "त्योहार", birthday: "जन्मदिन", missing: "याद आ रही है", thanks: "धन्यवाद" },
};
/** Starting words. The sender can change every letter. */
export const cards: Record<CardLang, Record<Occasion, string>> = {
  en: { festival: "Happy festival. Eat the first one before you call me.", birthday: "Happy birthday. This was cooked for you this week.", missing: "It tastes like home. Come soon.", thanks: "Thank you. I could not have done it without you." },
  te: { festival: "పండుగ శుభాకాంక్షలు. ముందు ఒకటి తిని, తర్వాత ఫోన్ చేయండి.", birthday: "పుట్టినరోజు శుభాకాంక్షలు. ఇది మీ కోసమే ఈ వారం వండారు.", missing: "ఇంటి రుచి పంపుతున్నాను. త్వరగా కలుద్దాం.", thanks: "ధన్యవాదాలు. మీరు లేకపోతే ఇది జరిగేది కాదు." },
  hi: { festival: "त्योहार की शुभकामनाएँ। पहले एक खाइए, फिर फ़ोन कीजिए।", birthday: "जन्मदिन मुबारक। यह इसी हफ़्ते आपके लिए बना है।", missing: "घर का स्वाद आपके लिए। जल्दी मिलते हैं।", thanks: "धन्यवाद। आपके बिना यह नहीं हो पाता।" },
  ta: { festival: "பண்டிகை வாழ்த்துகள். முதலில் ஒன்று சாப்பிடுங்கள், பிறகு அழையுங்கள்.", birthday: "பிறந்தநாள் வாழ்த்துகள். இது இந்த வாரம் உங்களுக்காகச் செய்தது.", missing: "வீட்டுச் சுவையை அனுப்புகிறேன். விரைவில் சந்திப்போம்.", thanks: "மிக்க நன்றி." },
  bn: { festival: "উৎসবের শুভেচ্ছা। আগে একটা খাও, তারপর ফোন কোরো।", birthday: "শুভ জন্মদিন। এটা এই সপ্তাহেই তোমার জন্য বানানো।", missing: "বাড়ির স্বাদ পাঠালাম। তাড়াতাড়ি দেখা হবে।", thanks: "অনেক ধন্যবাদ।" },
  kn: { festival: "ಹಬ್ಬದ ಶುಭಾಶಯಗಳು. ಮೊದಲು ಒಂದು ತಿನ್ನಿ, ಆಮೇಲೆ ಫೋನ್ ಮಾಡಿ.", birthday: "ಹುಟ್ಟುಹಬ್ಬದ ಶುಭಾಶಯಗಳು. ಇದು ಈ ವಾರ ನಿಮಗಾಗಿ ಮಾಡಿದ್ದು.", missing: "ಮನೆಯ ರುಚಿ ಕಳಿಸುತ್ತಿದ್ದೇನೆ. ಬೇಗ ಸಿಗೋಣ.", thanks: "ತುಂಬಾ ಧನ್ಯವಾದಗಳು." },
};
