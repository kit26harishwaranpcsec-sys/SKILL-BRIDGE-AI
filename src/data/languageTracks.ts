import type { SkillCategory } from '../types';

export type LanguageId =
  | 'tamil'
  | 'german'
  | 'spanish'
  | 'french'
  | 'japanese'
  | 'korean'
  | 'hindi'
  | 'mandarin'
  | 'arabic'
  | 'portuguese'
  | 'italian'
  | 'russian';

export type ExerciseKind = 'choice' | 'blank' | 'order';

export interface PhraseCard {
  id: string;
  native: string;
  pronunciation: string;
  english: string;
  category: 'Greetings' | 'Essentials' | 'Career & Work' | 'Daily Life';
}

export interface ChoiceExercise {
  id: string;
  kind: 'choice';
  prompt: string;
  phraseNative?: string;
  phrasePronunciation?: string;
  speechText?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface BlankExercise {
  id: string;
  kind: 'blank';
  prompt: string;
  template: string;
  pronunciationHint?: string;
  speechText?: string;
  tokens: string[];
  answer: string;
  explanation: string;
}

export interface OrderExercise {
  id: string;
  kind: 'order';
  prompt: string;
  englishMeaning: string;
  speechText?: string;
  answerTokens: string[];
  distractors?: string[];
  explanation: string;
}

export type LanguageExercise = ChoiceExercise | BlankExercise | OrderExercise;

export interface LanguageLesson {
  id: string;
  unit: string;
  title: string;
  subtitle: string;
  xpReward: number;
  exercises: LanguageExercise[];
}

export interface LanguageTrack {
  id: LanguageId;
  name: string;
  nativeName: string;
  shortCode: string;
  speechLocale: string;
  region: string;
  passportSkillName: string;
  passportCategory: SkillCategory;
  accentHex: string;
  tagline: string;
  phrasebook: PhraseCard[];
  lessons: LanguageLesson[];
}

export const LANGUAGE_TRACKS: LanguageTrack[] = [
  {
    id: 'tamil',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    shortCode: 'TA',
    speechLocale: 'ta-IN',
    region: 'South Asia · Singapore · Malaysia',
    passportSkillName: 'Tamil',
    passportCategory: 'Soft',
    accentHex: '#F97316',
    tagline: 'One of the world’s oldest living classical languages, spoken by 80M+ people.',
    phrasebook: [
      { id: 'ta-p1', native: 'வணக்கம்', pronunciation: 'Vanakkam', english: 'Hello / Greetings', category: 'Greetings' },
      { id: 'ta-p2', native: 'நன்றி', pronunciation: 'Nandri', english: 'Thank you', category: 'Essentials' },
      { id: 'ta-p3', native: 'எப்படி இருக்கிறீர்கள்?', pronunciation: 'Eppadi irukkireergal?', english: 'How are you? (polite)', category: 'Greetings' },
      { id: 'ta-p4', native: 'என் பெயர் ...', pronunciation: 'En peyar ...', english: 'My name is ...', category: 'Career & Work' },
      { id: 'ta-p5', native: 'நான் நலமாக இருக்கிறேன்', pronunciation: 'Naan nalamaaga irukkiren', english: 'I am doing well', category: 'Daily Life' },
      { id: 'ta-p6', native: 'சந்தித்ததில் மகிழ்ச்சி', pronunciation: 'Sandhithadhil magizhchi', english: 'Nice to meet you', category: 'Career & Work' },
    ],
    lessons: [
      {
        id: 'ta-1',
        unit: 'Unit 1 · Greetings',
        title: 'Hello & Polite Words',
        subtitle: 'Vanakkam, Nandri & essentials',
        xpReward: 20,
        exercises: [
          {
            id: 'ta-1-1',
            kind: 'choice',
            prompt: 'What does this Tamil greeting mean?',
            phraseNative: 'வணக்கம்',
            phrasePronunciation: 'Vanakkam',
            speechText: 'வணக்கம்',
            options: ['Goodbye', 'Hello / Greetings', 'Thank you', 'Please'],
            correctIndex: 1,
            explanation: 'வணக்கம் (Vanakkam) is the respectful Tamil greeting used any time of day.',
          },
          {
            id: 'ta-1-2',
            kind: 'blank',
            prompt: 'Complete the word meaning "Thank you".',
            template: '____ (Nandri)',
            speechText: 'நன்றி',
            tokens: ['நன்றி', 'வருக', 'இல்லை', 'ஆம்'],
            answer: 'நன்றி',
            explanation: 'நன்றி (Nandri) expresses gratitude in both casual and formal Tamil.',
          },
          {
            id: 'ta-1-3',
            kind: 'order',
            prompt: 'Build the polite Tamil phrase for "Yes, thank you".',
            englishMeaning: 'Yes, thank you',
            speechText: 'ஆம் நன்றி',
            answerTokens: ['ஆம்', 'நன்றி'],
            distractors: ['இல்லை', 'வணக்கம்'],
            explanation: 'ஆம் (Aam) means "Yes" and நன்றி (Nandri) means "Thank you".',
          },
        ],
      },
      {
        id: 'ta-2',
        unit: 'Unit 1 · Greetings',
        title: 'Introducing Yourself',
        subtitle: 'Ask and share your name',
        xpReward: 25,
        exercises: [
          {
            id: 'ta-2-1',
            kind: 'choice',
            prompt: 'What does "எப்படி இருக்கிறீர்கள்?" mean?',
            phraseNative: 'எப்படி இருக்கிறீர்கள்?',
            phrasePronunciation: 'Eppadi irukkireergal?',
            speechText: 'எப்படி இருக்கிறீர்கள்?',
            options: ['Where are you going?', 'How are you?', 'What time is it?', 'See you tomorrow'],
            correctIndex: 1,
            explanation: 'எப்படி (Eppadi) = how, இருக்கிறீர்கள் (irukkireergal) = are you (respectful).',
          },
          {
            id: 'ta-2-2',
            kind: 'order',
            prompt: 'Arrange the words to say "My name is Alex".',
            englishMeaning: 'My name is Alex',
            speechText: 'என் பெயர் Alex',
            answerTokens: ['என்', 'பெயர்', 'Alex'],
            distractors: ['உங்கள்', 'நன்றி'],
            explanation: 'என் (En) = My, பெயர் (peyar) = name.',
          },
          {
            id: 'ta-2-3',
            kind: 'blank',
            prompt: 'Choose the word meaning "happy / pleasure" in "Nice to meet you".',
            template: 'சந்தித்ததில் ____ (Sandhithadhil magizhchi)',
            speechText: 'சந்தித்ததில் மகிழ்ச்சி',
            tokens: ['மகிழ்ச்சி', 'வணக்கம்', 'தண்ணீர்', 'வீடு'],
            answer: 'மகிழ்ச்சி',
            explanation: 'மகிழ்ச்சி (magizhchi) means happiness or joy.',
          },
        ],
      },
      {
        id: 'ta-3',
        unit: 'Unit 2 · Workplace & Daily Life',
        title: 'Everyday Conversation',
        subtitle: 'Polite replies and common verbs',
        xpReward: 30,
        exercises: [
          {
            id: 'ta-3-1',
            kind: 'choice',
            prompt: 'How do you say "No" in Tamil?',
            options: ['ஆம் (Aam)', 'இல்லை (Illai)', 'நன்றி (Nandri)', 'சரி (Sari)'],
            correctIndex: 1,
            explanation: 'இல்லை (Illai) means "No" or "Not there". சரி (Sari) means "Okay".',
          },
          {
            id: 'ta-3-2',
            kind: 'blank',
            prompt: 'Complete "Please wait a moment".',
            template: 'கொஞ்சம் ____ (Konjam kaathirungal)',
            speechText: 'கொஞ்சம் காத்திருங்கள்',
            tokens: ['காத்திருங்கள்', 'சாப்பிடுங்கள்', 'வருக', 'நன்றி'],
            answer: 'காத்திருங்கள்',
            explanation: 'காத்திருங்கள் (kaathirungal) politely means "please wait".',
          },
          {
            id: 'ta-3-3',
            kind: 'order',
            prompt: 'Say "I am fine" in Tamil.',
            englishMeaning: 'I am doing well',
            speechText: 'நான் நலமாக இருக்கிறேன்',
            answerTokens: ['நான்', 'நலமாக', 'இருக்கிறேன்'],
            distractors: ['நீங்கள்', 'இல்லை'],
            explanation: 'நான் (Naan) = I, நலமாக (nalamaaga) = well, இருக்கிறேன் (irukkiren) = am.',
          },
        ],
      },
    ],
  },
  {
    id: 'german',
    name: 'German',
    nativeName: 'Deutsch',
    shortCode: 'DE',
    speechLocale: 'de-DE',
    region: 'Germany · Austria · Switzerland',
    passportSkillName: 'German',
    passportCategory: 'Soft',
    accentHex: '#EAB308',
    tagline: 'Widely valued across European engineering, research, and global careers.',
    phrasebook: [
      { id: 'de-p1', native: 'Guten Tag', pronunciation: 'GOO-ten tahk', english: 'Good day / Hello', category: 'Greetings' },
      { id: 'de-p2', native: 'Danke schön', pronunciation: 'DAHN-keh shurn', english: 'Thank you very much', category: 'Essentials' },
      { id: 'de-p3', native: 'Wie geht es Ihnen?', pronunciation: 'Vee gayt es EE-nen?', english: 'How are you? (formal)', category: 'Greetings' },
      { id: 'de-p4', native: 'Ich heiße ...', pronunciation: 'Ikh HY-seh ...', english: 'My name is ...', category: 'Career & Work' },
      { id: 'de-p5', native: 'Sprechen Sie Englisch?', pronunciation: 'SHPREH-khen zee ENG-lish?', english: 'Do you speak English?', category: 'Daily Life' },
      { id: 'de-p6', native: 'Freut mich', pronunciation: 'Froyt mikh', english: 'Nice to meet you', category: 'Career & Work' },
    ],
    lessons: [
      {
        id: 'de-1',
        unit: 'Unit 1 · Greetings',
        title: 'Guten Tag & Basics',
        subtitle: 'Formal and casual greetings',
        xpReward: 20,
        exercises: [
          {
            id: 'de-1-1',
            kind: 'choice',
            prompt: 'What does "Guten Morgen" mean?',
            phraseNative: 'Guten Morgen',
            phrasePronunciation: 'GOO-ten MOR-gen',
            speechText: 'Guten Morgen',
            options: ['Good night', 'Good morning', 'Goodbye', 'Excuse me'],
            correctIndex: 1,
            explanation: 'Guten Morgen is used in the morning; Guten Tag works during the day.',
          },
          {
            id: 'de-1-2',
            kind: 'blank',
            prompt: 'Complete "Thank you very much".',
            template: '____ schön!',
            speechText: 'Danke schön',
            tokens: ['Bitte', 'Danke', 'Hallo', 'Nein'],
            answer: 'Danke',
            explanation: 'Danke means thank you; Bitte means please or you’re welcome.',
          },
          {
            id: 'de-1-3',
            kind: 'order',
            prompt: 'Build the formal question "How are you?"',
            englishMeaning: 'How are you? (formal)',
            speechText: 'Wie geht es Ihnen?',
            answerTokens: ['Wie', 'geht', 'es', 'Ihnen?'],
            distractors: ['mir', 'gut'],
            explanation: 'Use "Ihnen" when addressing colleagues or new contacts formally.',
          },
        ],
      },
      {
        id: 'de-2',
        unit: 'Unit 1 · Greetings',
        title: 'Introductions',
        subtitle: 'Introduce yourself politely',
        xpReward: 25,
        exercises: [
          {
            id: 'de-2-1',
            kind: 'order',
            prompt: 'Arrange "My name is Sara" in German.',
            englishMeaning: 'I am called Sara',
            speechText: 'Ich heiße Sara',
            answerTokens: ['Ich', 'heiße', 'Sara'],
            distractors: ['Du', 'sind'],
            explanation: '"Ich heiße ..." literally means "I am called ...".',
          },
          {
            id: 'de-2-2',
            kind: 'blank',
            prompt: 'Fill in the word for "Nice to meet you".',
            template: '____ mich!',
            speechText: 'Freut mich',
            tokens: ['Freut', 'Tschüss', 'Guten', 'Ja'],
            answer: 'Freut',
            explanation: 'Freut mich is short for "Es freut mich, Sie kennenzulernen".',
          },
          {
            id: 'de-2-3',
            kind: 'choice',
            prompt: 'How do you say "Excuse me" in German?',
            phraseNative: 'Entschuldigung',
            phrasePronunciation: 'ent-SHOOL-dee-goong',
            speechText: 'Entschuldigung',
            options: ['See you later', 'Excuse me', 'Good evening', 'Yes, please'],
            correctIndex: 1,
            explanation: 'Use Entschuldigung to get someone’s attention or apologize politely.',
          },
        ],
      },
      {
        id: 'de-3',
        unit: 'Unit 2 · Workplace',
        title: 'At Work & Travel',
        subtitle: 'Everyday phrases for global teams',
        xpReward: 30,
        exercises: [
          {
            id: 'de-3-1',
            kind: 'choice',
            prompt: 'What does "Ich arbeite als Entwickler" mean?',
            phraseNative: 'Ich arbeite als Entwickler',
            phrasePronunciation: 'Ikh AR-by-teh ahls ent-VIK-ler',
            speechText: 'Ich arbeite als Entwickler',
            options: ['I study medicine', 'I work as a developer', 'I live in Berlin', 'I need coffee'],
            correctIndex: 1,
            explanation: 'arbeiten = to work; Entwickler = developer.',
          },
          {
            id: 'de-3-2',
            kind: 'blank',
            prompt: 'Ask politely "Do you speak English?"',
            template: '____ Sie Englisch?',
            speechText: 'Sprechen Sie Englisch?',
            tokens: ['Sprechen', 'Kommen', 'Gehen', 'Trinken'],
            answer: 'Sprechen',
            explanation: 'sprechen = to speak; formal "Sie" takes the verb form "Sprechen".',
          },
          {
            id: 'de-3-3',
            kind: 'order',
            prompt: 'Say "See you tomorrow!"',
            englishMeaning: 'Until tomorrow',
            speechText: 'Bis morgen!',
            answerTokens: ['Bis', 'morgen!'],
            distractors: ['Guten', 'gestern'],
            explanation: '"Bis" means "until", so "Bis morgen" means "See you tomorrow".',
          },
        ],
      },
    ],
  },
  {
    id: 'spanish',
    name: 'Spanish',
    nativeName: 'Español',
    shortCode: 'ES',
    speechLocale: 'es-ES',
    region: 'Spain · Latin America · US',
    passportSkillName: 'Spanish',
    passportCategory: 'Soft',
    accentHex: '#EF4444',
    tagline: 'Spoken across 20+ countries with intuitive phonetic spelling.',
    phrasebook: [
      { id: 'es-p1', native: 'Hola', pronunciation: 'OH-lah', english: 'Hello', category: 'Greetings' },
      { id: 'es-p2', native: 'Muchas gracias', pronunciation: 'MOO-chahs GRAH-syahs', english: 'Thank you very much', category: 'Essentials' },
      { id: 'es-p3', native: '¿Cómo estás?', pronunciation: 'KOH-moh ehs-TAHS?', english: 'How are you?', category: 'Greetings' },
      { id: 'es-p4', native: 'Me llamo ...', pronunciation: 'Meh YAH-moh ...', english: 'My name is ...', category: 'Career & Work' },
      { id: 'es-p5', native: 'Mucho gusto', pronunciation: 'MOO-choh GOOS-toh', english: 'Nice to meet you', category: 'Career & Work' },
    ],
    lessons: [
      {
        id: 'es-1',
        unit: 'Unit 1 · Basics',
        title: 'Greetings & Courtesy',
        subtitle: 'Hola, Gracias & Por favor',
        xpReward: 20,
        exercises: [
          {
            id: 'es-1-1',
            kind: 'choice',
            prompt: 'What does "Buenos días" mean?',
            phraseNative: 'Buenos días',
            phrasePronunciation: 'BWEH-nohs DEE-ahs',
            speechText: 'Buenos días',
            options: ['Good night', 'Good morning', 'See you soon', 'You are welcome'],
            correctIndex: 1,
            explanation: 'Buenos días greets someone in the morning.',
          },
          {
            id: 'es-1-2',
            kind: 'blank',
            prompt: 'Complete "Please" in Spanish.',
            template: 'Un café, por ____.',
            speechText: 'Un café, por favor',
            tokens: ['favor', 'gracias', 'hola', 'nada'],
            answer: 'favor',
            explanation: '"Por favor" means please; "De nada" means you’re welcome.',
          },
          {
            id: 'es-1-3',
            kind: 'order',
            prompt: 'Say "Nice to meet you" in Spanish.',
            englishMeaning: 'Nice to meet you',
            speechText: 'Mucho gusto',
            answerTokens: ['Mucho', 'gusto'],
            distractors: ['Buenas', 'adiós'],
            explanation: 'Mucho gusto literally translates to "much pleasure".',
          },
        ],
      },
      {
        id: 'es-2',
        unit: 'Unit 1 · Conversations',
        title: 'Introducing Yourself',
        subtitle: 'Share your name and ask questions',
        xpReward: 25,
        exercises: [
          {
            id: 'es-2-1',
            kind: 'order',
            prompt: 'Build "My name is Maya".',
            englishMeaning: 'My name is Maya',
            speechText: 'Me llamo Maya',
            answerTokens: ['Me', 'llamo', 'Maya'],
            distractors: ['Te', 'eres'],
            explanation: 'Me llamo literally means "I call myself".',
          },
          {
            id: 'es-2-2',
            kind: 'blank',
            prompt: 'Ask "How are you?" casually.',
            template: '¿Cómo ____?',
            speechText: '¿Cómo estás?',
            tokens: ['estás', 'gracias', 'agua', 'hola'],
            answer: 'estás',
            explanation: 'Use "¿Cómo estás?" with friends and "¿Cómo está?" formally.',
          },
          {
            id: 'es-2-3',
            kind: 'choice',
            prompt: 'Which reply means "You’re welcome"?',
            options: ['De nada', 'Hasta luego', 'Lo siento', 'Buenos días'],
            correctIndex: 0,
            explanation: 'De nada literally means "of nothing".',
          },
        ],
      },
    ],
  },
  {
    id: 'french',
    name: 'French',
    nativeName: 'Français',
    shortCode: 'FR',
    speechLocale: 'fr-FR',
    region: 'France · Canada · Africa · Europe',
    passportSkillName: 'French',
    passportCategory: 'Soft',
    accentHex: '#3B82F6',
    tagline: 'Key language for diplomacy, design, hospitality, and international teams.',
    phrasebook: [
      { id: 'fr-p1', native: 'Bonjour', pronunciation: 'bohn-ZHOOR', english: 'Hello / Good day', category: 'Greetings' },
      { id: 'fr-p2', native: 'Merci beaucoup', pronunciation: 'mehr-SEE boh-KOO', english: 'Thank you very much', category: 'Essentials' },
      { id: 'fr-p3', native: 'Comment allez-vous ?', pronunciation: 'koh-mahn tah-lay VOO?', english: 'How are you? (formal)', category: 'Greetings' },
      { id: 'fr-p4', native: 'Enchanté', pronunciation: 'ahn-shahn-TAY', english: 'Nice to meet you', category: 'Career & Work' },
    ],
    lessons: [
      {
        id: 'fr-1',
        unit: 'Unit 1 · Essentials',
        title: 'Bonjour & Politeness',
        subtitle: 'Everyday greetings in French',
        xpReward: 20,
        exercises: [
          {
            id: 'fr-1-1',
            kind: 'choice',
            prompt: 'What does "Enchanté" mean when meeting someone?',
            phraseNative: 'Enchanté',
            phrasePronunciation: 'ahn-shahn-TAY',
            speechText: 'Enchanté',
            options: ['Excuse me', 'Nice to meet you', 'See you tomorrow', 'Good afternoon'],
            correctIndex: 1,
            explanation: 'Enchanté(e) expresses delight when meeting someone new.',
          },
          {
            id: 'fr-1-2',
            kind: 'blank',
            prompt: 'Complete "Thank you very much".',
            template: 'Merci ____ !',
            speechText: 'Merci beaucoup',
            tokens: ['beaucoup', 'bonjour', 'non', 'oui'],
            answer: 'beaucoup',
            explanation: '"beaucoup" means a lot / very much.',
          },
          {
            id: 'fr-1-3',
            kind: 'order',
            prompt: 'Build "My name is Leo".',
            englishMeaning: 'My name is Leo',
            speechText: 'Je m’appelle Leo',
            answerTokens: ['Je', "m'appelle", 'Leo'],
            distractors: ['Tu', 'merci'],
            explanation: '"Je m’appelle" literally means "I call myself".',
          },
        ],
      },
    ],
  },
  {
    id: 'japanese',
    name: 'Japanese',
    nativeName: '日本語',
    shortCode: 'JA',
    speechLocale: 'ja-JP',
    region: 'Japan',
    passportSkillName: 'Japanese',
    passportCategory: 'Soft',
    accentHex: '#EC4899',
    tagline: 'Rich cultural language opening doors to tech, gaming, and global design.',
    phrasebook: [
      { id: 'ja-p1', native: 'こんにちは', pronunciation: 'Konnichiwa', english: 'Hello / Good afternoon', category: 'Greetings' },
      { id: 'ja-p2', native: 'ありがとうございます', pronunciation: 'Arigatou gozaimasu', english: 'Thank you very much', category: 'Essentials' },
      { id: 'ja-p3', native: 'すみません', pronunciation: 'Sumimasen', english: 'Excuse me / Sorry', category: 'Essentials' },
      { id: 'ja-p4', native: 'よろしくお願いします', pronunciation: 'Yoroshiku onegaishimasu', english: 'Nice to work with you', category: 'Career & Work' },
    ],
    lessons: [
      {
        id: 'ja-1',
        unit: 'Unit 1 · Greetings',
        title: 'Polite Expressions',
        subtitle: 'Konnichiwa & Arigatou',
        xpReward: 20,
        exercises: [
          {
            id: 'ja-1-1',
            kind: 'choice',
            prompt: 'What does "ありがとうございます" mean?',
            phraseNative: 'ありがとうございます',
            phrasePronunciation: 'Arigatou gozaimasu',
            speechText: 'ありがとうございます',
            options: ['Good morning', 'Thank you very much', 'Goodbye', 'Where is the station?'],
            correctIndex: 1,
            explanation: 'Adding "gozaimasu" makes arigatou polite for coworkers and strangers.',
          },
          {
            id: 'ja-1-2',
            kind: 'blank',
            prompt: 'Choose the polite word for "Excuse me / Sorry".',
            template: '____ (Sumimasen)',
            speechText: 'すみません',
            tokens: ['すみません', 'こんにちは', 'はい', 'いいえ'],
            answer: 'すみません',
            explanation: 'すみません (Sumimasen) works for both getting attention and mild apologies.',
          },
          {
            id: 'ja-1-3',
            kind: 'order',
            prompt: 'Build "Hello, thank you".',
            englishMeaning: 'Hello, thank you',
            speechText: 'こんにちは ありがとう',
            answerTokens: ['こんにちは', 'ありがとう'],
            distractors: ['いいえ', 'さようなら'],
            explanation: 'こんにちは (Konnichiwa) = Hello; ありがとう (Arigatou) = Thanks.',
          },
        ],
      },
    ],
  },
  {
    id: 'korean',
    name: 'Korean',
    nativeName: '한국어',
    shortCode: 'KO',
    speechLocale: 'ko-KR',
    region: 'South Korea',
    passportSkillName: 'Korean',
    passportCategory: 'Soft',
    accentHex: '#8B5CF6',
    tagline: 'Logical Hangul alphabet with growing demand across tech and media.',
    phrasebook: [
      { id: 'ko-p1', native: '안녕하세요', pronunciation: 'Annyeonghaseyo', english: 'Hello (polite)', category: 'Greetings' },
      { id: 'ko-p2', native: '감사합니다', pronunciation: 'Gamsahamnida', english: 'Thank you (formal)', category: 'Essentials' },
      { id: 'ko-p3', native: '만나서 반갑습니다', pronunciation: 'Mannaseo bangapseumnida', english: 'Nice to meet you', category: 'Career & Work' },
    ],
    lessons: [
      {
        id: 'ko-1',
        unit: 'Unit 1 · Greetings',
        title: 'Hangul Greetings',
        subtitle: 'Start speaking politely right away',
        xpReward: 20,
        exercises: [
          {
            id: 'ko-1-1',
            kind: 'choice',
            prompt: 'What does "안녕하세요" mean?',
            phraseNative: '안녕하세요',
            phrasePronunciation: 'Annyeonghaseyo',
            speechText: '안녕하세요',
            options: ['Thank you', 'Hello (polite)', 'Excuse me', 'Good night'],
            correctIndex: 1,
            explanation: '안녕하세요 is the standard polite greeting in Korean.',
          },
          {
            id: 'ko-1-2',
            kind: 'blank',
            prompt: 'Pick the formal phrase for "Thank you".',
            template: '____ (Gamsahamnida)',
            speechText: '감사합니다',
            tokens: ['감사합니다', '아니요', '네', '죄송합니다'],
            answer: '감사합니다',
            explanation: '감사합니다 is appropriate in workplaces and with new acquaintances.',
          },
          {
            id: 'ko-1-3',
            kind: 'order',
            prompt: 'Say "Yes, thank you".',
            englishMeaning: 'Yes, thank you',
            speechText: '네 감사합니다',
            answerTokens: ['네', '감사합니다'],
            distractors: ['아니요', '안녕'],
            explanation: '네 (Ne) = Yes; 감사합니다 (Gamsahamnida) = Thank you.',
          },
        ],
      },
    ],
  },
  {
    id: 'hindi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    shortCode: 'HI',
    speechLocale: 'hi-IN',
    region: 'India · Global Diaspora',
    passportSkillName: 'Hindi',
    passportCategory: 'Soft',
    accentHex: '#F59E0B',
    tagline: 'Spoken by 600M+ people across South Asia and thriving tech hubs.',
    phrasebook: [
      { id: 'hi-p1', native: 'नमस्ते', pronunciation: 'Namaste', english: 'Hello / Greetings', category: 'Greetings' },
      { id: 'hi-p2', native: 'धन्यवाद', pronunciation: 'Dhanyavaad', english: 'Thank you', category: 'Essentials' },
      { id: 'hi-p3', native: 'आप कैसे हैं?', pronunciation: 'Aap kaise hain?', english: 'How are you? (polite)', category: 'Greetings' },
      { id: 'hi-p4', native: 'मेरा नाम ... है', pronunciation: 'Mera naam ... hai', english: 'My name is ...', category: 'Career & Work' },
    ],
    lessons: [
      {
        id: 'hi-1',
        unit: 'Unit 1 · Greetings',
        title: 'Namaste & Introductions',
        subtitle: 'Respectful everyday speech',
        xpReward: 20,
        exercises: [
          {
            id: 'hi-1-1',
            kind: 'choice',
            prompt: 'What does "धन्यवाद" mean?',
            phraseNative: 'धन्यवाद',
            phrasePronunciation: 'Dhanyavaad',
            speechText: 'धन्यवाद',
            options: ['Please', 'Thank you', 'Goodbye', 'Sorry'],
            correctIndex: 1,
            explanation: 'धन्यवाद (Dhanyavaad) means thank you formally; शुक्रिया (Shukriya) is also common.',
          },
          {
            id: 'hi-1-2',
            kind: 'order',
            prompt: 'Build "My name is Arjun".',
            englishMeaning: 'My name is Arjun',
            speechText: 'मेरा नाम Arjun है',
            answerTokens: ['मेरा', 'नाम', 'Arjun', 'है'],
            distractors: ['आपका', 'नहीं'],
            explanation: 'मेरा (mera) = my, नाम (naam) = name, है (hai) = is.',
          },
          {
            id: 'hi-1-3',
            kind: 'blank',
            prompt: 'Choose the polite word for "you".',
            template: '____ कैसे हैं? (How are you?)',
            speechText: 'आप कैसे हैं?',
            tokens: ['आप', 'मैं', 'वह', 'नहीं'],
            answer: 'आप',
            explanation: 'आप (Aap) is the respectful form of "you".',
          },
        ],
      },
    ],
  },
  {
    id: 'mandarin',
    name: 'Mandarin',
    nativeName: '中文',
    shortCode: 'ZH',
    speechLocale: 'zh-CN',
    region: 'China · Taiwan · Singapore',
    passportSkillName: 'Mandarin',
    passportCategory: 'Soft',
    accentHex: '#DC2626',
    tagline: 'Most spoken native language worldwide — key for global commerce.',
    phrasebook: [
      { id: 'zh-p1', native: '你好', pronunciation: 'Nǐ hǎo', english: 'Hello', category: 'Greetings' },
      { id: 'zh-p2', native: '谢谢', pronunciation: 'Xièxie', english: 'Thank you', category: 'Essentials' },
      { id: 'zh-p3', native: '请问', pronunciation: 'Qǐngwèn', english: 'Excuse me, may I ask', category: 'Career & Work' },
      { id: 'zh-p4', native: '很高兴认识你', pronunciation: 'Hěn gāoxìng rènshi nǐ', english: 'Nice to meet you', category: 'Career & Work' },
    ],
    lessons: [
      {
        id: 'zh-1',
        unit: 'Unit 1 · Basics',
        title: 'Nǐ hǎo & Tones',
        subtitle: 'Core polite phrases in Mandarin',
        xpReward: 20,
        exercises: [
          {
            id: 'zh-1-1',
            kind: 'choice',
            prompt: 'What does "谢谢" (Xièxie) mean?',
            phraseNative: '谢谢',
            phrasePronunciation: 'Xièxie',
            speechText: '谢谢',
            options: ['Hello', 'Thank you', 'Goodbye', 'Excuse me'],
            correctIndex: 1,
            explanation: '谢谢 means thank you; respond with 不客气 (Bù kèqi) for "you’re welcome".',
          },
          {
            id: 'zh-1-2',
            kind: 'order',
            prompt: 'Say "Hello" in Mandarin.',
            englishMeaning: 'Hello',
            speechText: '你好',
            answerTokens: ['你', '好'],
            distractors: ['不', '再见'],
            explanation: '你 (nǐ) = you, 好 (hǎo) = good.',
          },
          {
            id: 'zh-1-3',
            kind: 'blank',
            prompt: 'Pick the word for "Goodbye".',
            template: '____ (Zàijiàn)',
            speechText: '再见',
            tokens: ['再见', '你好', '谢谢', '对不起'],
            answer: '再见',
            explanation: '再见 (Zàijiàn) literally means "see again".',
          },
        ],
      },
    ],
  },
  {
    id: 'arabic',
    name: 'Arabic',
    nativeName: 'العربية',
    shortCode: 'AR',
    speechLocale: 'ar-SA',
    region: 'Middle East · North Africa',
    passportSkillName: 'Arabic',
    passportCategory: 'Soft',
    accentHex: '#10B981',
    tagline: 'Official language of 20+ nations with rich business and cultural reach.',
    phrasebook: [
      { id: 'ar-p1', native: 'مرحباً', pronunciation: 'Marhaban', english: 'Hello', category: 'Greetings' },
      { id: 'ar-p2', native: 'شكراً', pronunciation: 'Shukran', english: 'Thank you', category: 'Essentials' },
      { id: 'ar-p3', native: 'كيف حالك؟', pronunciation: 'Kayfa haluk?', english: 'How are you?', category: 'Greetings' },
      { id: 'ar-p4', native: 'تشرفنا', pronunciation: 'Tasharrafna', english: 'Nice to meet you', category: 'Career & Work' },
    ],
    lessons: [
      {
        id: 'ar-1',
        unit: 'Unit 1 · Greetings',
        title: 'Marhaban & Shukran',
        subtitle: 'Warm everyday greetings',
        xpReward: 20,
        exercises: [
          {
            id: 'ar-1-1',
            kind: 'choice',
            prompt: 'What does "شكراً" (Shukran) mean?',
            phraseNative: 'شكراً',
            phrasePronunciation: 'Shukran',
            speechText: 'شكراً',
            options: ['Hello', 'Thank you', 'No', 'Goodbye'],
            correctIndex: 1,
            explanation: 'شكراً means thank you; reply with عفواً (Afwan) for "you’re welcome".',
          },
          {
            id: 'ar-1-2',
            kind: 'blank',
            prompt: 'Choose the word meaning "Hello".',
            template: '____ (Marhaban)',
            speechText: 'مرحباً',
            tokens: ['مرحباً', 'شكراً', 'لا', 'نعم'],
            answer: 'مرحباً',
            explanation: 'مرحباً is a friendly greeting understood across Arabic-speaking regions.',
          },
          {
            id: 'ar-1-3',
            kind: 'order',
            prompt: 'Build "Yes, thank you".',
            englishMeaning: 'Yes, thank you',
            speechText: 'نعم شكراً',
            answerTokens: ['نعم', 'شكراً'],
            distractors: ['لا', 'مرحباً'],
            explanation: 'نعم (Na’am) = Yes; شكراً (Shukran) = Thank you.',
          },
        ],
      },
    ],
  },
  {
    id: 'portuguese',
    name: 'Portuguese',
    nativeName: 'Português',
    shortCode: 'PT',
    speechLocale: 'pt-BR',
    region: 'Brazil · Portugal · Africa',
    passportSkillName: 'Portuguese',
    passportCategory: 'Soft',
    accentHex: '#16A34A',
    tagline: 'Vibrant global language across Latin America and Europe.',
    phrasebook: [
      { id: 'pt-p1', native: 'Olá', pronunciation: 'oh-LAH', english: 'Hello', category: 'Greetings' },
      { id: 'pt-p2', native: 'Obrigado / Obrigada', pronunciation: 'oh-bree-GAH-doo', english: 'Thank you', category: 'Essentials' },
      { id: 'pt-p3', native: 'Tudo bem?', pronunciation: 'TOO-doo baym?', english: 'All good? / How are you?', category: 'Greetings' },
    ],
    lessons: [
      {
        id: 'pt-1',
        unit: 'Unit 1 · Basics',
        title: 'Olá & Tudo bem',
        subtitle: 'Warm Brazilian & European phrases',
        xpReward: 20,
        exercises: [
          {
            id: 'pt-1-1',
            kind: 'choice',
            prompt: 'What does "Tudo bem?" mean?',
            phraseNative: 'Tudo bem?',
            phrasePronunciation: 'TOO-doo baym?',
            speechText: 'Tudo bem?',
            options: ['Where are you from?', 'How are you? / All good?', 'Good night', 'Thank you'],
            correctIndex: 1,
            explanation: 'You can both ask and answer "Tudo bem!" in friendly Portuguese.',
          },
          {
            id: 'pt-1-2',
            kind: 'order',
            prompt: 'Say "Good morning" in Portuguese.',
            englishMeaning: 'Good morning',
            speechText: 'Bom dia',
            answerTokens: ['Bom', 'dia'],
            distractors: ['Boa', 'noite'],
            explanation: '"Bom dia" is used before noon; "Boa tarde" in the afternoon.',
          },
          {
            id: 'pt-1-3',
            kind: 'blank',
            prompt: 'Complete "Thank you very much".',
            template: 'Muito ____ !',
            speechText: 'Muito obrigado',
            tokens: ['obrigado', 'olá', 'tchau', 'sim'],
            answer: 'obrigado',
            explanation: 'Speakers commonly say "obrigado" (m) or "obrigada" (f).',
          },
        ],
      },
    ],
  },
  {
    id: 'italian',
    name: 'Italian',
    nativeName: 'Italiano',
    shortCode: 'IT',
    speechLocale: 'it-IT',
    region: 'Italy · Switzerland',
    passportSkillName: 'Italian',
    passportCategory: 'Soft',
    accentHex: '#0EA5E9',
    tagline: 'Expressive language of design, architecture, art, and travel.',
    phrasebook: [
      { id: 'it-p1', native: 'Ciao', pronunciation: 'CHOW', english: 'Hi / Bye (casual)', category: 'Greetings' },
      { id: 'it-p2', native: 'Grazie', pronunciation: 'GRAH-tsyeh', english: 'Thank you', category: 'Essentials' },
      { id: 'it-p3', native: 'Piacere', pronunciation: 'pyah-CHEH-reh', english: 'Nice to meet you', category: 'Career & Work' },
    ],
    lessons: [
      {
        id: 'it-1',
        unit: 'Unit 1 · Basics',
        title: 'Ciao & Buongiorno',
        subtitle: 'Speak warmly in Italian',
        xpReward: 20,
        exercises: [
          {
            id: 'it-1-1',
            kind: 'choice',
            prompt: 'Which greeting is more polite in a business meeting?',
            options: ['Buongiorno', 'Ciao amico', 'Arrivederci', 'No'],
            correctIndex: 0,
            explanation: 'Buongiorno ("good day") works politely in professional contexts.',
          },
          {
            id: 'it-1-2',
            kind: 'blank',
            prompt: 'Complete "Please" in Italian.',
            template: 'Un caffè, per ____.',
            speechText: 'Un caffè, per favore',
            tokens: ['favore', 'grazie', 'ciao', 'prego'],
            answer: 'favore',
            explanation: 'Per favore = please; Prego = you’re welcome.',
          },
          {
            id: 'it-1-3',
            kind: 'order',
            prompt: 'Say "Thank you very much".',
            englishMeaning: 'Thank you very much',
            speechText: 'Grazie mille',
            answerTokens: ['Grazie', 'mille'],
            distractors: ['Buona', 'sera'],
            explanation: 'Grazie mille literally means "a thousand thanks".',
          },
        ],
      },
    ],
  },
  {
    id: 'russian',
    name: 'Russian',
    nativeName: 'Русский',
    shortCode: 'RU',
    speechLocale: 'ru-RU',
    region: 'Eastern Europe · Central Asia',
    passportSkillName: 'Russian',
    passportCategory: 'Soft',
    accentHex: '#6366F1',
    tagline: 'Major scientific and international language using the Cyrillic script.',
    phrasebook: [
      { id: 'ru-p1', native: 'Привет', pronunciation: 'Privet', english: 'Hi (casual)', category: 'Greetings' },
      { id: 'ru-p2', native: 'Спасибо', pronunciation: 'Spasibo', english: 'Thank you', category: 'Essentials' },
      { id: 'ru-p3', native: 'Здравствуйте', pronunciation: 'Zdravstvuyte', english: 'Hello (formal)', category: 'Greetings' },
    ],
    lessons: [
      {
        id: 'ru-1',
        unit: 'Unit 1 · Greetings',
        title: 'Privet & Spasibo',
        subtitle: 'Essential Cyrillic greetings',
        xpReward: 20,
        exercises: [
          {
            id: 'ru-1-1',
            kind: 'choice',
            prompt: 'What does "Спасибо" (Spasibo) mean?',
            phraseNative: 'Спасибо',
            phrasePronunciation: 'Spasibo',
            speechText: 'Спасибо',
            options: ['Hello', 'Thank you', 'Goodbye', 'Please'],
            correctIndex: 1,
            explanation: 'Спасибо means thank you; reply with Пожалуйста (Pozhaluysta) for "you’re welcome".',
          },
          {
            id: 'ru-1-2',
            kind: 'blank',
            prompt: 'Choose the casual word for "Hi".',
            template: '____ (Privet)',
            speechText: 'Привет',
            tokens: ['Привет', 'Спасибо', 'Нет', 'Да'],
            answer: 'Привет',
            explanation: 'Use Привет with peers and Здравствуйте in formal settings.',
          },
          {
            id: 'ru-1-3',
            kind: 'order',
            prompt: 'Build "Yes, thank you".',
            englishMeaning: 'Yes, thank you',
            speechText: 'Да спасибо',
            answerTokens: ['Да', 'спасибо'],
            distractors: ['Нет', 'привет'],
            explanation: 'Да (Da) = Yes; спасибо (spasibo) = thank you.',
          },
        ],
      },
    ],
  },
];

export function getLanguageTrack(id: LanguageId): LanguageTrack {
  return LANGUAGE_TRACKS.find((l) => l.id === id) ?? LANGUAGE_TRACKS[0];
}
