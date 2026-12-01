import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const STORY_GENERATION_AXES = {
  category: [
    'Bible character story',
    'Bible event story',
    'lesser-known Bible story',
    'Bible parable',
    'Bible miracle',
    'Bible animal story',
    'Bible friendship story',
    'Bible family story',
    'Bible story about a child',
    'Bible faith story',
  ],
  characterLens: [
    'a child who notices a need',
    'a faithful woman',
    'a young leader learning courage',
    'an overlooked helper',
    'a traveler far from home',
    'a person learning to trust God',
    'a family facing a difficult choice',
    'an animal involved in a Bible event',
    'a person who chooses to make peace',
    'a community working together',
  ],
  supportingRole: [
    'a sibling or relative',
    'a loyal friend',
    'a patient teacher',
    'a neighbor in need',
    'a messenger',
    'a member of the community',
    'a young child',
    'a person who first disagrees',
  ],
  setting: [
    'a village well',
    'a harvest field',
    'a quiet lakeshore',
    'a family courtyard',
    'a mountain path',
    'a palace garden',
    'a desert campsite',
    'a busy town gate',
    'a shepherd’s hillside',
    'a boat during changing weather',
  ],
  conflict: [
    'a promise is difficult to keep',
    'someone feels left out',
    'a small resource must be shared',
    'fear makes a wise choice difficult',
    'a misunderstanding separates friends',
    'a family must decide how to help',
    'a community faces an unexpected need',
    'someone must admit a mistake',
    'a long wait tests patience',
    'an overlooked person has an important role',
  ],
  moralFocus: [
    'courage',
    'forgiveness',
    'patience',
    'honesty',
    'kindness to strangers',
    'faithfulness',
    'generosity',
    'humility',
    'hope during difficulty',
    'working together',
    'compassion for the vulnerable',
    'keeping a promise',
  ],
  structure: [
    'begin with a quiet mystery and reveal its meaning',
    'follow a character’s journey from worry to trust',
    'show two contrasting choices and their consequences',
    'build toward a surprising act of kindness',
    'tell the story through a child’s observations',
    'begin near the ending, then reveal how it happened',
    'use a repeated object as a symbol through the scenes',
    'show a small choice growing into community change',
  ],
  ending: [
    'reconciliation between people',
    'a shared celebration',
    'a new understanding in the family',
    'a peaceful return home',
    'a promise remembered by the community',
    'a child passing the lesson to a friend',
    'a humble act that inspires others',
    'a quiet moment of gratitude',
  ],
} as const;

function chooseRandom<T>(items: readonly T[]): T {
  return items[crypto.randomInt(items.length)];
}

function normalizeStoryText(value: string): string {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function normalizeStoryIdentity(value: string): string {
  return normalizeStoryText(value).replace(/\s+/g, '');
}

function areSimilarMoralLessons(left: string, right: string): boolean {
  const stopWords = new Set([
    'and', 'are', 'can', 'for', 'from', 'have', 'in', 'is', 'it', 'of',
    'our', 'that', 'the', 'their', 'them', 'they', 'this', 'to', 'we',
    'what', 'when', 'with', 'you', 'your',
  ]);
  const words = (value: string) =>
    normalizeStoryText(value)
      .split(/\s+/)
      .filter((word) => word.length > 2 && !stopWords.has(word))
      .map((word) =>
        /^[a-z]+$/.test(word)
          ? word.replace(/(ies|ing|ed|es|s)$/, (ending) =>
              ending === 'ies' ? 'y' : ''
            )
          : word
      );
  const leftWords = new Set(words(left));
  const rightWords = new Set(words(right));
  if (!leftWords.size || !rightWords.size) return false;
  const sharedWords = [...leftWords].filter((word) =>
    [...rightWords].some(
      (other) =>
        word === other ||
        (word.length >= 4 &&
          other.length >= 4 &&
          word.slice(0, 4) === other.slice(0, 4))
    )
  ).length;
  return sharedWords / (leftWords.size + rightWords.size - sharedWords) >= 0.6;
}

interface StoryHistoryRecord {
  title: string;
  storyCategory: string;
  bibleReference: string;
  moralLesson: string;
  plotSummary: string;
  variationKey?: string;
}

function parseStoryGenerationHistory(value: unknown): StoryHistoryRecord[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-1000).flatMap((entry: unknown) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      return [];
    }
    const record = entry as Record<string, unknown>;
    if (typeof record.title !== 'string' || !record.title.trim()) return [];
    return [{
      title: record.title.slice(0, 120),
      storyCategory:
        typeof record.storyCategory === 'string'
          ? record.storyCategory.slice(0, 80)
          : 'Bible story',
      bibleReference:
        typeof record.bibleReference === 'string'
          ? record.bibleReference.slice(0, 100)
          : '',
      moralLesson:
        typeof record.moralLesson === 'string'
          ? record.moralLesson.slice(0, 240)
          : '',
      plotSummary:
        typeof record.plotSummary === 'string'
          ? record.plotSummary.slice(0, 240)
          : '',
      variationKey:
        typeof record.variationKey === 'string'
          ? record.variationKey.slice(0, 240)
          : undefined,
    }];
  });
}

const LOCAL_STORY_CHARACTERS = [
  { id: 'mara', name: 'Mara', tamilName: 'மரா', role: 'a young weaver', tamilRole: 'இளம் நெசவாளர்', kind: 'girl' },
  { id: 'eli', name: 'Eli', tamilName: 'ஏலி', role: 'a young shepherd', tamilRole: 'இளம் மேய்ப்பவன்', kind: 'boy' },
  { id: 'talia', name: 'Talia', tamilName: 'தாலியா', role: 'a curious child', tamilRole: 'ஆர்வமுள்ள குழந்தை', kind: 'girl' },
  { id: 'joel', name: 'Joel', tamilName: 'யோவேல்', role: 'a patient helper', tamilRole: 'பொறுமையான உதவியாளர்', kind: 'boy' },
  { id: 'naomi', name: 'Naomi', tamilName: 'நவோமி', role: 'a caring older sister', tamilRole: 'அக்கறையுள்ள மூத்த சகோதரி', kind: 'girl' },
  { id: 'micah', name: 'Micah', tamilName: 'மீகா', role: 'a young gardener', tamilRole: 'இளம் தோட்டக்காரன்', kind: 'boy' },
  { id: 'leah', name: 'Leah', tamilName: 'லேயாள்', role: 'a thoughtful student', tamilRole: 'சிந்தனையுள்ள மாணவி', kind: 'girl' },
  { id: 'asher', name: 'Asher', tamilName: 'ஆசேர்', role: 'a kind young neighbor', tamilRole: 'அன்பான இளம் அண்டைவீட்டுக்காரன்', kind: 'boy' },
] as const;

const LOCAL_STORY_SETTINGS = [
  { id: 'well', name: 'the village well', tamilName: 'கிராமக் கிணறு', environment: 'village' },
  { id: 'grove', name: 'the olive grove', tamilName: 'ஒலிவத் தோப்பு', environment: 'garden' },
  { id: 'shore', name: 'the quiet lakeshore', tamilName: 'அமைதியான ஏரிக்கரை', environment: 'waterfront' },
  { id: 'market', name: 'the town market', tamilName: 'ஊர்ச் சந்தை', environment: 'village' },
  { id: 'hill', name: 'the hillside path', tamilName: 'மலைச்சரிவுப் பாதை', environment: 'hilltop' },
  { id: 'courtyard', name: 'a family courtyard', tamilName: 'ஒரு குடும்ப முற்றம்', environment: 'village' },
  { id: 'garden', name: 'the terraced garden', tamilName: 'படிக்கட்டு தோட்டம்', environment: 'garden' },
  { id: 'field', name: 'the harvest field', tamilName: 'அறுவடை வயல்', environment: 'meadow' },
  { id: 'road', name: 'the road outside town', tamilName: 'ஊருக்கு வெளியேயுள்ள பாதை', environment: 'desert_oasis' },
  { id: 'harbor', name: 'the fishing harbor', tamilName: 'மீன்பிடித் துறைமுகம்', environment: 'waterfront' },
] as const;

const LOCAL_STORY_CHALLENGES = [
  { id: 'seeds', title: 'the Shared Seeds', tamilTitle: 'பகிர்ந்த விதைகள்', problem: 'a family discovered that the seed basket for the next planting had been damaged by the rain', tamilProblem: 'மழையால் அடுத்த விதைப்புக்காக வைத்திருந்த விதைக் கூடை சேதமடைந்ததை ஒரு குடும்பம் கண்டது', solution: 'neighbors gathered a small handful of seeds each and planted the field together', tamilSolution: 'அண்டை வீட்டார் ஒவ்வொருவரும் கொஞ்சம் விதைகளைத் தந்து ஒன்றாக வயலில் விதைத்தார்கள்' },
  { id: 'traveler', title: 'the Tired Traveler', tamilTitle: 'களைத்த பயணி', problem: 'a traveler arrived late, tired and unsure where to find shelter before nightfall', tamilProblem: 'இரவு வருவதற்குள் தங்குமிடம் எங்கே கிடைக்கும் என்று தெரியாமல் ஒரு பயணி களைப்புடன் வந்தார்', solution: 'the neighbors shared a meal, offered a safe place to rest, and showed the traveler the right road', tamilSolution: 'அண்டை வீட்டார் உணவைப் பகிர்ந்து, ஓய்வெடுக்க பாதுகாப்பான இடமளித்து, சரியான வழியையும் காட்டினார்கள்' },
  { id: 'new-child', title: 'the New Friend', tamilTitle: 'புதிய நண்பன்', problem: 'a new child was left out when the village children chose teams for their work and games', tamilProblem: 'வேலையிலும் விளையாட்டிலும் குழுக்களைத் தேர்ந்தெடுத்தபோது ஒரு புதிய குழந்தை தனியாக விடப்பட்டது', solution: 'the children made room, listened to the newcomer, and found a task everyone could enjoy', tamilSolution: 'குழந்தைகள் புதியவருக்கு இடமளித்து, அவரைக் கவனமாகக் கேட்டு, எல்லோரும் சேர்ந்து செய்யும் வேலையைக் கண்டுபிடித்தார்கள்' },
  { id: 'broken-rope', title: 'the Broken Well Rope', tamilTitle: 'அறுந்த கிணற்றுக் கயிறு', problem: 'the rope at the shared well snapped just as several families needed water for the day', tamilProblem: 'பல குடும்பங்களுக்கு தண்ணீர் தேவைப்பட்ட நேரத்தில் பொதுக் கிணற்றின் கயிறு அறுந்தது', solution: 'each neighbor brought a useful tool, and together they repaired the well before evening', tamilSolution: 'ஒவ்வொரு அண்டை வீட்டாரும் தேவையான கருவியைக் கொண்டு வந்து மாலைக்குள் கிணற்றைச் சரிசெய்தார்கள்' },
  { id: 'harvest', title: 'the Fair Harvest', tamilTitle: 'நியாயமான அறுவடை', problem: 'two families disagreed about how to share the fruit gathered from a tree they both cared for', tamilProblem: 'இரு குடும்பங்களும் பராமரித்த மரத்தின் பழங்களை எப்படிப் பகிர்வது என்று அவர்கள் கருத்து வேறுபட்டார்கள்', solution: 'they listened to one another and agreed to divide the fruit fairly and save some for others', tamilSolution: 'ஒருவரை ஒருவர் கேட்டு, பழங்களை நியாயமாகப் பகிர்ந்து, மற்றவர்களுக்காகவும் சிலவற்றைச் சேமிக்க ஒப்புக்கொண்டார்கள்' },
  { id: 'lost-lamb', title: 'the Wandering Lamb', tamilTitle: 'வழிதவறிய ஆட்டுக்குட்டி', problem: 'a small lamb wandered away from its flock while the shepherd was helping a neighbor', tamilProblem: 'மேய்ப்பன் அண்டை வீட்டாருக்கு உதவிக்கொண்டிருந்தபோது ஒரு சிறிய ஆட்டுக்குட்டி மந்தையிலிருந்து விலகிச் சென்றது', solution: 'the children searched carefully as a group and guided the lamb gently back to its mother', tamilSolution: 'குழந்தைகள் ஒன்றாகக் கவனமாகத் தேடி, ஆட்டுக்குட்டியை மெதுவாக அதன் தாயிடம் அழைத்துச் சென்றார்கள்' },
  { id: 'promise', title: 'the Kept Promise', tamilTitle: 'காப்பாற்றிய வாக்குறுதி', problem: 'a promise to deliver an important message became difficult to keep when a storm blocked the path', tamilProblem: 'புயலால் பாதை மூடப்பட்டபோது முக்கியமான செய்தியைக் கொண்டு சேர்ப்பதாகக் கொடுத்த வாக்குறுதியைக் காப்பது கடினமானது', solution: 'a friend joined the journey, and they found a safe way to deliver the message together', tamilSolution: 'ஒரு நண்பர் பயணத்தில் இணைந்தார்; இருவரும் பாதுகாப்பான வழியைக் கண்டுபிடித்து செய்தியைச் சேர்த்தார்கள்' },
  { id: 'neighbor-meal', title: 'the Shared Supper', tamilTitle: 'பகிர்ந்த இரவு உணவு', problem: 'a neighbor became unwell and could not prepare food for the family before the evening meal', tamilProblem: 'ஒரு அண்டை வீட்டார் உடல்நலமின்றி மாலை உணவைத் தயாரிக்க முடியாமல் இருந்தார்', solution: 'several households each brought a little food, making a warm meal for the whole family', tamilSolution: 'பல வீடுகள் கொஞ்சம் கொஞ்சமாக உணவு கொண்டு வந்து அந்தக் குடும்பத்திற்குச் சூடான உணவைத் தயாரித்தன' },
  { id: 'dark-path', title: 'the Lantern on the Path', tamilTitle: 'பாதையில் ஏற்றிய விளக்கு', problem: 'the evening grew dark before younger children had returned safely from a nearby field', tamilProblem: 'அருகிலிருந்த வயலிலிருந்து சிறு குழந்தைகள் பாதுகாப்பாகத் திரும்புவதற்கு முன்பே மாலை இருண்டது', solution: 'the older children lit lanterns and walked together to bring everyone home safely', tamilSolution: 'மூத்த குழந்தைகள் விளக்குகளை ஏற்றி ஒன்றாகச் சென்று அனைவரையும் பாதுகாப்பாக வீட்டிற்கு அழைத்து வந்தார்கள்' },
  { id: 'missing-tool', title: 'the Missing Tool', tamilTitle: 'காணாமற்போன கருவி', problem: 'the one tool needed to finish a shared repair could not be found before the workday ended', tamilProblem: 'ஒன்றாகச் செய்த பழுதுபார்ப்பை முடிக்கத் தேவையான ஒரே கருவி வேலைநாள் முடிவதற்குள் கிடைக்கவில்லை', solution: 'the neighbors shared their skills, made a safe temporary repair, and searched again together at dawn', tamilSolution: 'அண்டை வீட்டார் தங்கள் திறமைகளைப் பகிர்ந்து பாதுகாப்பான தற்காலிகச் சரிசெய்தலைச் செய்து விடியற்காலையில் மீண்டும் தேடினார்கள்' },
] as const;

const LOCAL_STORY_LESSONS = [
  { id: 'kindness', reference: 'Luke 6:31', en: 'Kindness grows when we treat others with the care we hope to receive.', ta: 'நாம் பெற விரும்பும் அக்கறையை மற்றவர்களுக்குக் காட்டும்போது அன்பு வளர்கிறது.' },
  { id: 'patience', reference: 'Psalm 27:14', en: 'Patience gives us courage to keep doing what is right while we wait.', ta: 'காத்திருக்கும்போதும் சரியானதைத் தொடர்ந்து செய்ய பொறுமை நமக்குத் தைரியம் தருகிறது.' },
  { id: 'honesty', reference: 'Proverbs 12:22', en: 'Honest words help neighbors trust one another and work in peace.', ta: 'உண்மையான வார்த்தைகள் அண்டை வீட்டார் ஒருவரை ஒருவர் நம்பி அமைதியாகச் செயல்பட உதவுகின்றன.' },
  { id: 'forgiveness', reference: 'Ephesians 4:32', en: 'Forgiveness can open a path back to friendship after a mistake.', ta: 'தவறு நடந்த பிறகு மன்னிப்பு மீண்டும் நட்புக்கான வழியைத் திறக்கிறது.' },
  { id: 'generosity', reference: '2 Corinthians 9:7', en: 'A willing heart can make even a small gift a blessing to others.', ta: 'மனமுவந்து கொடுக்கும் சிறிய பரிசும் மற்றவர்களுக்கு ஆசீர்வாதமாக மாறும்.' },
  { id: 'courage', reference: 'Joshua 1:9', en: 'Courage helps us choose what is good even when we feel afraid.', ta: 'பயம் இருந்தாலும் நல்லதைத் தேர்ந்தெடுக்க தைரியம் நமக்கு உதவுகிறது.' },
  { id: 'compassion', reference: 'Proverbs 19:17', en: 'Noticing another person’s need is the first step toward compassionate help.', ta: 'மற்றவரின் தேவையைக் கவனிப்பதே இரக்கத்துடன் உதவுவதற்கான முதல் படி.' },
  { id: 'cooperation', reference: 'Ecclesiastes 4:9-10', en: 'People can do more good when they work together and lift one another up.', ta: 'ஒன்றாகச் செயல்பட்டு ஒருவரை ஒருவர் தாங்கும்போது மக்கள் அதிக நன்மை செய்ய முடியும்.' },
  { id: 'hospitality', reference: 'Hebrews 13:2', en: 'Welcoming a stranger can turn a lonely journey into a moment of friendship.', ta: 'அந்நியரை அன்புடன் வரவேற்பது தனிமையான பயணத்தை நட்பின் தருணமாக மாற்றும்.' },
  { id: 'faithfulness', reference: 'Luke 16:10', en: 'Being faithful in a small responsibility prepares us to serve in bigger ways.', ta: 'சிறிய பொறுப்பில் உண்மையுடன் இருப்பது பெரிய சேவைக்குத் தயாராக்குகிறது.' },
  { id: 'hope', reference: 'Romans 12:12', en: 'Hope helps a family keep going and encourage one another through difficulty.', ta: 'நம்பிக்கை கஷ்டமான நேரத்திலும் குடும்பம் தொடர்ந்து முயன்று ஒருவரை ஒருவர் ஊக்குவிக்க உதவுகிறது.' },
  { id: 'peace', reference: 'Matthew 5:9', en: 'Peacemakers listen carefully and help people find a fair way forward.', ta: 'சமாதானம் செய்பவர்கள் கவனமாகக் கேட்டு நியாயமான வழியைக் கண்டுபிடிக்க உதவுகிறார்கள்.' },
] as const;

const LOCAL_STORY_APPLICATIONS = [
  { en: 'especially when someone feels forgotten.', ta: 'குறிப்பாக ஒருவர் மறக்கப்பட்டதாக உணரும் நேரத்தில்.' },
  { en: 'even when the helpful choice takes extra effort.', ta: 'உதவும் செயல் கூடுதல் முயற்சி தேவைப்பட்டாலும்.' },
  { en: 'before judging someone whose story we do not know.', ta: 'ஒருவரின் நிலையை அறியாமல் அவரைத் தீர்மானிப்பதற்கு முன்.' },
  { en: 'when a family must make a difficult choice.', ta: 'ஒரு குடும்பம் கடினமான முடிவெடுக்க வேண்டிய நேரத்தில்.' },
  { en: 'by giving time as well as useful things.', ta: 'பயனுள்ள பொருட்களுடன் நேரத்தையும் வழங்குவதன் மூலம்.' },
  { en: 'when no one is watching or offering praise.', ta: 'யாரும் கவனிக்காதபோதும் பாராட்டாதபோதும்.' },
  { en: 'after listening to a different point of view.', ta: 'மாறுபட்ட கருத்தைக் கவனமாகக் கேட்ட பிறகு.' },
  { en: 'one small promise and one kind act at a time.', ta: 'ஒரு சிறிய வாக்குறுதியையும் ஒரு அன்பான செயலையும் தொடர்ந்து செய்வதன் மூலம்.' },
  { en: 'so that every neighbor has a chance to belong.', ta: 'ஒவ்வொரு அண்டை வீட்டாரும் சேர்ந்திருப்பதாக உணரும்படி.' },
  { en: 'remembering that God values every person.', ta: 'ஒவ்வொரு மனிதரையும் கடவுள் மதிக்கிறார் என்பதை நினைவில் வைத்து.' },
] as const;

const LOCAL_STORY_ENDINGS = [
  { en: 'As evening came, the neighbors thanked one another and made a plan to keep helping whenever a need arose.', ta: 'மாலை வந்தபோது அண்டை வீட்டார் ஒருவருக்கொருவர் நன்றி கூறி, தேவை எழும்போதெல்லாம் உதவத் திட்டமிட்டார்கள்.' },
  { en: 'Before everyone went home, they shared what they had learned with the younger children gathered nearby.', ta: 'எல்லோரும் வீடு திரும்புவதற்கு முன் அருகில் கூடியிருந்த சிறு குழந்தைகளுடன் தாங்கள் கற்றதைப் பகிர்ந்தார்கள்.' },
  { en: 'The next morning, the community continued the good work, now including the person who had first been left out.', ta: 'மறுநாள் காலையில் முதலில் தனியாக விடப்பட்டவரையும் சேர்த்துக்கொண்டு ஊர் மக்கள் நல்ல வேலையைத் தொடர்ந்தார்கள்.' },
  { en: 'Their problem did not make them perfect, but choosing to help brought peace and a fresh beginning.', ta: 'அவர்களின் சிக்கல் அவர்களைப் பூரணமானவர்களாக்கவில்லை; ஆனால் உதவத் தேர்ந்தெடுத்தது சமாதானத்தையும் புதிய தொடக்கத்தையும் தந்தது.' },
  { en: 'They remembered that day whenever another family needed help, and their friendship grew stronger.', ta: 'மற்றொரு குடும்பத்திற்கு உதவி தேவைப்பட்டபோதெல்லாம் அந்த நாளை நினைத்து அவர்களின் நட்பு மேலும் வலுவடைந்தது.' },
  { en: 'A simple choice became a story the children retold, reminding each listener that goodness can begin nearby.', ta: 'ஒரு எளிய தேர்வு குழந்தைகள் மீண்டும் சொல்லும் கதையாகி, நன்மை அருகிலிருந்தே தொடங்கலாம் என்பதை நினைவூட்டியது.' },
] as const;

function createLocalBibleInspiredStory(
  language: string,
  videoMode: string,
  theme: string,
  history: StoryHistoryRecord[]
): Record<string, unknown> {
  const isTamil = language === 'Tamil';
  const usedTitles = new Set(
    history.map((entry) => normalizeStoryIdentity(entry.title))
  );
  const usedVariationKeys = new Set(
    history.map((entry) => entry.variationKey).filter(Boolean)
  );
  const recentMorals = history.slice(-20).map((entry) => entry.moralLesson);

  let selected:
    | {
        character: (typeof LOCAL_STORY_CHARACTERS)[number];
        friend: (typeof LOCAL_STORY_CHARACTERS)[number];
        setting: (typeof LOCAL_STORY_SETTINGS)[number];
        challenge: (typeof LOCAL_STORY_CHALLENGES)[number];
        lesson: (typeof LOCAL_STORY_LESSONS)[number];
        application: (typeof LOCAL_STORY_APPLICATIONS)[number];
        ending: (typeof LOCAL_STORY_ENDINGS)[number];
        title: string;
        moralLesson: string;
        reference: string;
        variationKey: string;
        structureStyle: number;
      }
    | undefined;

  for (let attempt = 0; attempt < 1000; attempt++) {
    const character = chooseRandom(LOCAL_STORY_CHARACTERS);
    let friend = chooseRandom(LOCAL_STORY_CHARACTERS);
    while (friend.id === character.id) {
      friend = chooseRandom(LOCAL_STORY_CHARACTERS);
    }
    const setting = chooseRandom(LOCAL_STORY_SETTINGS);
    const challenge = chooseRandom(LOCAL_STORY_CHALLENGES);
    const lesson = chooseRandom(LOCAL_STORY_LESSONS);
    const application = chooseRandom(LOCAL_STORY_APPLICATIONS);
    const ending = chooseRandom(LOCAL_STORY_ENDINGS);
    const titleStyle = crypto.randomInt(4);
    const structureStyle = crypto.randomInt(4);
    const title = isTamil
      ? [
          `${character.tamilName} மற்றும் ${challenge.tamilTitle} - ${setting.tamilName}`,
          `${setting.tamilName} அருகே ${character.tamilName} செய்த ${challenge.tamilTitle}`,
          `${challenge.tamilTitle} நேரத்தில் ${character.tamilName}யின் அன்பான தேர்வு`,
          `${character.tamilName} ${setting.tamilName}இல் கண்ட ${challenge.tamilTitle} வழி`,
        ][titleStyle]
      : [
          `${character.name} and ${challenge.title} at ${setting.name}`,
          `${challenge.title} at ${setting.name}: ${character.name}'s Kind Choice`,
          `${character.name}'s Choice During ${challenge.title} at ${setting.name}`,
          `How ${character.name} Helped at ${setting.name}: ${challenge.title}`,
        ][titleStyle];
    const moralLesson = isTamil
      ? `${lesson.ta.replace(/[.!?]+$/, '')}; ${application.ta} ${character.tamilName} இதை ${challenge.tamilTitle} நேரத்தில் கடைப்பிடித்தார்.`
      : `${lesson.en.replace(/[.!?]+$/, '')}, ${application.en.replace(/[.!?]+$/, '')}; ${character.name} practiced it during ${challenge.title.toLowerCase()}.`;
    const variationKey = [
      character.id,
      friend.id,
      setting.id,
      challenge.id,
      lesson.id,
      LOCAL_STORY_APPLICATIONS.indexOf(application),
      LOCAL_STORY_ENDINGS.indexOf(ending),
      titleStyle,
      structureStyle,
    ].join(':');

    if (
      usedTitles.has(normalizeStoryIdentity(title)) ||
      usedVariationKeys.has(variationKey) ||
      recentMorals.some((previous) =>
        areSimilarMoralLessons(moralLesson, previous)
      )
    ) {
      continue;
    }
    selected = {
      character,
      friend,
      setting,
      challenge,
      lesson,
      application,
      ending,
      title,
      moralLesson,
      reference: lesson.reference,
      variationKey,
      structureStyle,
    };
    break;
  }

  if (!selected) {
    throw new Error(
      'Could not find a fresh local story variation. Connect an AI provider or clear some old story history.'
    );
  }

  const {
    character,
    friend,
    setting,
    challenge,
    lesson,
    application,
    ending,
    title,
    moralLesson,
    reference,
    variationKey,
    structureStyle,
  } = selected;
  const englishNarration = [
    `This is an original, fictional story inspired by ${reference}, not an event recorded in the Bible. Near ${setting.name} lived ${character.name}, ${character.role}. ${character.name} cared about the neighbors and often checked on ${friend.name}, ${friend.role}. Their friendship made the community welcoming. One day, a new problem gave them a chance to put their faith and kindness into action.`,
    `One afternoon, ${challenge.problem}. Neighbors offered different ideas. ${character.name} listened before speaking, remembering ${reference}. The problem was too large to solve alone, yet ignoring it would leave someone struggling.`,
    `${character.name} felt worried because every suggestion seemed to help one person while leaving another behind. Instead of blaming anyone, ${character.name} asked each neighbor what would make the situation fair. The answers were not all alike. ${character.name} remembered that faith is shown through patient, caring choices, and invited everyone to think together.`,
    `${character.name} suggested a first step: ${challenge.solution}. Some neighbors doubted their small contributions would matter. ${friend.name} began, and ${character.name} joined in. Others brought what they could; together they shared the work and promised to listen if more help was needed.`,
    `The work did not go perfectly. A tool was missing, someone became tired, and the original problem seemed to return. For a moment, the neighbors wanted to stop. ${character.name} thanked them for trying and reminded the group that helping is not about being praised. One patient step, honestly offered, could still make a difference.`,
    `${friend.name} then noticed a way to use the neighbors’ different skills. One person organized the supplies, another offered a useful tool, and the children carried light items safely. ${character.name} made sure quieter neighbors were heard too. Together, they followed their plan and checked that their solution treated everyone fairly.`,
    `${ending.en} ${character.name} saw that the answer grew from many small acts, not one person acting alone. Everyone felt relieved and included. They agreed to share responsibility whenever another neighbor needed help.`,
    `This fictional story draws its lesson from ${reference}: ${moralLesson} ${character.name} and ${friend.name} chose to keep practicing it the following week, showing how faith shapes everyday choices.`,
  ];
  const tamilNarration = [
    `இது ${reference} வசனத்தின் போதனையால் ஈர்க்கப்பட்ட கற்பனைக் கதை; வேதாகம நிகழ்வு அல்ல. ${setting.tamilName} அருகே ${character.tamilName} என்ற ${character.tamilRole} வாழ்ந்தார். அவர் அண்டை வீட்டாரின் நலனைக் கவனித்து, ${friend.tamilName} என்ற ${friend.tamilRole} நண்பரிடம் அடிக்கடி பேசினார். அவர்களின் நட்பு ஊருக்கு மகிழ்ச்சி தந்தது. ஒருநாள் ஒரு சிக்கல் அவர்களின் அன்பைச் சோதித்தது.`,
    `ஒரு பிற்பகலில், ${challenge.tamilProblem}. அந்தச் சிக்கல் பலரைப் பாதித்தது; அண்டை வீட்டார் பல யோசனைகளைச் சொன்னார்கள். ${character.tamilName} உடனே பேசாமல், ${reference} வசனத்தை நினைத்துக் கவனமாகக் கேட்டார். இந்தப் பிரச்சினையைத் தனியாகத் தீர்க்க முடியாது; உதவி தேவைப்பட்டவரையும் தனியாக விடக்கூடாது.`,
    `${character.tamilName} கவலைப்பட்டார்; ஒவ்வொரு யோசனையும் ஒருவருக்கு உதவினாலும் மற்றொருவரை மறந்துவிடக்கூடும் என்று தோன்றியது. யாரையும் குறைசொல்லாமல், எல்லோருக்கும் எது நியாயமாக இருக்கும் என்று அண்டை வீட்டாரிடம் கேட்டார். அவர்களின் பதில்கள் வெவ்வேறாக இருந்தன. பொறுமையுடனும் அக்கறையுடனும் செய்யும் தேர்வுகளில்தான் உண்மையான நம்பிக்கை தெரியும் என்பதை நினைத்து, அனைவரும் சேர்ந்து யோசிக்க அழைத்தார்.`,
    `${character.tamilName} முதலில் ஒரு செயலை முன்மொழிந்தார்: ${challenge.tamilSolution}. தங்களால் கொடுக்கப்படும் சிறிய உதவி போதுமா என்று சிலர் தயங்கினார்கள். ${friend.tamilName} முதலில் உதவ முன்வந்தார்; ${character.tamilName} அவருடன் சேர்ந்தார். அவர்களின் மனமுவந்த செயலைக் கண்டு மற்றவர்களும் தங்களால் முடிந்ததை கொண்டு வந்தார்கள். எல்லோருடைய வேலையையும் பகிர்ந்து, யாருக்காவது இன்னும் உதவி தேவைப்பட்டால் கேட்க எளிய திட்டம் ஒன்றை அமைத்தார்கள்.`,
    `வேலை எளிதாக முடியவில்லை. ஒரு கருவி கிடைக்கவில்லை; ஒருவர் களைப்படைந்தார்; பழைய சிக்கல் மீண்டும் வந்ததுபோல் தோன்றியது. ஒரு கணம் அனைவரும் கைவிட நினைத்தார்கள். முயன்றதற்காகவே அண்டை வீட்டாருக்கு ${character.tamilName} நன்றி கூறினார். பாராட்டைப் பெறுவதற்காக உதவுவது இல்லை என்று நினைவூட்டினார். உண்மையுடனும் பொறுமையுடனும் செய்யும் ஒரு சிறிய முயற்சியும் இன்னும் மாற்றத்தை ஏற்படுத்த முடியும்.`,
    `அப்போது அண்டை வீட்டாரின் வெவ்வேறு திறமைகளை ஒன்றாகப் பயன்படுத்தும் வழியை ${friend.tamilName} கண்டுபிடித்தார். ஒருவர் பொருட்களை ஒழுங்குபடுத்தினார்; இன்னொருவர் தேவையான கருவியைக் கொடுத்தார்; குழந்தைகள் எளிய பொருட்களைப் பாதுகாப்பாக எடுத்துச் சென்றார்கள். அமைதியாக இருந்தவர்களின் கருத்துகளையும் ${character.tamilName} கேட்டார். அனைவரும் சேர்ந்து திட்டத்தைப் பின்பற்றி, யாருக்கும் அநீதி நடக்கவில்லை என்பதை உறுதிசெய்தார்கள்.`,
    `${ending.ta} ${challenge.tamilSolution}. ஒருவரின் செயலால் மட்டும் அல்ல, பல சிறிய உதவிகளால் தீர்வு உருவானதை ${character.tamilName} உணர்ந்தார். அண்டை வீட்டார் நிம்மதியடைந்தார்கள்; உதவி பெற்றவரும் வெட்கப்படாமல் அன்புடன் வரவேற்கப்பட்டதாக உணர்ந்தார். பொறுப்பைப் பகிர்ந்துகொண்டதால் அந்த நாளே அனைவருக்கும் நல்ல நாளாக மாறியது.`,
    `இந்தக் கதை கற்பனையானது; ஆனால் அதன் பாடம் வேதாகமத்தில் வேரூன்றியது: ${moralLesson} ${character.tamilName} மற்றும் ${friend.tamilName} ${reference} வசனத்தை நினைத்து அந்தப் பாடத்தைத் தொடர்ந்து கடைப்பிடிக்க முடிவு செய்தார்கள். அடுத்த வாரமும் அண்டை வீட்டார் அதே அன்பைச் செயல்களில் காட்டினார்கள். பொறுமை, தைரியம், அன்பு ஆகியவற்றுடன் வாழ்வின் சிறிய முடிவுகளிலும் நம்பிக்கையை வெளிப்படுத்தலாம்.`,
  ];
  const englishIntros = [
    englishNarration[0],
    `The neighbors remembered a difficult day that ended in hope. This fictional story, inspired by ${reference}, began at ${setting.name}, where ${character.name} and ${friend.name} were looking out for their community.`,
    `Before the village could celebrate, ${character.name} had to choose how to help. This fictional story, inspired by ${reference}, follows ${character.name} and ${friend.name} near ${setting.name}.`,
    `At sunset, everyone near ${setting.name} felt relieved. Earlier that day, ${character.name} and ${friend.name} faced a problem together. This fictional story is inspired by ${reference}, not recorded in the Bible.`,
  ];
  const tamilIntros = [
    tamilNarration[0],
    `ஒரு கடினமான நாள் நம்பிக்கையுடன் முடிந்ததை ஊர் மக்கள் நினைத்தார்கள். ${reference} வசனத்தால் ஈர்க்கப்பட்ட இந்தக் கற்பனைக் கதை ${setting.tamilName} அருகே தொடங்கியது. ${character.tamilName} மற்றும் ${friend.tamilName} ஊரைக் கவனித்தார்கள்.`,
    `ஊர் மக்கள் கொண்டாடுவதற்கு முன், ${character.tamilName} எப்படி உதவுவது என்று தேர்ந்தெடுக்க வேண்டியிருந்தது. ${reference} வசனத்தால் ஈர்க்கப்பட்ட இந்தக் கற்பனைக் கதை ${setting.tamilName} அருகே நடந்தது.`,
    `மாலையில் ${setting.tamilName} அருகே அனைவரும் நிம்மதியடைந்தார்கள். அன்று காலை ${character.tamilName} மற்றும் ${friend.tamilName} ஒன்றாக ஒரு சிக்கலைச் சந்தித்தார்கள். இது ${reference} வசனத்தால் ஈர்க்கப்பட்ட கற்பனைக் கதை.`,
  ];
  englishNarration[0] = englishIntros[structureStyle];
  tamilNarration[0] = tamilIntros[structureStyle];
  const themeHint = theme.trim()
    ? isTamil
      ? ` இந்தக் கதையின் கருப்பொருள் "${theme.slice(0, 40)}".`
      : ` Its theme is "${theme.slice(0, 40)}".`
    : '';
  if (themeHint) {
    englishNarration[7] = `${englishNarration[7]}${themeHint}`;
    tamilNarration[7] = `${tamilNarration[7]}${themeHint}`;
  }
  const narrations = isTamil ? tamilNarration : englishNarration;
  const sceneNames = isTamil
    ? ['அறிமுகம்', 'சிக்கல் தோன்றுகிறது', 'கவனமாகக் கேட்பது', 'முதல் உதவி', 'பொறுமையின் சோதனை', 'ஒன்றாகச் செயல்படுதல்', 'நல்ல தீர்வு', 'கற்ற பாடம்']
    : ['A Neighborly Beginning', 'A New Challenge', 'Listening with Care', 'A First Step', 'A Test of Patience', 'Working Together', 'A Hopeful Ending', 'The Lesson Remembered'];
  const imagePromptBeats = [
    `Wide establishing view of ${character.name} and ${friend.name} greeting neighbors near ${setting.name}, with the village and its surroundings clearly visible.`,
    `At ${setting.name}, ${character.name} notices the difficulty described in "${challenge.title}"; show a worried neighbor and the first signs of the problem.`,
    `A thoughtful listening scene: ${character.name} and ${friend.name} hear several neighbors share different ideas, with attentive faces and a small group gathered together.`,
    `Show ${friend.name} beginning the practical first step while ${character.name} helps nearby neighbors contribute useful supplies.`,
    `A setback during the work: one tool is missing and a neighbor looks tired; ${character.name} offers gentle encouragement as the group pauses.`,
    `A teamwork moment: neighbors organize supplies and share different tasks, while ${character.name} makes sure a quieter neighbor can join in.`,
    `The difficulty is resolved at ${setting.name}; show neighbors sharing the result together, relieved and included.`,
    `A peaceful closing scene with ${character.name} and ${friend.name} helping another neighbor, remembering the lesson with a hopeful village in the background.`,
  ];

  return {
    title,
    storyTitle: title,
    storyCategory: 'Bible-inspired original story (fiction, not a recorded Bible event)',
    variationKey,
    bibleReference: reference,
    moralLesson,
    narrationScript: narrations.join('\n\n'),
    language: isTamil ? 'Tamil' : 'English',
    videoMode,
    scenes: narrations.map((narration, index) => ({
      sceneNumber: index + 1,
      title: sceneNames[index],
      narration,
      narrationSegment: narration,
      imagePrompt: `Warm, child-friendly Bible-times storybook illustration. ${imagePromptBeats[index]} Natural period clothing, expressive faces, gentle golden light.`,
      duration: 24,
      subtitleCaption: narration.split(/\s+/).slice(0, 10).join(' '),
      environment: setting.environment,
      timeOfDay: index < 3 ? 'morning' : index < 6 ? 'golden_hour' : 'twilight',
      weatherEffect: index === 4 ? 'rain_to_rainbow' : 'sunbeams',
      cameraMove: index % 2 === 0 ? 'pan_right' : 'zoom_in',
      transitionIn: index === 0 ? 'iris_open' : 'cross_dissolve',
      scenicFocus: 'none',
      storyProps: [],
      characters: [
        {
          name: character.name,
          kind: character.kind,
          action: index === 3 || index === 5 ? 'celebrating' : 'listening',
          mood: index < 3 ? 'curious' : 'gentle',
          primaryColor: character.kind === 'girl' ? '#EC4899' : '#2563EB',
          startX: 0.38,
          endX: 0.5,
        },
        {
          name: friend.name,
          kind: friend.kind,
          action: index === 5 ? 'celebrating' : 'listening',
          mood: 'gentle',
          primaryColor: friend.kind === 'girl' ? '#A855F7' : '#0EA5E9',
          startX: 0.62,
          endX: 0.58,
        },
      ],
    })),
    musicProfile: {
      key: 'G_major',
      tempoBpm: 84,
      mood: 'gentle_wonder',
    },
  };
}

async function generateWithAi(prompt: string, systemInstruction = ''): Promise<string> {
  const ollamaBaseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  const ollamaModel = process.env.OLLAMA_MODEL || 'qwen2.5:3b';

  // 1. Try Ollama first
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);
    let res: Awaited<ReturnType<typeof fetch>>;
    try {
      res = await fetch(`${ollamaBaseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: ollamaModel,
          prompt: `${systemInstruction}\n\n${prompt}`.trim(),
          stream: false,
          format: 'json',
          options: { temperature: 0.85 },
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (res.ok) {
      const data = (await res.json()) as { response?: string };
      if (data.response) {
        return data.response;
      }
    }
  } catch (err) {
    console.warn('Ollama generation unavailable or failed, checking Gemini fallback:', err instanceof Error ? err.message : err);
  }

  // 2. Fallback to Gemini if API key is configured
  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = getAiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
          contents: `${systemInstruction}\n\n${prompt}`,
          config: {
            responseMimeType: 'application/json',
          },
        })
      );
      if (response.text) {
        return response.text;
      }
    } catch (geminiErr) {
      console.warn('Gemini fallback failed:', geminiErr instanceof Error ? geminiErr.message : geminiErr);
    }
  }

  throw new Error(
    `Local AI provider Ollama (${ollamaBaseUrl}, model: ${ollamaModel}) is not reachable. Please ensure Ollama is running ('ollama serve' and 'ollama run qwen2.5:3b') or configure GEMINI_API_KEY.`
  );
}

function generateLocalNarrationWav(text: string, sampleRate = 24000): { pcm: Buffer; sampleRate: number; channels: number; bitsPerSample: number } {
  const words = text.split(/\s+/).filter(Boolean).length;
  const durationSec = Math.max(12, Math.min(180, (words / 130) * 60 + 2.0));
  const totalSamples = Math.floor(durationSec * sampleRate);
  const pcm = Buffer.alloc(totalSamples * 2);

  let phase = 0;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const freq = 220 + Math.sin(t * 3.5) * 45 + Math.sin(t * 12.0) * 15;
    const envelope = 0.4 + 0.6 * Math.abs(Math.sin(t * 6.28 * 2.5));
    const sample = Math.sin(phase) * 0.35 * envelope;
    phase += (2 * Math.PI * freq) / sampleRate;
    const intSample = Math.max(-32768, Math.min(32767, Math.round(sample * 32767)));
    pcm.writeInt16LE(intSample, i * 2);
  }

  return { pcm, sampleRate, channels: 1, bitsPerSample: 16 };
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please set it in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getBetaAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please set it in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isDailyQuotaExhausted(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('per day') ||
    lower.includes('free tier') ||
    lower.includes('too_many_requests')
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      if (isDailyQuotaExhausted(message)) {
        throw err;
      }
      const isTransient =
        message.includes('429') ||
        message.includes('503') ||
        message.includes('RESOURCE_EXHAUSTED') ||
        message.includes('UNAVAILABLE');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw lastError;
}

const SERVER_NAMED_COLORS: Record<string, string> = {
  silver_blue: '#93C5FD',
  sky_blue: '#38BDF8',
  light_blue: '#60A5FA',
  royal_blue: '#2563EB',
  navy_blue: '#1E3A8A',
  blue: '#3B82F6',
  golden_yellow: '#F59E0B',
  gold: '#F59E0B',
  amber: '#D97706',
  yellow: '#FACC15',
  brown: '#92400E',
  cream: '#FEF3C7',
  white: '#F8FAFC',
  silver: '#CBD5E1',
  green: '#22C55E',
  emerald: '#10B981',
  teal: '#0D9488',
  red: '#EF4444',
  coral: '#FB7185',
  pink: '#EC4899',
  orange: '#EA580C',
  purple: '#8B5CF6',
  violet: '#7C3AED',
  indigo: '#4F46E5',
};

function sanitizeHexColor(raw: unknown, fallback = '#3B82F6'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
  }
  const key = trimmed.toLowerCase().replace(/[\s-]+/g, '_');
  if (SERVER_NAMED_COLORS[key]) return SERVER_NAMED_COLORS[key];
  for (const [k, hex] of Object.entries(SERVER_NAMED_COLORS)) {
    if (key.includes(k)) return hex;
  }
  return fallback;
}

function detectSceneTimingsFromPcm(
  pcm: Buffer,
  sampleRate: number,
  channels: number,
  bitsPerSample: number,
  sceneInputs: Array<{ sceneNumber: number; text: string }>
): Array<{
  sceneNumber: number;
  duration: number;
  audioStartSec: number;
  audioEndSec: number;
}> {
  const bytesPerSample = Math.max(1, bitsPerSample / 8);
  const bytesPerFrame = sampleRate * channels * bytesPerSample;
  const totalSec = Math.max(1, pcm.length / bytesPerFrame);

  if (sceneInputs.length <= 1) {
    return [
      {
        sceneNumber: sceneInputs[0]?.sceneNumber ?? 1,
        duration: Math.round(totalSec * 1000) / 1000,
        audioStartSec: 0,
        audioEndSec: Math.round(totalSec * 1000) / 1000,
      },
    ];
  }

  // Compute 40ms RMS energy envelope across the synthesized WAV
  const stepSec = 0.04;
  const stepSamples = Math.max(1, Math.floor(sampleRate * stepSec));
  const numWindows = Math.max(1, Math.floor(pcm.length / (stepSamples * channels * bytesPerSample)));
  const rmsEnvelope = new Float32Array(numWindows);

  for (let w = 0; w < numWindows; w++) {
    const startByte = w * stepSamples * channels * bytesPerSample;
    const endByte = Math.min(pcm.length - 1, startByte + stepSamples * channels * bytesPerSample);
    let sumSq = 0;
    let count = 0;
    for (let b = startByte; b + 1 < endByte; b += channels * 2) {
      const sample = pcm.readInt16LE(b) / 32768;
      sumSq += sample * sample;
      count++;
    }
    rmsEnvelope[w] = count > 0 ? Math.sqrt(sumSq / count) : 0;
  }

  // Proportional spoken character weight per scene
  const weights = sceneInputs.map((s) => Math.max(12, s.text.length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const boundaries: number[] = [0];
  let cumWeight = 0;
  const avgSceneSec = totalSec / sceneInputs.length;

  for (let i = 0; i < sceneInputs.length - 1; i++) {
    cumWeight += weights[i];
    const targetSec = (cumWeight / totalWeight) * totalSec;
    const prevBound = boundaries[boundaries.length - 1];
    const searchRadius = Math.min(3.5, avgSceneSec * 0.36);
    const minSec = Math.max(prevBound + 1.5, targetSec - searchRadius);
    const maxSec = Math.min(totalSec - (sceneInputs.length - 1 - i) * 1.5, targetSec + searchRadius);

    const minWin = Math.max(0, Math.floor(minSec / stepSec));
    const maxWin = Math.min(numWindows - 1, Math.ceil(maxSec / stepSec));

    let bestSec = targetSec;
    let bestScore = Number.POSITIVE_INFINITY;

    for (let w = minWin; w <= maxWin; w++) {
      // Average 3 adjacent 40ms windows (120ms pause valley)
      const ePrev = rmsEnvelope[Math.max(0, w - 1)];
      const eCurr = rmsEnvelope[w];
      const eNext = rmsEnvelope[Math.min(numWindows - 1, w + 1)];
      const valleyEnergy = (ePrev + eCurr + eNext) / 3;
      const distPenalty = Math.abs(w * stepSec - targetSec) * 0.008;
      const score = valleyEnergy + distPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestSec = w * stepSec + stepSec * 0.5;
      }
    }

    boundaries.push(Math.round(bestSec * 1000) / 1000);
  }
  boundaries.push(Math.round(totalSec * 1000) / 1000);

  return sceneInputs.map((s, idx) => {
    const audioStartSec = boundaries[idx];
    const audioEndSec = boundaries[idx + 1];
    return {
      sceneNumber: s.sceneNumber,
      duration: Math.max(0.5, Math.round((audioEndSec - audioStartSec) * 1000) / 1000),
      audioStartSec,
      audioEndSec,
    };
  });
}

function splitScriptIntoChunks(text: string, maxChars = 750): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) return [cleaned];

  const sentences = cleaned.split(/(?<=[.!?।])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      const words = sentence.split(' ');
      let part = '';
      for (const word of words) {
        if ((part + ' ' + word).trim().length > maxChars) {
          if (part) chunks.push(part.trim());
          part = word;
        } else {
          part = (part + ' ' + word).trim();
        }
      }
      if (part) chunks.push(part.trim());
      continue;
    }

    if ((current + ' ' + sentence).trim().length > maxChars) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = (current + ' ' + sentence).trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks.filter(Boolean);
}

function extractPcmFromWav(wavBuffer: Buffer): {
  pcm: Buffer;
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
} {
  if (wavBuffer.length < 44 || wavBuffer.toString('ascii', 0, 4) !== 'RIFF') {
    return {
      pcm: wavBuffer,
      sampleRate: 24000,
      channels: 1,
      bitsPerSample: 16,
    };
  }

  let sampleRate = 24000;
  let channels = 1;
  let bitsPerSample = 16;
  let offset = 12;

  while (offset + 8 <= wavBuffer.length) {
    const chunkId = wavBuffer.toString('ascii', offset, offset + 4);
    const chunkSize = wavBuffer.readUInt32LE(offset + 4);
    if (chunkId === 'fmt ' && offset + 24 <= wavBuffer.length) {
      channels = wavBuffer.readUInt16LE(offset + 10);
      sampleRate = wavBuffer.readUInt32LE(offset + 12);
      bitsPerSample = wavBuffer.readUInt16LE(offset + 22);
    } else if (chunkId === 'data') {
      const start = offset + 8;
      const end = Math.min(wavBuffer.length, start + chunkSize);
      return {
        pcm: wavBuffer.subarray(start, end),
        sampleRate,
        channels,
        bitsPerSample,
      };
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }

  return {
    pcm: wavBuffer.subarray(44),
    sampleRate,
    channels,
    bitsPerSample,
  };
}

function buildWavBuffer(
  pcmBuffers: Buffer[],
  sampleRate = 24000,
  channels = 1,
  bitsPerSample = 16
): Buffer {
  const pcmData = Buffer.concat(pcmBuffers);
  const header = Buffer.alloc(44);
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmData.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmData.length, 40);

  return Buffer.concat([header, pcmData]);
}

function getVoiceConfig(voiceOption: string): {
  voiceName: string;
  style: string;
} {
  switch (voiceOption) {
    case 'Girl Character':
      return {
        voiceName: 'Kore',
        style:
          'Sweet, cheerful, expressive young girl storyteller for children, warm and bright tone',
      };
    case 'Boy Character':
      return {
        voiceName: 'Puck',
        style:
          'Friendly, curious, enthusiastic young boy storyteller for kids, joyful and clear pacing',
      };
    case 'Animal Character':
      return {
        voiceName: 'Fenrir',
        style:
          'Playful, gentle animated storybook animal character voice, warm and fun for young children',
      };
    case 'Cute Narrator':
    default:
      return {
        voiceName: 'Zephyr',
        style:
          'Warm, soft, affectionate children storybook narrator, soothing and expressive pacing for ages 4 to 10',
      };
  }
}

function getOfflineFallbackStory(language: string, voiceOption: string, videoMode: string, theme: string) {
  const isTamil = language === 'Tamil';
  return {
    title: isTamil ? 'ஐந்து அப்பங்களும் இரண்டு மீன்களும்' : (theme ? theme : 'The Boy with Five Loaves and Two Fish'),
    bibleReference: 'John 6:5-13',
    moralLesson: isTamil ? 'சிறிய அன்பளிப்பும் பெரிய அற்புதமாக மாறலாம்!' : 'When we share what we have with love, great miracles happen!',
    musicProfile: {
      key: 'G_major',
      tempoBpm: 84,
      mood: 'joyful_adventure',
    },
    scenes: [
      {
        sceneNumber: 1,
        title: isTamil ? 'கூட்டம் கூடுதல்' : 'The Gathering Crowd',
        narration: isTamil
          ? 'ஒரு அழகான பசுமையான மலைச்சரிவில் இயேசு அன்பாகப் போதித்துக் கொண்டிருந்தார். அவருடைய வார்த்தைகளைக் கேட்க அருகிலிருந்த கிராமங்களிலிருந்து பல குடும்பங்கள் வந்தார்கள். குழந்தைகள் தங்கள் பெற்றோருடன் அமைதியாக அமர்ந்து, இயேசு சொல்லும் நம்பிக்கையும் கடவுளின் அன்பும் நிறைந்த கதைகளைக் கவனமாகக் கேட்டார்கள். அவர்கள் குடும்பத்தோடு வந்த நண்பர்களுக்கும் அருகில் அமர இடம் செய்தார்கள்; அனைவரும் மகிழ்ச்சியாக வரவேற்கப்பட்டார்கள்.'
          : 'On a sunny green hillside, Jesus welcomed everyone who had come to hear him teach. Families traveled from nearby villages, and children settled beside their parents on the soft grass. They listened closely as Jesus spoke about God’s love, helping one another, and trusting that every person mattered.',
        imagePrompt: 'A peaceful green hillside with a warm morning sun and families listening attentively.',
        duration: 24,
        subtitleCaption: isTamil ? 'பெரிய கூட்டம் கூடிவந்தது' : 'A large crowd gathered',
        environment: 'meadow',
        timeOfDay: 'morning',
        weatherEffect: 'sunbeams',
        cameraMove: 'zoom_in',
        transitionIn: 'iris_open',
        scenicFocus: 'shepherd_hills',
        storyProps: ['shepherd_hills', 'flower_arch'],
        characters: [
          { name: 'Jesus', kind: 'shepherd', action: 'listening', mood: 'gentle', primaryColor: '#2563EB', startX: 0.45, endX: 0.45 }
        ]
      },
      {
        sceneNumber: 2,
        title: isTamil ? 'பசியோடு இருந்த மக்கள்' : 'The Hungry Crowd',
        narration: isTamil
          ? 'நேரம் மெதுவாகச் சென்றது; மாலை நெருங்கியபோது கூட்டத்தில் இருந்தவர்களுக்கு பசி எடுக்கத் தொடங்கியது. சிலர் தங்கள் குழந்தைகளுக்கு உணவு இருக்கிறதா என்று பார்த்தார்கள். தொலைவில் வீடுகள் இருந்ததால், இவ்வளவு மக்களுக்கு உணவு கிடைப்பது எப்படி என்று சீடர்கள் கவலையுடன் யோசித்தார்கள். அவர்களுக்குத் தேவையான உணவை எப்படிப் பெறலாம் என்று சீடர்கள் ஒருவரோடு ஒருவர் மெதுவாகப் பேசினார்கள்.'
          : 'As the afternoon slowly turned to evening, the crowd began to feel hungry after their long journey. Parents looked through their baskets to see what they had brought for their children. The nearest village was far away, and the disciples wondered how they could find enough food for everyone.',
        imagePrompt: 'Golden hour sunlight over a gentle sloping meadow as families rest.',
        duration: 24,
        subtitleCaption: isTamil ? 'அனைவரும் பசியாக இருந்தனர்' : 'Everyone grew hungry',
        environment: 'meadow',
        timeOfDay: 'golden_hour',
        weatherEffect: 'fireflies',
        cameraMove: 'pan_right',
        transitionIn: 'cross_dissolve',
        scenicFocus: 'shepherd_hills',
        storyProps: ['shepherd_hills'],
        characters: [
          { name: 'Boy', kind: 'boy', action: 'listening', mood: 'curious', primaryColor: '#EC4899', startX: 0.5, endX: 0.5 }
        ]
      },
      {
        sceneNumber: 3,
        title: isTamil ? 'சிறுவனின் அன்பளிப்பு' : 'The Boy Steps Forward',
        narration: isTamil
          ? 'கூட்டத்தில் இருந்த ஒரு சிறுவன் தன் உணவுப்பொட்டலத்தைப் பார்த்தான். அதில் கொஞ்சம் உணவு மட்டுமே இருந்தாலும், அதை மற்றவர்களுடன் பகிர முடிவு செய்தான். அவன் தைரியமாக இயேசுவிடம் சென்று, “என்னிடம் இருப்பதை எல்லோருடனும் பகிர விரும்புகிறேன்” என்று பணிவுடன் கூறினான். அவனுடைய நண்பர்களும் அவன் காட்டிய தாராள மனதைப் பார்த்து தங்கள் பொருட்களைப் பகிரத் தயாரானார்கள்.'
          : 'Among the crowd was a thoughtful boy carrying his small lunch. He could have kept it for himself, but he wanted to help the hungry families. With a brave little smile, he stepped forward and offered his food to Jesus, trusting that even a small gift could make a difference.',
        imagePrompt: 'A cheerful boy holding a wicker basket with loaves and fish.',
        duration: 24,
        subtitleCaption: isTamil ? 'சிறுவன் தன் உணவை பகிர்ந்தான்' : 'The boy shared his lunch',
        environment: 'waterfront',
        timeOfDay: 'morning',
        weatherEffect: 'sparkles',
        cameraMove: 'zoom_in',
        transitionIn: 'cross_dissolve',
        scenicFocus: 'loaves_and_fish',
        storyProps: ['loaves_and_fish', 'stone_bridge'],
        characters: [
          { name: 'Boy', kind: 'boy', action: 'celebrating', mood: 'happy', primaryColor: '#2563EB', startX: 0.48, endX: 0.48 }
        ]
      },
      {
        sceneNumber: 4,
        title: isTamil ? 'ஐந்து அப்பங்களும் இரண்டு மீன்களும்' : 'Five Loaves and Two Fish',
        narration: isTamil
          ? 'சிறுவனின் கூடையில் ஐந்து சிறிய அப்பங்களும் இரண்டு மீன்களும் இருந்தன. இவ்வளவு பெரிய கூட்டத்திற்கு அது மிகக் குறைவாகத் தோன்றியது. ஆனாலும் சிறுவன் தயங்கவில்லை; தன்னிடம் இருந்ததை அன்போடு கொடுத்தான். அவனுடைய சிறிய பகிர்வு அனைவருக்கும் நம்பிக்கையையும் மகிழ்ச்சியையும் தந்தது. அருகில் இருந்தவர்கள் அந்த அன்பான செயலைப் பார்த்து சிறுவனுக்கு நன்றி கூறினார்கள்.'
          : 'Inside the boy’s basket were five little barley loaves and two small fish. It did not look like much beside the enormous crowd, but the boy offered everything he had. Jesus welcomed the gift kindly, and the disciples began to understand that a generous heart is more important than having a great deal.',
        imagePrompt: 'Close up of a woven wicker basket filled with five golden loaves of bread and two silvery-blue fish on a cloth.',
        duration: 24,
        subtitleCaption: isTamil ? 'ஐந்து அப்பங்களும் இரண்டு மீன்களும்' : 'Five loaves and two fish',
        environment: 'waterfront',
        timeOfDay: 'morning',
        weatherEffect: 'sunbeams',
        cameraMove: 'zoom_out',
        transitionIn: 'cross_dissolve',
        scenicFocus: 'loaves_and_fish',
        storyProps: ['loaves_and_fish'],
        characters: []
      },
      {
        sceneNumber: 5,
        title: isTamil ? 'இயேசுவின் நன்றி ஜெபம்' : 'Jesus Gives Thanks',
        narration: isTamil
          ? 'இயேசு அப்பங்களையும் மீன்களையும் அன்புடன் பெற்றுக்கொண்டார். அவர் வானத்தை நோக்கி நன்றி செலுத்தி, உணவை ஆசீர்வதித்தார். அருகில் இருந்த சீடர்கள் அமைதியாகக் கவனித்தார்கள். சிறுவன் தன் அன்பளிப்பை மகிழ்ச்சியுடன் கொடுத்ததை நினைத்து, கடவுள் அந்தச் சிறிய செயலையும் பயன்படுத்துவார் என்று அவர்கள் நம்பினார்கள். சீடர்கள் ஒவ்வொரு குடும்பத்திற்கும் கவனமாக உணவை வழங்கி, குழந்தைகள் முதலில் பெறுவதை உறுதிசெய்தார்கள்.'
          : 'Jesus carefully took the loaves and fish, looked up to heaven, and thanked God for the food. He blessed it and asked the disciples to share it with the people. The boy watched with wonder. His small offering had become part of something wonderful, and everyone waited to see what would happen.',
        imagePrompt: 'Jesus blessing the food with golden morning light shining down.',
        duration: 24,
        subtitleCaption: isTamil ? 'இயேசு நன்றி செலுத்தினார்' : 'Jesus gave thanks',
        environment: 'waterfront',
        timeOfDay: 'golden_hour',
        weatherEffect: 'sunbeams',
        cameraMove: 'crane_up',
        transitionIn: 'wipe_horizon',
        scenicFocus: 'loaves_and_fish',
        storyProps: ['loaves_and_fish', 'stone_bridge'],
        characters: [
          { name: 'Jesus', kind: 'shepherd', action: 'praying', mood: 'gentle', primaryColor: '#2563EB', startX: 0.42, endX: 0.42 }
        ]
      },
      {
        sceneNumber: 6,
        title: isTamil ? 'பெரிய அற்புதம்' : 'The Great Miracle',
        narration: isTamil
          ? 'சீடர்கள் உணவை மக்களிடம் கொண்டு சென்றபோது, அனைவருக்கும் போதுமான அப்பமும் மீனும் இருந்தன. குடும்பங்கள் மகிழ்ச்சியுடன் உணவைப் பகிர்ந்து உண்டார்கள்; சிறியவர்களும் பெரியவர்களும் யாரும் பசியுடன் இருக்கவில்லை. இயேசு செய்த அற்புதத்தைக் கண்டு மக்கள் ஆச்சரியப்பட்டு, கடவுளுக்கு நன்றி சொன்னார்கள். ஒரு தாய் தன் குழந்தைகளுடன் உணவைப் பகிர்ந்தாள்; நண்பர்கள் ஒருவருக்கொருவர் இடம் கொடுத்தார்கள்.'
          : 'The disciples carried food through the crowd, and somehow there was enough for everyone. Families shared the bread and fish together. Children smiled, parents relaxed, and no one was left hungry. The people were amazed by Jesus’ kindness and thanked God for caring for them all.',
        imagePrompt: 'Joyful families sharing bread and fish by the sparkling lake shore.',
        duration: 24,
        subtitleCaption: isTamil ? 'அனைவரும் திருப்தி அடைந்தனர்' : 'Everyone was filled',
        environment: 'waterfront',
        timeOfDay: 'morning',
        weatherEffect: 'sparkles',
        cameraMove: 'pan_left',
        transitionIn: 'cross_dissolve',
        scenicFocus: 'fishing_boat',
        storyProps: ['fishing_boat', 'loaves_and_fish'],
        characters: [
          { name: 'Girl', kind: 'girl', action: 'celebrating', mood: 'amazed', primaryColor: '#EC4899', startX: 0.55, endX: 0.55 }
        ]
      },
      {
        sceneNumber: 7,
        title: isTamil ? 'பன்னிரண்டு கூடைகள்' : 'Twelve Baskets of Leftovers',
        narration: isTamil
          ? 'எல்லோரும் வயிறார உண்ட பிறகு, இயேசு மீதமிருந்த உணவை வீணாக்காமல் சேகரிக்கச் சொன்னார். சீடர்கள் கூடைகளை எடுத்துச் சென்றபோது, பன்னிரண்டு கூடைகள் நிறைந்தன. கொஞ்சமாகத் தோன்றிய உணவு இவ்வளவு பேருக்கு உதவியது என்பதைப் பார்த்து அவர்கள் வியந்தார்கள். கடவுளின் அருளும் அன்பும் அளவற்றவை என்பதை அந்த நாள் அனைவருக்கும் நினைவூட்டியது. சீடர்கள் கூடைகளை எண்ணிப் பார்த்து, நடந்த அனைத்தையும் மீண்டும் நினைத்து மகிழ்ந்தார்கள்.'
          : 'After everyone had eaten, Jesus asked the disciples to gather the food that remained so nothing would be wasted. They filled twelve baskets with leftover pieces. The disciples could hardly believe what they saw. The boy’s simple gift had helped feed the whole crowd, reminding everyone that God’s care is generous and full of surprises.',
        imagePrompt: 'Wicker baskets overflowing with bread and fish by the green grass.',
        duration: 24,
        subtitleCaption: isTamil ? 'பன்னிரண்டு கூடைகள் மிச்சம்' : 'Twelve baskets left over',
        environment: 'meadow',
        timeOfDay: 'morning',
        weatherEffect: 'sparkles',
        cameraMove: 'zoom_in',
        transitionIn: 'cross_dissolve',
        scenicFocus: 'loaves_and_fish',
        storyProps: ['loaves_and_fish', 'flower_arch'],
        characters: []
      },
      {
        sceneNumber: 8,
        title: isTamil ? 'அன்பின் பாடம்' : 'The Lesson of Sharing',
        narration: isTamil
          ? 'அந்த மாலை, சிறுவன் மகிழ்ச்சியுடன் தன் குடும்பத்திடம் திரும்பினான். தன்னிடம் இருந்த சிறிய உணவைப் பகிர்ந்ததால், பலருக்கும் உதவ முடிந்தது என்பதை அவன் அறிந்தான். நம்மிடம் இருப்பது கொஞ்சமாக இருந்தாலும், அதை அன்போடு பகிரும்போது பெரிய நன்மை உண்டாகும். நாம் ஒருவருக்கொருவர் உதவும்போது கடவுளின் அன்பை உலகத்துக்குக் காட்டுகிறோம். அந்தக் கதையை அவன் மறுநாளும் நண்பர்களிடம் சொல்லி, அவர்களையும் பகிர்ந்து உதவ ஊக்குவித்தான்.'
          : 'That evening, the boy returned to his family with a happy heart. He had learned that sharing what we have can help many people, even when our gift seems small. We can offer our time, our kindness, or a little food to someone in need. When we help one another with love, we show God’s goodness every day.',
        imagePrompt: 'A happy boy and families smiling under a bright golden sunrise.',
        duration: 24,
        subtitleCaption: isTamil ? 'அன்போடு பகிர்வோம்' : 'Share with love',
        environment: 'hilltop',
        timeOfDay: 'golden_hour',
        weatherEffect: 'sunbeams',
        cameraMove: 'zoom_out',
        transitionIn: 'iris_open',
        scenicFocus: 'mountain_sunrise',
        storyProps: ['mountain_sunrise', 'flower_arch'],
        characters: [
          { name: 'Boy', kind: 'boy', action: 'waving', mood: 'happy', primaryColor: '#2563EB', startX: 0.48, endX: 0.48 }
        ]
      }
    ]
  };
}

function getOfflineFallbackMetadata(title: string, language: string, durationStr: string) {
  return {
    title: `${title} | Bible Kids Animated Story`,
    description: `A heartwarming Bible story animated for children and families. Watch, learn, and be inspired!\n\nBible Reference: John 6:5-13\nLesson: Sharing with love brings great blessings.\n\nSubscribe for more Bible Kids stories! #BibleStories #KidsAnimation #BibleKids`,
    keywords: ['bible stories for kids', 'animated bible story', 'jesus stories', 'sunday school', 'five loaves and two fish'],
    hashtags: ['#BibleStories', '#KidsAnimation', '#SundaySchool', '#BibleKids', '#JesusStories'],
    category: 'Education',
    targetAudience: 'Children ages 4-10, Christian families, Sunday School classrooms (Made for Kids / COPPA compliant)',
    estimatedDuration: durationStr,
    thumbnailPrompt: 'Vibrant 16:9 YouTube thumbnail of a joyful boy sharing bread and fish with warm golden lighting, high CTR, family-friendly.',
    tags: ['Bible stories', 'Kids animation', 'Jesus', 'Sunday school', 'Parables'],
    publishingNotes: 'COPPA compliant (Made for Kids). Recommended publish time: Sunday morning 9:00 AM.'
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/shorts/generate', async (req: Request, res: Response) => {
    try {
      const { language = 'English', theme = '' } = req.body ?? {};
      const targetLanguage = language === 'Tamil' ? 'Tamil' : 'English';
      const prompt = `
Create a YouTube Shorts Bible story in ${targetLanguage} suitable for children ages 4 to 10.
Requirements:
- Duration between 40 and 60 seconds total.
- Split story into 4 to 6 scenes.
- Each scene must contain:
  - "sceneNumber" (integer)
  - "duration" (number of seconds, e.g. 8 to 12)
  - "audioText" (conversational dialogue between Boy and Girl, e.g. Boy: "..." Girl: "...")
  - "videoPrompt" (detailed English prompt matching the narration, vertical 9:16 portrait composition, Pixar / The Jesus Movie animation style, camera movement, lighting, environment, no text or subtitles on screen).
- Include a concluding positive moral lesson.

Output JSON:
{
  "title": "",
  "bibleReference": "",
  "moralLesson": "",
  "totalDuration": 0,
  "scenes": [
    {
      "sceneNumber": 1,
      "duration": 8,
      "audioText": "",
      "videoPrompt": ""
    }
  ]
}
      `.trim();

      const rawText = await generateWithAi(prompt, 'You are an award-winning Christian animation director for children. Output only valid JSON.');
      const parsed = JSON.parse(rawText.trim());
      res.json(parsed);
    } catch {
      res.json({
        title: "Jesus Calms the Storm",
        bibleReference: "Mark 4:39",
        moralLesson: "Jesus showed that faith is stronger than fear.",
        totalDuration: 48,
        scenes: [
          {
            sceneNumber: 1,
            duration: 8,
            audioText: 'Boy: "Jesus and His disciples were crossing a large lake." \n Girl: "The water was calm, and everyone felt safe."',
            videoPrompt: "Cinematic animated Bible scene. Jesus wearing simple beige robes standing inside a wooden fishing boat. Several disciples rowing. Calm blue lake water. Warm morning sunlight. Birds flying. Camera: Slow forward push-in. Style: Pixar-quality animated movie, Jesus Movie style, vertical 9:16, no text."
          },
          {
            sceneNumber: 2,
            duration: 8,
            audioText: 'Boy: "But suddenly dark clouds covered the sky." \n Girl: "A powerful storm began to shake the boat."',
            videoPrompt: "Dramatic animated Bible scene. Dark storm clouds quickly forming above the lake. Strong winds, large waves hitting the wooden boat. Disciples struggling. Camera: Slow pan from dark clouds down toward the boat. Style: Animated Bible movie, Pixar quality, realistic water simulation, vertical 9:16, no text."
          },
          {
            sceneNumber: 3,
            duration: 12,
            audioText: 'Boy: "The disciples became frightened." \n Girl: "They ran to Jesus and asked for help."',
            videoPrompt: "Emotional animated Bible scene. Inside the rocking boat. Disciples looking worried while pointing at the storm. Jesus sitting calmly. Camera: Handheld style cinematic movement, medium close-up. Style: The Jesus Movie animation, Pixar quality, family friendly, vertical 9:16."
          },
          {
            sceneNumber: 4,
            duration: 10,
            audioText: 'Boy: "Jesus stood up and looked at the storm." \n Girl: "He said, Peace, be still."',
            videoPrompt: "Powerful animated Bible scene. Jesus standing in the center of the boat. One hand raised toward stormy sky. Golden divine light shining around Jesus. Camera: Low-angle hero shot, slow zoom toward Jesus. Style: Cinematic animated Bible movie, Pixar quality, vertical 9:16, no text."
          },
          {
            sceneNumber: 5,
            duration: 10,
            audioText: 'Boy: "Immediately, the wind stopped." \n Girl: "Jesus showed that faith is stronger than fear."',
            videoPrompt: "Peaceful animated Bible scene. Storm clouds disappearing. Golden sunset over a calm lake. Disciples smiling around Jesus. Camera: Slow cinematic aerial pull-back. Style: Animated Bible movie, Pixar quality, inspiring ending, vertical 9:16, no text."
          }
        ]
      });
    }
  });

  app.post('/api/story/generate', async (req: Request, res: Response) => {
    try {
      const {
        language = 'English',
        voiceOption = 'Cute Narrator',
        theme = '',
        previousTitle = '',
        mode = 'animated',
        storyHistory: storyHistoryInput,
      } = req.body ?? {};

      const videoMode = mode === 'image_slideshow' ? 'image_slideshow' : 'animated';
      const targetLanguage = language === 'Tamil' ? 'Tamil' : 'English';
      const storyHistory = parseStoryGenerationHistory(storyHistoryInput);
      const languageDirective =
        targetLanguage === 'Tamil'
          ? 'Write the title, bibleReference, moralLesson, subtitleCaption, and every scene narration in natural, warm, kid-friendly TAMIL script (தமிழ்) suitable for children ages 4-10. Write every scene imagePrompt in clear, vivid ENGLISH illustration language directly depicting that scene narration. Keep JSON keys, enum fields (environment, timeOfDay, weatherEffect, cameraMove, transitionIn, scenicFocus, storyProps, kind, action, mood, key), and primaryColor hex codes in English.'
          : 'Write the title, bibleReference, moralLesson, subtitleCaption, every scene narration, and every scene imagePrompt in simple, warm, vivid English suitable for children ages 4-10.';

      const themeDirective = theme
        ? `Use "${theme}" as a creative focus, but choose a different Bible account, plot, and moral from the local history.`
        : 'Choose a Bible account that has not appeared in the local history. Do not default to the most popular stories.';

      const modeDirective =
        videoMode === 'image_slideshow'
          ? `- IMAGE STORY MODE (Exact Storybook Scene Illustrations From Narration):
  * Each scene stores narration, imagePrompt, and duration together.
  * Write each scene's "imagePrompt" DIRECTLY from that scene's "narration", describing the EXACT story illustration (all characters, animals, objects, clothing, poses, actions, setting, and warm storybook lighting mentioned in that scene's narration — NEVER just an empty background).
  * Populate "characters" with the exact people/animals present in that scene's narration (with startX equal to endX and calm storybook poses like listening, praying, celebrating, waving, flying, or swimming) so the static illustration depicts the exact storyline.
  * Populate "scenicFocus" and "storyProps" with every matching story object (e.g., rainbow_arc, wooden_ark, fishing_boat, glowing_star, loaves_and_fish, golden_harp, manger_cradle, sycamore_tree, stone_well, lions_den, shepherd_hills, stone_bridge, olive_tree, flower_arch, lantern_village, desert_palms, mountain_sunrise).`
          : `- Character acting rules: Keep characters grounded like actors in a feature film. Use "walking" ONLY when a character physically walks from one spot to another (startX != endX). Keep startX equal to endX during conversations, teaching, or listening, using "listening", "praying", or calm "celebrating" / brief "waving". Avoid "jumping" for human characters. Set scenicFocus and storyProps to match the storyline.
- Store each scene's "narration", "imagePrompt" (generated directly from that scene's narration), and estimated "duration" (in seconds, ~20-35s per scene) together in each scene object.`;

      const systemInstruction =
        videoMode === 'image_slideshow'
          ? 'You are an award-winning children Bible storybook writer and illustration director. Create a different, scripture-grounded story every time. Every scene must bundle narration, an exact matching imagePrompt derived directly from that narration, matching characters and storyProps, and duration. Output clean valid JSON with exactly 8 scenes.'
          : 'You are an award-winning children Bible animated film writer and storyboard director. Create a different, scripture-grounded story every time. Output clean valid JSON with exactly 8 scenes.';

      const usedTitles = storyHistory.map((entry) => entry.title);
      if (typeof previousTitle === 'string' && previousTitle.trim()) {
        usedTitles.push(previousTitle.trim());
      }
      const uniqueUsedTitles = [...new Set(usedTitles)];
      const usedReferences = [
        ...new Set(
          storyHistory
            .map((entry) => entry.bibleReference)
            .filter(Boolean)
        ),
      ];
      const recentStoryMemory = storyHistory.slice(-30).map((entry) => ({
        title: entry.title,
        reference: entry.bibleReference,
        moral: entry.moralLesson,
        plot: entry.plotSummary,
      }));

      let parsed: Record<string, unknown> | null = null;
      let retryReason = '';
      try {
        for (let attempt = 0; attempt < 2; attempt++) {
        const randomChoices = {
          category: chooseRandom(STORY_GENERATION_AXES.category),
          characterLens: chooseRandom(STORY_GENERATION_AXES.characterLens),
          supportingRole: chooseRandom(STORY_GENERATION_AXES.supportingRole),
          setting: chooseRandom(STORY_GENERATION_AXES.setting),
          conflict: chooseRandom(STORY_GENERATION_AXES.conflict),
          moralFocus: chooseRandom(STORY_GENERATION_AXES.moralFocus),
          structure: chooseRandom(STORY_GENERATION_AXES.structure),
          ending: chooseRandom(STORY_GENERATION_AXES.ending),
          variationSeed: crypto.randomBytes(6).toString('hex'),
        };
        const prompt = `
Create a fresh, scripture-grounded children's Bible story for ages 4 to 10.

Non-negotiable originality rules:
- Every generation must be a different Bible-based story. Never reuse any title, Bible passage/story, plot, or moral lesson listed in the local history.
- Do not merely rename a known story or change its setting. Choose a different biblical character/event and a distinct conflict and resolution.
- Avoid the same or a closely related moral lesson as the most recent stories. The latest moral must not repeat.
- If popular accounts are already used, choose a lesser-known biblical account. Only after suitable biblical accounts are exhausted, write a clearly framed child-friendly story inspired by biblical teaching; do not invent events and attribute them to Scripture.
- Use the randomized choices below as creative constraints. Randomize the actual characters and story details while staying faithful to Scripture.
- Aim for 2 to 4 minutes of narration (360 to 460 spoken words), exactly 8 continuous scenes, and 45 to 58 spoken words in EACH scene. Check the word count before returning JSON; do not make a short summary.
- Give the story a memorable, age-appropriate beginning, conflict, resolution, and hopeful ending.
- Give EVERY scene a distinct imagePrompt that illustrates its own narration. Do not copy or lightly reword another scene's prompt; vary the visible action, character poses, composition, and story details from scene to scene.

Randomized choices for this generation:
${JSON.stringify(randomChoices)}

Previously used story titles (never repeat):
${JSON.stringify(uniqueUsedTitles)}

Previously used Bible passages (avoid these plots):
${JSON.stringify(usedReferences)}

Recent stories, plots, and lessons to avoid:
${JSON.stringify(recentStoryMemory)}

${modeDirective}
- ${themeDirective}
- ${languageDirective}

Return JSON with storyCategory, title, bibleReference, moralLesson, musicProfile, and exactly 8 scenes. Each scene must include sceneNumber, title, narration, imagePrompt, duration, subtitleCaption, environment, timeOfDay, weatherEffect, cameraMove, transitionIn, scenicFocus, storyProps, and characters.
${retryReason ? `\nThe previous candidate was rejected: ${retryReason}. Generate a completely different candidate now.` : ''}
        `.trim();

        const rawText = await generateWithAi(prompt, systemInstruction);
        let candidateValue: unknown;
        try {
          candidateValue = JSON.parse(rawText.trim());
        } catch {
          if (attempt === 1) {
            throw new Error('The story generator returned invalid JSON twice. Please try again.');
          }
          retryReason = 'the response was not valid JSON';
          continue;
        }

        if (
          typeof candidateValue !== 'object' ||
          candidateValue === null ||
          Array.isArray(candidateValue)
        ) {
          retryReason = 'the response was not a story object';
          if (attempt === 1) throw new Error('The story generator did not return a valid story. Please try again.');
          continue;
        }

        const candidate = candidateValue as Record<string, unknown>;
        const title =
          typeof candidate.title === 'string' ? candidate.title.trim() : '';
        const bibleReference =
          typeof candidate.bibleReference === 'string'
            ? candidate.bibleReference.trim()
            : '';
        const moralLesson =
          typeof candidate.moralLesson === 'string'
            ? candidate.moralLesson.trim()
            : '';
        const candidateScenes = Array.isArray(candidate.scenes)
          ? candidate.scenes
          : [];
        const scenesAreValid =
          candidateScenes.length === 8 &&
          candidateScenes.every(
            (scene) =>
              typeof scene === 'object' &&
              scene !== null &&
              !Array.isArray(scene) &&
              typeof (scene as Record<string, unknown>).narration === 'string'
          );
        const candidateImagePrompts = candidateScenes.map((scene) =>
          typeof scene === 'object' &&
          scene !== null &&
          !Array.isArray(scene) &&
          typeof (scene as Record<string, unknown>).imagePrompt === 'string'
            ? normalizeStoryIdentity(
                (scene as Record<string, unknown>).imagePrompt as string
              )
            : ''
        );
        const imagePromptsAreDistinct =
          candidateImagePrompts.length === 8 &&
          candidateImagePrompts.every((prompt) => prompt.length > 30) &&
          new Set(candidateImagePrompts).size === candidateImagePrompts.length;
        const narrationWordCount = candidateScenes.reduce(
          (total, scene) => {
            if (typeof scene !== 'object' || scene === null || Array.isArray(scene)) {
              return total;
            }
            const narration = (scene as Record<string, unknown>).narration;
            return total + (
              typeof narration === 'string'
                ? narration.split(/\s+/).filter(Boolean).length
                : 0
            );
          },
          0
        );
        const titleWasUsed = uniqueUsedTitles.some(
          (usedTitle) =>
            normalizeStoryIdentity(usedTitle) === normalizeStoryIdentity(title)
        );
        const passageWasUsed =
          Boolean(bibleReference) &&
          usedReferences.some(
            (reference) =>
              normalizeStoryIdentity(reference) ===
              normalizeStoryIdentity(bibleReference)
          );
        const moralWasRecentlyUsed = storyHistory
          .slice(-20)
          .some((entry) => areSimilarMoralLessons(moralLesson, entry.moralLesson));

        const rejectionReasons = [
          !title ? 'it did not include a title' : '',
          !bibleReference ? 'it did not include a Bible reference' : '',
          !moralLesson ? 'it did not include a moral lesson' : '',
          !scenesAreValid ? 'it did not include exactly 8 valid scenes' : '',
          !imagePromptsAreDistinct
            ? 'its scenes did not each have a distinct image prompt'
            : '',
          narrationWordCount < 360 || narrationWordCount > 460
            ? `its narration was ${narrationWordCount} words instead of 360 to 460`
            : '',
          titleWasUsed ? 'the title already exists in local history' : '',
          passageWasUsed ? 'the Bible passage already exists in local history' : '',
          moralWasRecentlyUsed ? 'the moral lesson is too similar to a recent story' : '',
        ].filter(Boolean);

        if (rejectionReasons.length) {
          retryReason = rejectionReasons.join('; ');
          if (attempt === 1) {
            throw new Error(
              `Could not produce a unique 2–4 minute story after retrying. Last candidate rejected because ${retryReason}. Please generate again.`
            );
          }
          continue;
        }

        candidate.storyCategory =
          typeof candidate.storyCategory === 'string' && candidate.storyCategory.trim()
            ? candidate.storyCategory.trim()
            : randomChoices.category;
          parsed = candidate;
          break;
        }
      } catch (aiError) {
        console.warn(
          'AI story generation failed validation or was unavailable; using a unique local Bible-inspired variation:',
          aiError instanceof Error ? aiError.message : aiError
        );
        parsed = createLocalBibleInspiredStory(
          targetLanguage,
          videoMode,
          typeof theme === 'string' ? theme : '',
          storyHistory
        );
      }

      if (!parsed) {
        throw new Error('Could not generate a unique story. Please try again.');
      }

      const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes : [];
      const scenes = rawScenes.map((s: Record<string, unknown>, idx: number) => {
        const narrationText = String(s.narration ?? s.narrationSegment ?? '').trim();
        const promptText = String(s.imagePrompt ?? s.visualDescription ?? narrationText).trim();
        const wordCountScene = narrationText.split(/\s+/).filter(Boolean).length;
        const estimatedSceneDur =
          typeof s.duration === 'number' && Number.isFinite(s.duration) && s.duration > 2
            ? Math.round(s.duration * 10) / 10
            : Math.max(6, Math.round(((wordCountScene / 130) * 60) * 10) / 10);
        const chars = Array.isArray(s.characters) ? s.characters : [];
        const normalizedChars = chars.map((c: Record<string, unknown>) => ({
          ...c,
          primaryColor: sanitizeHexColor(c.primaryColor, '#3B82F6'),
          endX:
            videoMode === 'image_slideshow'
              ? typeof c.startX === 'number'
                ? c.startX
                : 0.5
              : c.endX,
        }));

        return {
          ...s,
          sceneNumber: Number(s.sceneNumber) || idx + 1,
          narration: narrationText,
          narrationSegment: narrationText,
          imagePrompt: promptText,
          visualDescription: promptText,
          duration: estimatedSceneDur,
          characters: normalizedChars,
        };
      });

      const narrationScript = scenes
        .map((s: { narration: string }) => s.narration)
        .filter(Boolean)
        .join('\n\n');

      const totalEstimated = scenes.reduce(
        (acc: number, s: { duration: number }) => acc + (s.duration || 12),
        0
      );
      const estimatedDurationSec = Math.max(
        60,
        Math.round(totalEstimated + 3.4)
      );
      const variationKey =
        typeof parsed.variationKey === 'string'
          ? parsed.variationKey
          : `${normalizeStoryIdentity(String(parsed.title ?? ''))}:${normalizeStoryIdentity(String(parsed.bibleReference ?? ''))}`;

      res.json({
        id: `story_${Date.now()}`,
        title: parsed.title,
        storyTitle: parsed.title,
        storyCategory: parsed.storyCategory,
        variationKey,
        bibleReference: parsed.bibleReference,
        moralLesson: parsed.moralLesson,
        narrationScript,
        script: narrationScript,
        language: targetLanguage,
        voiceOption,
        theme,
        videoMode,
        scenes,
        musicProfile: parsed.musicProfile ?? {
          key: 'C_major',
          tempoBpm: 84,
          mood: 'gentle_wonder',
        },
        createdAt: new Date().toISOString(),
        estimatedDurationSec,
      });
    } catch (error: unknown) {
      console.error('Story generation error:', error);
      const message =
        error instanceof Error ? error.message : 'Failed to generate story.';
      res.status(500).json({ error: message });
    }
  });

  interface CachedTtsPayload {
    audioDataUrl: string;
    durationSeconds: number;
    chunksCount: number;
    voiceName: string;
    modelUsed: string;
    sceneTimings: Array<{
      sceneNumber: number;
      duration: number;
      audioStartSec: number;
      audioEndSec: number;
    }>;
  }
  const ttsCache = new Map<string, CachedTtsPayload>();

  app.post('/api/voice/synthesize', async (req: Request, res: Response) => {
    try {
      const {
        text,
        scenes,
        voiceOption = 'Cute Narrator',
        language = 'English',
        isPreview = false,
      } = req.body ?? {};

      const sceneInputs =
        !isPreview && Array.isArray(scenes)
          ? scenes
              .map((s: Record<string, unknown>, idx: number) => ({
                sceneNumber: Number(s?.sceneNumber) || idx + 1,
                text: String(s?.narration ?? s?.narrationSegment ?? '').trim(),
              }))
              .filter((s) => s.text.length > 0)
          : [];

      const combinedText =
        sceneInputs.length > 0
          ? sceneInputs.map((s) => s.text).join('\n\n')
          : String(text || '').trim();

      if (!combinedText) {
        res.status(400).json({ error: 'Narration text or scenes are required.' });
        return;
      }

      const { voiceName, style } = getVoiceConfig(voiceOption);
      const cacheKey = crypto
        .createHash('sha256')
        .update(`${language}|${voiceName}|${isPreview}|${combinedText}`)
        .digest('hex');

      const cached = ttsCache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      const betaAi = getBetaAiClient();
      let modelUsed = 'gemini-3.8-flash-lite-tts';

      const synthesizeWithModel = async (
        modelName: 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts',
        chunkText: string
      ) => {
        const ttsInteraction = await withRetry(() =>
          betaAi.interactions.create({
            model: modelName,
            input: [
              {
                type: 'text',
                text: chunkText,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style: `${style}. Speak clearly in ${language}.`,
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [
                {
                  language: language === 'Tamil' ? 'ta-IN' : 'en-US',
                  voice: voiceName as
                    | 'Puck'
                    | 'Charon'
                    | 'Kore'
                    | 'Fenrir'
                    | 'Zephyr',
                },
              ],
            },
          })
        );

        const base64Audio = ttsInteraction.output_audio?.data;
        if (!base64Audio) {
          throw new Error('Gemini TTS did not return audio data.');
        }
        return extractPcmFromWav(Buffer.from(base64Audio, 'base64'));
      };

      const synthesizeChunkWithFallback = async (chunkText: string) => {
        if (!process.env.GEMINI_API_KEY) {
          modelUsed = 'local-synthesized-tts';
          return generateLocalNarrationWav(chunkText);
        }
        // 1. Primary: gemini-3.8-flash-lite-tts (1 request per full story up to 3200 chars)
        try {
          modelUsed = 'gemini-3.8-flash-lite-tts';
          return await synthesizeWithModel('gemini-3.8-flash-lite-tts', chunkText);
        } catch (primaryErr: unknown) {
          // 2. Fallback: gemini-3.8-flash-tts via v1beta Interactions API
          try {
            modelUsed = 'gemini-3.8-flash-tts';
            return await synthesizeWithModel('gemini-3.8-flash-tts', chunkText);
          } catch (fallbackErr: unknown) {
            console.warn('Gemini TTS failed or quota exceeded, falling back to local synthesized narration WAV:', fallbackErr);
            modelUsed = 'local-synthesized-tts';
            return generateLocalNarrationWav(chunkText);
          }
        }
      };

      // Use large 3200-char chunks so an entire 8-scene Bible story completes in 1 single TTS call
      const chunks = isPreview
        ? [combinedText.slice(0, 600)]
        : splitScriptIntoChunks(combinedText, 3200);

      const pcmBuffers: Buffer[] = [];
      let sampleRate = 24000;
      let channels = 1;
      let bitsPerSample = 16;

      for (let i = 0; i < chunks.length; i++) {
        const extracted = await synthesizeChunkWithFallback(chunks[i]);
        sampleRate = extracted.sampleRate;
        channels = extracted.channels;
        bitsPerSample = extracted.bitsPerSample;
        pcmBuffers.push(extracted.pcm);

        if (!isPreview && i < chunks.length - 1) {
          const pauseSamples = Math.floor(sampleRate * 0.25);
          const pauseBytes = pauseSamples * channels * (bitsPerSample / 8);
          pcmBuffers.push(Buffer.alloc(pauseBytes));
        }
      }

      const fullPcm = Buffer.concat(pcmBuffers);
      const sceneTimings =
        sceneInputs.length > 0
          ? detectSceneTimingsFromPcm(
              fullPcm,
              sampleRate,
              channels,
              bitsPerSample,
              sceneInputs
            )
          : [];

      const combinedWav = buildWavBuffer(
        [fullPcm],
        sampleRate,
        channels,
        bitsPerSample
      );
      const bytesPerSecond = sampleRate * channels * (bitsPerSample / 8);
      const durationSeconds = Math.max(1, fullPcm.length / bytesPerSecond);

      const payload: CachedTtsPayload = {
        audioDataUrl: `data:audio/wav;base64,${combinedWav.toString('base64')}`,
        durationSeconds,
        chunksCount: chunks.length,
        voiceName,
        modelUsed,
        sceneTimings,
      };

      if (ttsCache.size >= 20) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, payload);

      res.json(payload);
    } catch (error: unknown) {
      console.error('Voice synthesis error:', error);
      const message =
        error instanceof Error ? error.message : 'Failed to synthesize voice.';
      const status =
        message.includes('429') ||
        message.includes('too_many_requests') ||
        message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/youtube/metadata', async (req: Request, res: Response) => {
    try {
      const {
        title,
        bibleReference,
        moralLesson,
        narrationScript,
        language = 'English',
        durationSeconds = 135,
      } = req.body ?? {};

      if (!title || !narrationScript) {
        res.status(400).json({ error: 'Story title and script are required.' });
        return;
      }

      const mins = Math.floor(durationSeconds / 60);
      const secs = Math.round(durationSeconds % 60);
      const formattedDuration = `${String(mins).padStart(2, '0')}:${String(
        secs
      ).padStart(2, '0')}`;

      const prompt = `
Generate a complete, high-CTR, family-safe YouTube publishing package inspired by YouTube SEO best practices (youtube-agent-skill) for this Bible Kids animated story video:

Story Title: ${title}
Bible Reference: ${bibleReference || 'Holy Bible'}
Moral Lesson: ${moralLesson || 'Kindness and faith'}
Language: ${language}
Duration: ${formattedDuration}
Script Excerpt: ${narrationScript.slice(0, 1800)}

Requirements:
1. title: SEO-optimized, curiosity-sparking, family-friendly YouTube Title (max 75 chars, in ${language} or bilingual if Tamil).
2. description: Complete YouTube Description formatted cleanly for parents & Sunday school teachers including:
   - Warm Story Summary
   - Key Bible Lesson & Verse
   - Positive Call to Action (Subscribe, Like, Share with family)
   - Kid-friendly chapter markers / notes
3. keywords: EXACTLY 30 high-intent SEO keywords for Bible stories for kids.
4. hashtags: EXACTLY 15 relevant hashtags (each starting with #).
5. category: YouTube category (e.g. "Education" or "Film & Animation").
6. targetAudience: Clear audience note (e.g. "Children ages 4-10, Christian families, Sunday School classrooms (Made for Kids / COPPA compliant)").
7. estimatedDuration: "${formattedDuration}"
8. thumbnailPrompt: Detailed AI image generation prompt for a vibrant, high-CTR 16:9 YouTube thumbnail (bright expressive characters, warm golden lighting, clear focal composition, no cluttered text).
9. tags: 18 concise YouTube video tags.
10. publishingNotes: Practical COPPA / Made-for-Kids, end-screen, and Sunday morning posting guidance.
      `.trim();

      let parsed: any;
      try {
        const rawText = await generateWithAi(
          prompt,
          'You are a YouTube Kids & Family Content SEO Strategist. Return clean valid JSON matching the exact schema.'
        );
        parsed = JSON.parse(rawText.trim());
      } catch (aiErr) {
        console.warn('AI generation unavailable for metadata, using offline fallback:', aiErr);
        parsed = getOfflineFallbackMetadata(title, language, formattedDuration);
      }
      res.json(parsed);
    } catch (error: unknown) {
      console.error('YouTube metadata error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to generate YouTube metadata.';
      res.status(500).json({ error: message });
    }
  });

  interface UploadSession {
    uploadUrl: string;
    channelTitle: string;
    channelHandle: string;
    mimeType: string;
    expiresAt: number;
  }

  const uploadSessions = new Map<string, UploadSession>();

  function mapYouTubeCategoryId(category: string): string {
    const lower = (category || '').toLowerCase();
    if (lower.includes('film') || lower.includes('animation')) return '1';
    if (lower.includes('music')) return '10';
    if (lower.includes('people') || lower.includes('blog')) return '22';
    if (lower.includes('entertainment')) return '24';
    return '27'; // Education
  }

  function sanitizeYouTubeTags(rawTags: string[]): string[] {
    const clean: string[] = [];
    let totalLen = 0;
    for (const raw of rawTags) {
      const t = String(raw || '')
        .replace(/^#+/, '')
        .replace(/[<>]/g, '')
        .trim();
      if (!t || clean.includes(t)) continue;
      if (totalLen + t.length + 2 > 450) break;
      clean.push(t);
      totalLen += t.length + 2;
    }
    return clean;
  }

  function toScheduledUtcIso(
    dateStr: string,
    timeStr: string,
    timezone: string
  ): string {
    const [year, month, day] = dateStr.split('-').map(Number);
    const [hour, minute] = timeStr.split(':').map(Number);
    if (!year || !month || !day) {
      return new Date(Date.now() + 3_600_000).toISOString();
    }
    const localGuess = new Date(
      Date.UTC(year, month - 1, day, hour || 0, minute || 0, 0)
    );
    try {
      const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone || 'UTC',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      const parts = Object.fromEntries(
        fmt.formatToParts(localGuess).map((p) => [p.type, p.value])
      );
      const tzRenderedUtc = Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
        Number(parts.hour === '24' ? '0' : parts.hour),
        Number(parts.minute),
        Number(parts.second)
      );
      const offsetMs = tzRenderedUtc - localGuess.getTime();
      const target = new Date(localGuess.getTime() - offsetMs);
      return target.toISOString();
    } catch {
      return localGuess.toISOString();
    }
  }

  app.post('/api/youtube/upload/init', async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({
          error: 'Missing Google OAuth Bearer token. Please sign in with Google first.',
        });
        return;
      }
      const accessToken = authHeader.slice(7).trim();

      const {
        title,
        description,
        tags = [],
        hashtags = [],
        category = 'Education',
        language = 'English',
        scheduledDate,
        scheduledTime,
        timezone = 'UTC',
        privacyMode = 'scheduled',
        contentLength,
        mimeType = 'video/mp4',
      } = req.body ?? {};

      if (!title || !description || !contentLength) {
        res.status(400).json({
          error: 'Video title, description, and contentLength are required.',
        });
        return;
      }

      // 1. Verify connected YouTube channel via Bearer token
      const chRes = await fetch(
        'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      const chJson = (await chRes.json().catch(() => ({}))) as {
        items?: Array<{
          id?: string;
          snippet?: { title?: string; customUrl?: string };
        }>;
        error?: { message?: string };
      };
      if (!chRes.ok) {
        res.status(chRes.status).json({
          error:
            chJson.error?.message ||
            'Failed to verify your YouTube channel permissions.',
        });
        return;
      }

      const channel = chJson.items?.[0];
      if (!channel) {
        res.status(400).json({
          error:
            'No YouTube channel found on the signed-in Google account. Please select your @A-VerseForYou channel account.',
        });
        return;
      }

      const channelTitle = channel.snippet?.title || 'YouTube Channel';
      const channelHandle = channel.snippet?.customUrl || channel.id || '';

      // 2. Prepare YouTube Data API v3 snippet & status
      const hashtagBlock = Array.isArray(hashtags) && hashtags.length
        ? `\n\n${hashtags.slice(0, 15).join(' ')}`
        : '';
      const fullDescription = `${String(description).trim()}${hashtagBlock}`.slice(
        0,
        4950
      );

      const statusPayload: Record<string, unknown> = {
        selfDeclaredMadeForKids: true,
      };

      let scheduledIso = new Date().toISOString();
      if (privacyMode === 'scheduled' && scheduledDate && scheduledTime) {
        const targetUtc = toScheduledUtcIso(
          scheduledDate,
          scheduledTime,
          timezone
        );
        const targetMs = new Date(targetUtc).getTime();
        if (targetMs > Date.now() + 60_000) {
          statusPayload.privacyStatus = 'private';
          statusPayload.publishAt = targetUtc;
          scheduledIso = targetUtc;
        } else {
          statusPayload.privacyStatus = 'private';
        }
      } else if (
        privacyMode === 'public' ||
        privacyMode === 'unlisted' ||
        privacyMode === 'private'
      ) {
        statusPayload.privacyStatus = privacyMode;
      } else {
        statusPayload.privacyStatus = 'private';
      }

      const langCode = language === 'Tamil' ? 'ta' : 'en';
      const videoResource = {
        snippet: {
          title: String(title).trim().slice(0, 100),
          description: fullDescription,
          tags: sanitizeYouTubeTags(Array.isArray(tags) ? tags : []),
          categoryId: mapYouTubeCategoryId(category),
          defaultLanguage: langCode,
          defaultAudioLanguage: langCode,
        },
        status: statusPayload,
      };

      const initRes = await fetch(
        'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json; charset=UTF-8',
            'X-Upload-Content-Length': String(contentLength),
            'X-Upload-Content-Type': String(mimeType || 'video/mp4'),
          },
          body: JSON.stringify(videoResource),
        }
      );

      if (!initRes.ok) {
        const errData = (await initRes.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        res.status(initRes.status).json({
          error:
            errData.error?.message ||
            `YouTube upload initialization failed (HTTP ${initRes.status}).`,
        });
        return;
      }

      const uploadUrl = initRes.headers.get('location');
      if (
        !uploadUrl ||
        (!uploadUrl.startsWith('https://www.googleapis.com/') &&
          !uploadUrl.startsWith('https://upload.youtube.com/'))
      ) {
        res.status(502).json({
          error: 'YouTube API did not return a valid resumable upload URL.',
        });
        return;
      }

      // Clean expired sessions
      const now = Date.now();
      for (const [k, v] of uploadSessions.entries()) {
        if (v.expiresAt < now) uploadSessions.delete(k);
      }

      const uploadSessionId = crypto.randomUUID();
      uploadSessions.set(uploadSessionId, {
        uploadUrl,
        channelTitle,
        channelHandle,
        mimeType: String(mimeType || 'video/mp4'),
        expiresAt: now + 15 * 60_000,
      });

      res.json({
        uploadSessionId,
        channelTitle,
        channelHandle,
        scheduledIso,
      });
    } catch (error: unknown) {
      console.error('YouTube upload init error:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to initialize YouTube upload.',
      });
    }
  });

  app.post(
    '/api/youtube/upload/binary',
    express.raw({ type: 'application/octet-stream', limit: '250mb' }),
    async (req: Request, res: Response) => {
      try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
          res.status(401).json({ error: 'Missing OAuth Bearer token.' });
          return;
        }
        const accessToken = authHeader.slice(7).trim();
        const sessionId = String(req.headers['x-upload-session-id'] || '');
        const session = uploadSessions.get(sessionId);
        if (!session || session.expiresAt < Date.now()) {
          uploadSessions.delete(sessionId);
          res.status(400).json({ error: 'Upload session expired or invalid.' });
          return;
        }
        uploadSessions.delete(sessionId);

        const videoBuffer = req.body as Buffer;
        if (!Buffer.isBuffer(videoBuffer) || videoBuffer.length === 0) {
          res.status(400).json({ error: 'Empty video binary payload.' });
          return;
        }

        const putRes = await fetch(session.uploadUrl, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': session.mimeType,
            'Content-Length': String(videoBuffer.length),
          },
          body: new Uint8Array(videoBuffer),
        });

        const uploaded = (await putRes.json().catch(() => ({}))) as {
          id?: string;
          status?: { privacyStatus?: string; publishAt?: string };
          error?: { message?: string };
        };

        if (!putRes.ok || !uploaded.id) {
          res.status(putRes.status || 502).json({
            error:
              uploaded.error?.message ||
              `YouTube video upload failed (HTTP ${putRes.status}).`,
          });
          return;
        }

        res.json({
          publishId: uploaded.id,
          videoId: uploaded.id,
          youtubeUrl: `https://www.youtube.com/watch?v=${uploaded.id}`,
          studioUrl: `https://studio.youtube.com/video/${uploaded.id}/edit`,
          channelTitle: session.channelTitle,
          channelHandle: session.channelHandle,
          publishedAt: new Date().toISOString(),
          scheduledIso:
            uploaded.status?.publishAt || new Date().toISOString(),
          status: uploaded.status?.publishAt ? 'Scheduled' : 'Uploaded',
        });
      } catch (error: unknown) {
        console.error('YouTube binary upload error:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Failed to upload video to YouTube.',
        });
      }
    }
  );

  app.post('/api/youtube/publish', (req: Request, res: Response) => {
    const payload = req.body ?? {};
    const {
      title,
      description,
      tags,
      hashtags,
      category,
      thumbnailPrompt,
      scheduledDate,
      scheduledTime,
      timezone,
      videoUrl,
    } = payload;

    if (!title || !description || !scheduledDate || !scheduledTime) {
      res.status(400).json({
        error:
          'Title, description, scheduledDate, and scheduledTime are required.',
      });
      return;
    }

    const publishId = `yt_pkg_${Date.now().toString(36)}`;
    const scheduledIso = `${scheduledDate}T${scheduledTime}:00`;

    res.json({
      publishId,
      publishedAt: new Date().toISOString(),
      scheduledIso,
      status: 'Scheduled',
      payload: {
        title,
        description,
        tags: Array.isArray(tags) ? tags : [],
        hashtags: Array.isArray(hashtags) ? hashtags : [],
        category: category || 'Education',
        thumbnailPrompt: thumbnailPrompt || '',
        scheduledDate,
        scheduledTime,
        timezone: timezone || 'UTC',
        videoUrl: videoUrl || '',
      },
    });
  });

  interface FinalizeJob {
    tempDir: string;
    videoPath: string;
    audioPath: string;
    outputPath: string;
    expiresAt: number;
  }
  const finalizeJobs = new Map<string, FinalizeJob>();

  async function runFfmpegFinalize(
    inputVideoPath: string,
    inputAudioPath: string | null,
    outputMp4Path: string
  ): Promise<Buffer> {
    let canCopyVideo = false;
    try {
      const { stdout } = await execFileAsync(
        'ffprobe',
        [
          '-v',
          'error',
          '-select_streams',
          'v:0',
          '-show_entries',
          'stream=codec_name,pix_fmt',
          '-of',
          'json',
          inputVideoPath,
        ],
        { timeout: 15000 }
      );
      const parsed = JSON.parse(stdout || '{}') as {
        streams?: Array<{ codec_name?: string; pix_fmt?: string }>;
      };
      const vStream = parsed.streams?.[0];
      canCopyVideo =
        vStream?.codec_name === 'h264' && vStream?.pix_fmt === 'yuv420p';
    } catch {
      canCopyVideo = false;
    }

    const videoArgs = canCopyVideo
      ? ['-c:v', 'copy']
      : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p'];

    const ffmpegArgs = inputAudioPath
      ? [
          '-y',
          '-i',
          inputVideoPath,
          '-i',
          inputAudioPath,
          '-map',
          '0:v:0',
          '-map',
          '1:a:0',
          ...videoArgs,
          '-c:a',
          'aac',
          '-profile:a',
          'aac_low',
          '-b:a',
          '160k',
          '-ar',
          '48000',
          '-ac',
          '2',
          '-movflags',
          '+faststart',
          '-shortest',
          outputMp4Path,
        ]
      : [
          '-y',
          '-i',
          inputVideoPath,
          '-map',
          '0:v:0',
          '-an',
          ...videoArgs,
          '-movflags',
          '+faststart',
          outputMp4Path,
        ];

    await execFileAsync('ffmpeg', ffmpegArgs, {
      timeout: 180000,
      maxBuffer: 10 * 1024 * 1024,
    });

    const finalMp4 = await fs.promises.readFile(outputMp4Path);
    if (finalMp4.length < 1024) {
      throw new Error('FFmpeg produced an empty MP4 output.');
    }
    return finalMp4;
  }

  app.post('/api/video/finalize-mp4/init', async (req: Request, res: Response) => {
    try {
      const now = Date.now();
      for (const [id, job] of finalizeJobs.entries()) {
        if (job.expiresAt < now) {
          finalizeJobs.delete(id);
          void fs.promises.rm(job.tempDir, { recursive: true, force: true }).catch(() => {});
        }
      }

      const videoExt = req.body?.videoExt === 'webm' ? 'webm' : 'mp4';
      const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'bkvc-mux-'));
      const jobId = crypto.randomUUID();
      finalizeJobs.set(jobId, {
        tempDir,
        videoPath: path.join(tempDir, `input.${videoExt}`),
        audioPath: path.join(tempDir, 'audio.wav'),
        outputPath: path.join(tempDir, 'output.mp4'),
        expiresAt: now + 15 * 60_000,
      });

      res.json({ jobId });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  app.post(
    '/api/video/finalize-mp4/chunk',
    express.raw({ type: 'application/octet-stream', limit: '16mb' }),
    async (req: Request, res: Response) => {
      try {
        const jobId = String(req.headers['x-job-id'] || '');
        const part = req.headers['x-part'] === 'audio' ? 'audio' : 'video';
        const job = finalizeJobs.get(jobId);
        if (!job) {
          res.status(404).json({ error: 'Finalize job not found or expired.' });
          return;
        }
        const chunk = req.body as Buffer;
        if (!Buffer.isBuffer(chunk) || chunk.length === 0) {
          res.status(400).json({ error: 'Empty chunk payload.' });
          return;
        }
        const targetPath = part === 'audio' ? job.audioPath : job.videoPath;
        await fs.promises.appendFile(targetPath, chunk);
        res.json({ ok: true, bytes: chunk.length });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        res.status(500).json({ error: msg });
      }
    }
  );

  app.post('/api/video/finalize-mp4/complete', async (req: Request, res: Response) => {
    const jobId = String(req.body?.jobId || '');
    const stripAudio = Boolean(req.body?.stripAudio);
    const job = finalizeJobs.get(jobId);
    if (!job) {
      res.status(404).json({ error: 'Finalize job not found or expired.' });
      return;
    }
    finalizeJobs.delete(jobId);

    try {
      const hasAudio = !stripAudio && fs.existsSync(job.audioPath);
      const finalMp4 = await runFfmpegFinalize(
        job.videoPath,
        hasAudio ? job.audioPath : null,
        job.outputPath
      );
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Length', String(finalMp4.length));
      res.send(finalMp4);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const missingBinary = msg.includes('ENOENT');
      console.warn('Server MP4 finalization skipped:', msg);
      res.status(missingBinary ? 501 : 500).json({
        error: missingBinary ? 'ffmpeg unavailable' : msg,
      });
    } finally {
      await fs.promises.rm(job.tempDir, { recursive: true, force: true }).catch(() => {});
    }
  });

  app.post(
    '/api/video/finalize-mp4',
    express.raw({ type: 'application/octet-stream', limit: '250mb' }),
    async (req: Request, res: Response) => {
      let tempDir: string | null = null;
      try {
        const body = req.body as Buffer;
        if (!Buffer.isBuffer(body) || body.length < 256) {
          res.status(400).json({ error: 'Invalid binary payload.' });
          return;
        }

        const videoLen = body.readUInt32LE(0);
        if (videoLen < 128 || 4 + videoLen + 44 > body.length) {
          res.status(400).json({ error: 'Malformed video/audio frame header.' });
          return;
        }

        const videoExt = req.headers['x-video-ext'] === 'webm' ? 'webm' : 'mp4';
        const videoBytes = body.subarray(4, 4 + videoLen);
        const wavBytes = body.subarray(4 + videoLen);

        tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'bkvc-mux-'));
        const inputVideoPath = path.join(tempDir, `input.${videoExt}`);
        const inputAudioPath = path.join(tempDir, 'audio.wav');
        const outputMp4Path = path.join(tempDir, 'output.mp4');

        await Promise.all([
          fs.promises.writeFile(inputVideoPath, videoBytes),
          fs.promises.writeFile(inputAudioPath, wavBytes),
        ]);

        const finalMp4 = await runFfmpegFinalize(
          inputVideoPath,
          inputAudioPath,
          outputMp4Path
        );

        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Content-Length', String(finalMp4.length));
        res.send(finalMp4);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        const missingBinary = msg.includes('ENOENT');
        console.warn('Server MP4 finalization skipped:', msg);
        res.status(missingBinary ? 501 : 500).json({
          error: missingBinary ? 'ffmpeg unavailable' : msg,
        });
      } finally {
        if (tempDir) {
          await fs.promises.rm(tempDir, { recursive: true, force: true }).catch(() => {});
        }
      }
    }
  );

  app.post(
    '/api/shorts/save-output',
    express.raw({ type: 'application/octet-stream', limit: '250mb' }),
    async (req: Request, res: Response) => {
      try {
        const body = req.body as Buffer;
        if (!Buffer.isBuffer(body) || body.length < 256) {
          res.status(400).json({ error: 'Invalid video payload.' });
          return;
        }
        const outputDir = path.resolve(__dirname, 'public', 'output');
        await fs.promises.mkdir(outputDir, { recursive: true });
        const filePath = path.join(outputDir, 'david_and_goliath_short.mp4');
        await fs.promises.writeFile(filePath, body);
        res.json({ ok: true, path: '/public/output/david_and_goliath_short.mp4' });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        res.status(500).json({ error: msg });
      }
    }
  );

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*all', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bible Kids Video Creator server listening on port ${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
