import type {
  AnimationPlanCharacter,
  CameraMove,
  CharacterAction,
  CharacterMood,
  GeneratedStory,
  SceneAnimationPlan,
  SceneCharacter,
  SceneEnvironment,
  SceneCharacterKind,
  ScenicFocus,
  StoryScene,
  TransitionType,
} from '../types/story';

const ENVIRONMENTS = new Set<SceneEnvironment>([
  'meadow',
  'village',
  'waterfront',
  'desert_oasis',
  'starry_night',
  'hilltop',
  'garden',
  'rainbow_sky',
  'desert',
  'mountain',
  'river',
  'sea',
  'forest',
  'palace',
  'temple',
  'house_interior',
  'road',
  'night_sky',
  'storm',
  'pasture',
  'cave',
]);

const CAMERA_MOVES = new Set<CameraMove>([
  'pan_right',
  'pan_left',
  'pan_up',
  'pan_down',
  'zoom_in',
  'zoom_out',
  'dolly_follow',
  'crane_up',
  'follow_character',
  'focus_character',
  'hold',
]);

const ACTIONS = new Set<CharacterAction>([
  'walking',
  'running',
  'standing',
  'idle',
  'sitting',
  'kneeling',
  'waving',
  'pointing',
  'raising_hands',
  'open_arms',
  'talking',
  'teaching',
  'turning',
  'looking_left',
  'looking_right',
  'looking_up',
  'looking_down',
  'comforting',
  'giving',
  'receiving',
  'helping',
  'hugging',
  'jumping',
  'praying',
  'celebrating',
  'flying',
  'swimming',
  'listening',
]);

const MOODS = new Set<CharacterMood>([
  'happy',
  'curious',
  'amazed',
  'gentle',
  'brave',
  'joyful',
  'sad',
  'surprised',
  'afraid',
  'angry',
  'peaceful',
  'thoughtful',
  'crying',
  'neutral',
]);

const TRANSITIONS = new Set<TransitionType>([
  'iris_open',
  'cross_dissolve',
  'wipe_horizon',
  'sunburst',
]);

const PROPS = new Set<ScenicFocus>([
  'none',
  'rainbow_arc',
  'wooden_ark',
  'fishing_boat',
  'glowing_star',
  'shepherd_hills',
  'stone_bridge',
  'olive_tree',
  'flower_arch',
  'lantern_village',
  'desert_palms',
  'mountain_sunrise',
  'loaves_and_fish',
  'golden_harp',
  'manger_cradle',
  'sycamore_tree',
  'stone_well',
  'lions_den',
]);

type PlanningScene = Pick<
  StoryScene,
  'sceneNumber' | 'title' | 'environment' | 'duration' | 'cameraMove' | 'transitionIn' | 'characters'
> &
  Partial<
    Pick<
      StoryScene,
      | 'narration'
      | 'narrationSegment'
      | 'imagePrompt'
      | 'visualDescription'
      | 'scenicFocus'
      | 'storyProps'
      | 'timeOfDay'
      | 'weatherEffect'
    >
  >;

const CHARACTER_KINDS = new Set<SceneCharacterKind>([
  'boy',
  'girl',
  'shepherd',
  'lamb',
  'dove',
  'lion',
  'fish',
  'donkey',
  'angel',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function parsePlanningScene(value: unknown, index: number): PlanningScene {
  const raw = isRecord(value) ? value : {};
  const rawCharacters = Array.isArray(raw.characters) ? raw.characters : [];
  const characters = rawCharacters.flatMap((candidate, characterIndex) => {
    if (!isRecord(candidate) || typeof candidate.name !== 'string' || !candidate.name.trim()) {
      return [];
    }
    const startX =
      typeof candidate.startX === 'number' && Number.isFinite(candidate.startX)
        ? Math.min(0.9, Math.max(0.1, candidate.startX))
        : 0.38 + characterIndex * 0.12;
    const endX =
      typeof candidate.endX === 'number' && Number.isFinite(candidate.endX)
        ? Math.min(0.9, Math.max(0.1, candidate.endX))
        : startX;
    const kind =
      typeof candidate.kind === 'string' &&
      CHARACTER_KINDS.has(candidate.kind as SceneCharacterKind)
        ? (candidate.kind as SceneCharacterKind)
        : 'boy';
    const action =
      typeof candidate.action === 'string' &&
      ACTIONS.has(candidate.action.toLowerCase() as CharacterAction)
        ? (candidate.action.toLowerCase() as CharacterAction)
        : 'listening';
    const mood =
      typeof candidate.mood === 'string' &&
      MOODS.has(candidate.mood.toLowerCase() as CharacterMood)
        ? (candidate.mood.toLowerCase() as CharacterMood)
        : 'neutral';
    return [{
      name: candidate.name.trim(),
      kind,
      action,
      mood,
      primaryColor:
        typeof candidate.primaryColor === 'string' &&
        /^#[0-9a-f]{6}$/i.test(candidate.primaryColor)
          ? candidate.primaryColor
          : '#3B82F6',
      startX,
      endX,
    }];
  });
  const environment =
    typeof raw.environment === 'string' && ENVIRONMENTS.has(raw.environment as SceneEnvironment)
      ? (raw.environment as SceneEnvironment)
      : 'meadow';
  const cameraMove =
    typeof raw.cameraMove === 'string' && CAMERA_MOVES.has(raw.cameraMove as CameraMove)
      ? (raw.cameraMove as CameraMove)
      : 'zoom_in';
  const transitionIn =
    typeof raw.transitionIn === 'string' &&
    TRANSITIONS.has(raw.transitionIn as TransitionType)
      ? (raw.transitionIn as TransitionType)
      : 'cross_dissolve';

  return {
    sceneNumber:
      typeof raw.sceneNumber === 'number' && Number.isFinite(raw.sceneNumber)
        ? raw.sceneNumber
        : index + 1,
    title: typeof raw.title === 'string' ? raw.title : '',
    narration: typeof raw.narration === 'string' ? raw.narration : '',
    narrationSegment:
      typeof raw.narrationSegment === 'string' ? raw.narrationSegment : '',
    imagePrompt: typeof raw.imagePrompt === 'string' ? raw.imagePrompt : '',
    visualDescription:
      typeof raw.visualDescription === 'string' ? raw.visualDescription : '',
    environment,
    duration:
      typeof raw.duration === 'number' && Number.isFinite(raw.duration) && raw.duration > 0
        ? Math.min(600, raw.duration)
        : 8,
    cameraMove,
    transitionIn,
    scenicFocus:
      typeof raw.scenicFocus === 'string' && PROPS.has(raw.scenicFocus as ScenicFocus)
        ? (raw.scenicFocus as ScenicFocus)
        : 'none',
    storyProps: Array.isArray(raw.storyProps)
      ? raw.storyProps.filter(
          (prop): prop is ScenicFocus =>
            typeof prop === 'string' && PROPS.has(prop as ScenicFocus)
        )
      : [],
    timeOfDay:
      raw.timeOfDay === 'morning' ||
      raw.timeOfDay === 'golden_hour' ||
      raw.timeOfDay === 'noon' ||
      raw.timeOfDay === 'twilight' ||
      raw.timeOfDay === 'starlight'
        ? raw.timeOfDay
        : 'golden_hour',
    weatherEffect:
      raw.weatherEffect === 'sunbeams' ||
      raw.weatherEffect === 'fireflies' ||
      raw.weatherEffect === 'petals' ||
      raw.weatherEffect === 'rain_to_rainbow' ||
      raw.weatherEffect === 'ripples' ||
      raw.weatherEffect === 'sparkles'
        ? raw.weatherEffect
        : 'sunbeams',
    characters,
  };
}

function normalizeId(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function sceneText(scene: Partial<PlanningScene>): string {
  return [
    scene.title,
    scene.narration,
    scene.narrationSegment,
    scene.imagePrompt,
    scene.visualDescription,
  ]
    .filter((value): value is string => typeof value === 'string')
    .join(' ')
    .toLowerCase();
}

function childHasExplicitMovement(text: string): boolean {
  const child = String.raw`(?:child(?:ren)?|kid(?:s)?|boy(?:s)?|girl(?:s)?)`;
  const movement = String.raw`(?:follow\w*|walk\w*|run\w*|approach\w*|arriv\w*|enter\w*|journey\w*|travel\w*)`;
  return (
    new RegExp(
      String.raw`\b${child}\b(?:\s+(?:happily|joyfully|slowly|quickly|excitedly|together))*\s+(?:(?:are|is|begin to|start to)\s+)?\b${movement}\b`
    ).test(text) ||
    new RegExp(
      String.raw`\b${movement}\b[^.!?]{0,28}\bwith\s+(?:the\s+)?${child}\b`
    ).test(text)
  );
}

export function inferSceneEnvironment(
  scene: Partial<PlanningScene>
): SceneEnvironment {
  const text = sceneText(scene);
  const rules: Array<[RegExp, SceneEnvironment]> = [
    [/\b(storm|thunder|lightning|heavy rain|rough waves|tempest)\b/, 'storm'],
    [/\b(cave|lions? den|rocky den)\b/, 'cave'],
    [/\b(temple|synagogue|altar|holy place)\b/, 'temple'],
    [/\b(palace|royal court|throne room|king's court)\b/, 'palace'],
    [/\b(house|home|room|indoors|interior|supper|dinner table|hearth)\b/, 'house_interior'],
    [/\b(pasture|shepherd|sheep|flock|lambs?)\b/, 'pasture'],
    [/\b(river|riverbank|stream|brook|waterfall|river's edge)\b/, 'river'],
    [/\b(sea|ocean|lake|lakeshore|boat|ark|harbor|shore|waves)\b/, 'sea'],
    [/\b(desert|oasis|sand dunes?|caravan)\b/, 'desert'],
    [/\b(mountain|mountaintop|hilltop|hillside|cliff)\b/, 'mountain'],
    [/\b(forest|woodland|woods|grove|pine trees)\b/, 'forest'],
    [/\b(garden|orchard|vineyard|flower beds?|olive grove)\b/, 'garden'],
    [/\b(road|path|journey|travel\w*|follow\w* along)\b/, 'road'],
    [/\b(village|town|market|street|city gate|courtyard)\b/, 'village'],
    [/\b(night|starlight|starry sky|lantern|dark path|evening)\b/, 'night_sky'],
  ];
  const match = rules.find(([pattern]) => pattern.test(text));
  if (match) return match[1];
  return scene.environment && ENVIRONMENTS.has(scene.environment)
    ? scene.environment
    : 'meadow';
}

function inferProps(scene: Partial<PlanningScene>): ScenicFocus[] {
  const text = sceneText(scene);
  const props: ScenicFocus[] = [];
  const candidates: Array<[RegExp, ScenicFocus]> = [
    [/\b(rainbow)\b/, 'rainbow_arc'],
    [/\b(ark|flood)\b/, 'wooden_ark'],
    [/\b(boat|storm|sea|lake|waves|fishing)\b/, 'fishing_boat'],
    [/\b(star|night|lantern)\b/, 'glowing_star'],
    [/\b(sheep|lamb|shepherd|pasture)\b/, 'shepherd_hills'],
    [/\b(bridge|river|stream)\b/, 'stone_bridge'],
    [/\b(olive|tree|branch)\b/, 'olive_tree'],
    [/\b(flower|garden|vineyard)\b/, 'flower_arch'],
    [/\b(village|lantern|market|town)\b/, 'lantern_village'],
    [/\b(desert|oasis|palm)\b/, 'desert_palms'],
    [/\b(mountain|hill|sunrise)\b/, 'mountain_sunrise'],
    [/\b(loaves|bread|basket|fish)\b/, 'loaves_and_fish'],
    [/\b(harp|lyre|song|sling)\b/, 'golden_harp'],
    [/\b(manger|bethlehem|stable)\b/, 'manger_cradle'],
    [/\b(sycamore|zacchaeus|climbed)\b/, 'sycamore_tree'],
    [/\b(well|jar|pitcher)\b/, 'stone_well'],
    [/\b(den|cave|daniel|lion)\b/, 'lions_den'],
  ];
  for (const [pattern, prop] of candidates) {
    if (pattern.test(text)) props.push(prop);
  }
  for (const prop of scene.storyProps ?? []) {
    if (prop !== 'none' && PROPS.has(prop) && !props.includes(prop)) props.push(prop);
  }
  if (scene.scenicFocus && scene.scenicFocus !== 'none' && !props.includes(scene.scenicFocus)) {
    props.push(scene.scenicFocus);
  }
  return props.slice(0, 4);
}

function characterAction(scene: Partial<PlanningScene>, character: SceneCharacter): CharacterAction {
  const text = sceneText(scene);
  const name = character.name.toLowerCase();
  const child = /\b(child|children|boy|girl|kid)\b/.test(`${name} ${character.kind}`);
  const childMovement = childHasExplicitMovement(text);

  if (/\b(pray|praying|prayer|kneel)\b/.test(text)) return 'praying';
  if (/\b(follow\w*|walk\w*|approach\w*|arriv\w*|enter\w*|journey|travel\w*)\b/.test(text)) {
    return child && !childMovement ? 'listening' : 'walking';
  }
  if (/\b(teach\w*|lesson|explain\w*|welcom\w*|invit\w*)\b/.test(text)) {
    return child ? 'listening' : 'teaching';
  }
  if (/\b(giv\w*|shar\w*|offer\w*|hand(?:s|ed)? over)\b/.test(text)) {
    return child ? 'receiving' : 'giving';
  }
  if (/\b(help\w*|comfort\w*|heal\w*|care for)\b/.test(text)) {
    return 'helping';
  }
  if (/\b(wav\w*|greet\w*)\b/.test(text)) return 'waving';
  if (/\b(point\w*|show\w*|guid\w*)\b/.test(text)) return child ? 'listening' : 'pointing';
  if (/\b(sit|sitting)\b/.test(text)) return 'sitting';
  if (/\b(kneel|kneeling)\b/.test(text)) return 'kneeling';
  if (/\b(afraid|fear|frightened|worried|storm|danger)\b/.test(text)) return child ? 'listening' : 'turning';
  if (/\b(surpris\w*|amaz\w*|wonder\w*)\b/.test(text)) return 'turning';
  if (/\b(celebrat\w*|joyful|happily|rejoic\w*|smil\w*)\b/.test(text)) return 'celebrating';
  if (/\b(talk\w*|say|said|speak\w*|tell\w*)\b/.test(text)) {
    return child ? 'listening' : 'talking';
  }

  return ACTIONS.has(character.action) ? character.action : 'listening';
}

function characterMood(scene: Partial<PlanningScene>, character: SceneCharacter): CharacterMood {
  const text = sceneText(scene);
  if (/\b(afraid|fear|frighten\w*|scared|worr\w*|storm)\b/.test(text)) return 'afraid';
  if (/\b(sad|sorrow|cry|tears|lonely)\b/.test(text)) return 'sad';
  if (/\b(surpris\w*|amaz\w*|wonder\w*)\b/.test(text)) return 'surprised';
  if (/\b(angry|anger|furious)\b/.test(text)) return 'angry';
  if (/\b(happy|joyful|happily|rejoic\w*|celebrat\w*|smil\w*)\b/.test(text)) return 'joyful';
  if (/\b(teach\w*|lesson|thought|consider|listen\w*)\b/.test(text)) return 'thoughtful';
  if (/\b(peaceful|calm|gentle|welcom\w*|kind)\b/.test(text)) return 'peaceful';
  return MOODS.has(character.mood) ? character.mood : 'neutral';
}

function hasExplicitActionCue(scene: Partial<PlanningScene>): boolean {
  return /\b(pray\w*|prayer|kneel\w*|follow\w*|walk\w*|approach\w*|arriv\w*|enter\w*|journey|travel\w*|teach\w*|lesson|explain\w*|welcom\w*|invit\w*|giv\w*|shar\w*|offer\w*|hand(?:s|ed)? over|help\w*|comfort\w*|heal\w*|care for|wav\w*|greet\w*|point\w*|show\w*|guid\w*|sit\w*|afraid|fear|frighten\w*|scared|worr\w*|surpris\w*|amaz\w*|wonder\w*|celebrat\w*|joyful|happily|rejoic\w*|smil\w*|talk\w*|say|said|speak\w*|tell\w*)\b/.test(
    sceneText(scene)
  );
}

function explicitCameraMove(scene: Partial<PlanningScene>): CameraMove | null {
  const text = sceneText(scene);
  const directives: Array<[RegExp, CameraMove]> = [
    [/\bzoom(?:s|ed|ing)?\s+out\b/, 'zoom_out'],
    [/\bzoom(?:s|ed|ing)?\s+in\b/, 'zoom_in'],
    [/\bpan(?:s|ning)?\s+right\b/, 'pan_right'],
    [/\bpan(?:s|ning)?\s+left\b/, 'pan_left'],
    [/\bpan(?:s|ning)?\s+up\b/, 'pan_up'],
    [/\bpan(?:s|ning)?\s+down\b/, 'pan_down'],
  ];
  return directives.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}

function fallbackCameraMove(
  scene: Partial<PlanningScene>,
  environment: SceneEnvironment,
  index: number
): CameraMove {
  const text = sceneText(scene);
  const explicitMove = explicitCameraMove(scene);
  if (explicitMove) return explicitMove;
  if (index === 0 || /\b(establishing|arriv\w*|enter\w*|walk\w* into)\b/.test(text)) {
    return 'pan_right';
  }
  if (/\b(ending|final|lesson|remember|home|happily|together)\b/.test(text)) {
    return 'zoom_out';
  }
  if (/\b(follow\w*|walk\w*|approach\w*|journey|travel\w*)\b/.test(text)) return 'follow_character';
  if (/\b(teach\w*|welcom\w*|bless\w*|important|reveal|face|look at)\b/.test(text)) {
    return 'focus_character';
  }
  if (environment === 'storm') return 'pan_down';
  if (environment === 'night_sky') return 'pan_up';
  if (scene.cameraMove && CAMERA_MOVES.has(scene.cameraMove)) return scene.cameraMove;
  return index % 2 === 0 ? 'zoom_in' : 'pan_left';
}

function toUnitPosition(value: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(0.9, Math.max(0.1, value)) : fallback;
}

function fallbackCharacters(scene: Partial<PlanningScene>): AnimationPlanCharacter[] {
  const characters = Array.isArray(scene.characters) ? scene.characters : [];
  return characters.map((character, index) => {
    const position = index / Math.max(1, characters.length - 1);
    const startX = toUnitPosition(character.startX, 0.38 + position * 0.24);
    const action = characterAction(scene, character);
    let endX = toUnitPosition(character.endX, startX);
    if (action === 'walking' && Math.abs(endX - startX) < 0.08) {
      const direction = /\b(left|toward the left|west)\b/.test(sceneText(scene)) ? -1 : 1;
      endX = toUnitPosition(startX + direction * 0.14, startX);
    }
    return {
      characterId: normalizeId(character.name),
      action,
      direction: endX < startX ? 'left' : endX > startX ? 'right' : 'none',
      emotion: characterMood(scene, character),
      gesture:
        action === 'teaching'
          ? 'open_arms'
          : action === 'giving' || action === 'helping'
            ? 'reaching'
            : action === 'celebrating'
              ? 'raising_hands'
              : 'none',
      movementSpeed: 'slow',
      lookAt: action === 'listening' ? 'speaker' : 'story_focus',
      position: { startX, endX },
    };
  });
}

export function createFallbackAnimationPlan(
  scene: Partial<PlanningScene>,
  index = 0
): SceneAnimationPlan {
  const environment = inferSceneEnvironment(scene);
  const text = sceneText(scene);
  const ending = /\b(ending|final|lesson|remember|happily|together)\b/.test(text);
  return {
    sceneId: `scene_${String(scene.sceneNumber || index + 1).padStart(2, '0')}`,
    camera: {
      shot: index === 0 || ending ? 'wide' : /\b(teach|welcome|face|important)\b/.test(text) ? 'close_up' : 'medium',
      movement: fallbackCameraMove(scene, environment, index),
      duration: Math.max(1, Number(scene.duration) || 8),
      focusCharacterId: fallbackCharacters(scene)[0]?.characterId,
    },
    characters: fallbackCharacters(scene),
    environment: {
      location: environment,
      wind: environment === 'storm' ? 'strong' : 'gentle',
      clouds: environment === 'storm' ? 'storm' : 'slow_movement',
    },
    props: inferProps(scene),
    transition:
      scene.transitionIn && TRANSITIONS.has(scene.transitionIn)
        ? scene.transitionIn
        : 'cross_dissolve',
  };
}

function validPosition(value: unknown): value is { startX: number; endX: number } {
  return (
    isRecord(value) &&
    typeof value.startX === 'number' &&
    Number.isFinite(value.startX) &&
    value.startX >= 0 &&
    value.startX <= 1 &&
    typeof value.endX === 'number' &&
    Number.isFinite(value.endX) &&
    value.endX >= 0 &&
    value.endX <= 1
  );
}

export function normalizeAnimationPlans(
  value: unknown,
  scenes: PlanningScene[]
): SceneAnimationPlan[] | null {
  if (!Array.isArray(value) || value.length !== scenes.length) return null;

  return scenes.map((scene, index) => {
    const fallback = createFallbackAnimationPlan(scene, index);
    const candidate = value[index];
    if (!isRecord(candidate)) return fallback;

    const rawCamera = isRecord(candidate.camera) ? candidate.camera : {};
    const rawEnvironment = isRecord(candidate.environment) ? candidate.environment : {};
    const rawCharacters = Array.isArray(candidate.characters) ? candidate.characters : [];
    const fallbackById = new Map(
      fallback.characters.map((character) => [character.characterId, character])
    );
    const normalizedCharacters = rawCharacters
      .filter(isRecord)
      .map((raw): AnimationPlanCharacter | null => {
        const characterId =
          typeof raw.characterId === 'string' ? normalizeId(raw.characterId) : '';
        const previous = fallbackById.get(characterId);
        if (!previous) return null;
        const candidateAction =
          typeof raw.action === 'string' && ACTIONS.has(raw.action.toLowerCase() as CharacterAction)
            ? (raw.action.toLowerCase() as CharacterAction)
            : previous.action;
        const action = hasExplicitActionCue(scene) ? previous.action : candidateAction;
        return {
          ...previous,
          action,
          direction:
            raw.direction === 'left' || raw.direction === 'right' || raw.direction === 'none'
              ? raw.direction
              : previous.direction,
          emotion:
            typeof raw.emotion === 'string' && MOODS.has(raw.emotion.toLowerCase() as CharacterMood)
              ? raw.emotion.toLowerCase()
              : previous.emotion,
          gesture: typeof raw.gesture === 'string' ? raw.gesture : previous.gesture,
          movementSpeed:
            raw.movementSpeed === 'slow' || raw.movementSpeed === 'medium' || raw.movementSpeed === 'fast'
              ? raw.movementSpeed
              : previous.movementSpeed,
          lookAt: typeof raw.lookAt === 'string' ? raw.lookAt : previous.lookAt,
          position: validPosition(raw.position) ? raw.position : previous.position,
        };
      })
      .filter((character): character is AnimationPlanCharacter => character !== null);
    const normalizedById = new Map(
      normalizedCharacters.map((character) => [character.characterId, character])
    );

    return {
      sceneId: typeof candidate.sceneId === 'string' ? candidate.sceneId : fallback.sceneId,
      camera: {
        shot:
          rawCamera.shot === 'wide' || rawCamera.shot === 'medium' || rawCamera.shot === 'close_up'
            ? rawCamera.shot
            : fallback.camera.shot,
        movement:
          explicitCameraMove(scene) ??
          (typeof rawCamera.movement === 'string' &&
          CAMERA_MOVES.has(rawCamera.movement as CameraMove)
            ? (rawCamera.movement as CameraMove)
            : fallback.camera.movement),
        duration:
          typeof rawCamera.duration === 'number' &&
          Number.isFinite(rawCamera.duration) &&
          rawCamera.duration > 0 &&
          rawCamera.duration <= 600
            ? rawCamera.duration
            : fallback.camera.duration,
        focusCharacterId:
          typeof rawCamera.focusCharacterId === 'string' &&
          fallbackById.has(normalizeId(rawCamera.focusCharacterId))
            ? normalizeId(rawCamera.focusCharacterId)
            : fallback.camera.focusCharacterId,
      },
      characters: fallback.characters.map(
        (character) => normalizedById.get(character.characterId) ?? character
      ),
      environment: {
        location:
          typeof rawEnvironment.location === 'string' &&
          ENVIRONMENTS.has(rawEnvironment.location as SceneEnvironment)
            ? (rawEnvironment.location as SceneEnvironment)
            : fallback.environment.location,
        wind:
          rawEnvironment.wind === 'none' ||
          rawEnvironment.wind === 'gentle' ||
          rawEnvironment.wind === 'strong'
            ? rawEnvironment.wind
            : fallback.environment.wind,
        clouds:
          rawEnvironment.clouds === 'still' ||
          rawEnvironment.clouds === 'slow_movement' ||
          rawEnvironment.clouds === 'storm'
            ? rawEnvironment.clouds
            : fallback.environment.clouds,
      },
      props: Array.isArray(candidate.props)
        ? Array.from(
            new Set(
              candidate.props.filter(
                (prop): prop is ScenicFocus =>
                  typeof prop === 'string' && PROPS.has(prop as ScenicFocus) && prop !== 'none'
              )
            )
          ).slice(0, 4)
        : fallback.props,
      transition:
        typeof candidate.transition === 'string' &&
        TRANSITIONS.has(candidate.transition as TransitionType)
          ? (candidate.transition as TransitionType)
          : fallback.transition,
    };
  });
}

export function applyAnimationPlanToScene(
  scene: StoryScene,
  plan: SceneAnimationPlan | undefined
): StoryScene {
  const environment =
    plan?.environment.location && ENVIRONMENTS.has(plan.environment.location)
      ? plan.environment.location
      : inferSceneEnvironment(scene);
  if (!plan) return { ...scene, environment };

  const plannedCharacters = new Map(
    plan.characters.map((character) => [normalizeId(character.characterId), character])
  );
  const characters = scene.characters.map((character) => {
    const characterPlan = plannedCharacters.get(normalizeId(character.name));
    if (!characterPlan) return character;
    const action = ACTIONS.has(characterPlan.action.toLowerCase() as CharacterAction)
      ? (characterPlan.action.toLowerCase() as CharacterAction)
      : character.action;
    const mood = characterPlan.emotion && MOODS.has(characterPlan.emotion.toLowerCase() as CharacterMood)
      ? (characterPlan.emotion.toLowerCase() as CharacterMood)
      : character.mood;
    return {
      ...character,
      action,
      mood,
      startX: characterPlan.position?.startX ?? character.startX,
      endX: characterPlan.position?.endX ?? character.endX,
      direction: characterPlan.direction ?? character.direction,
      lookAt: characterPlan.lookAt ?? character.lookAt,
    };
  });
  const props = Array.from(
    new Set([
      ...(scene.storyProps ?? []).filter((prop) => prop !== 'none'),
      ...inferProps(scene),
      ...(plan.props ?? []).filter((prop) => prop !== 'none'),
    ])
  ).slice(0, 4);

  return {
    ...scene,
    environment,
    characters,
    storyProps: props,
    scenicFocus: props[0] ?? scene.scenicFocus,
    cameraMove: CAMERA_MOVES.has(plan.camera.movement)
      ? plan.camera.movement
      : scene.cameraMove,
    transitionIn: plan.transition ?? scene.transitionIn,
  };
}

export function resolvePlannedScene(
  story: GeneratedStory,
  sceneIndex: number
): StoryScene {
  const scene = story.scenes[sceneIndex];
  return applyAnimationPlanToScene(scene, story.animationPlans?.[sceneIndex]);
}
