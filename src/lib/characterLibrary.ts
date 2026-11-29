export interface CharacterProfile {
  id: string;
  name: string;
  description: string;
  kind: 'human' | 'boy' | 'girl' | 'shepherd' | 'animal';
  referenceImage?: string;
  appearance: {
    hair: string;
    clothing: string;
    body: string;
    facialFeatures: string;
  };
  defaultPose: string;
  animations: string[];
  expressions: string[];
  voiceProfile: string;
  riveAsset?: string;
}

export const CHARACTER_LIBRARY: CharacterProfile[] = [
  {
    id: 'jesus',
    name: 'Jesus',
    description: 'A warm, gentle teacher with a peaceful presence.',
    kind: 'human',
    appearance: {
      hair: 'Shoulder-length dark brown hair',
      clothing: 'Cream robe with a muted blue sash',
      body: 'Standing adult figure',
      facialFeatures: 'Kind eyes and a gentle smile',
    },
    defaultPose: 'standing',
    animations: ['standing', 'walking', 'talking', 'praying', 'open_arms', 'blessing'],
    expressions: ['peaceful', 'happy', 'thoughtful', 'surprised'],
    voiceProfile: 'Warm Narrator',
  },
  {
    id: 'moses',
    name: 'Moses',
    description: 'A courageous biblical leader.',
    kind: 'human',
    appearance: {
      hair: 'Silver beard and dark hair',
      clothing: 'Sand-colored mantle',
      body: 'Strong adult figure',
      facialFeatures: 'Focused, compassionate eyes',
    },
    defaultPose: 'standing',
    animations: ['standing', 'walking', 'raising_hands', 'pointing', 'praying'],
    expressions: ['brave', 'peaceful', 'afraid', 'thoughtful'],
    voiceProfile: 'Boy Character',
  },
  {
    id: 'david',
    name: 'David',
    description: 'A brave young shepherd.',
    kind: 'human',
    appearance: {
      hair: 'Short brown curls',
      clothing: 'Brown shepherd tunic',
      body: 'Slender young figure',
      facialFeatures: 'Bright, determined eyes',
    },
    defaultPose: 'standing',
    animations: ['walking', 'running', 'standing', 'pointing', 'praying'],
    expressions: ['brave', 'happy', 'surprised', 'peaceful'],
    voiceProfile: 'Boy Character',
  },
  {
    id: 'goliath',
    name: 'Goliath',
    description: 'A tall armored warrior.',
    kind: 'human',
    appearance: {
      hair: 'Short dark hair',
      clothing: 'Bronze armor',
      body: 'Very tall and broad',
      facialFeatures: 'Strong, intense expression',
    },
    defaultPose: 'standing',
    animations: ['standing', 'walking', 'pointing', 'turning'],
    expressions: ['angry', 'surprised', 'afraid'],
    voiceProfile: 'Animal Character',
  },
];

export function getCharacterProfile(id: string): CharacterProfile | undefined {
  return CHARACTER_LIBRARY.find((character) => character.id === id);
}
