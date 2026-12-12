import { assertMaxLength, INPUT_LIMITS } from './limits'

export interface BrandProfile {
  voice: string
  audience: string
  structure: string
  research: string
  titleSeo: string
  visuals: string
  tags: string
}

export const BRAND_STORAGE_KEY = 'editorial-planner.brand-guide.v1'

export const defaultProfile: BrandProfile = {
  voice: 'Conversational, warm, and direct. Use everyday language.',
  audience: 'Curious readers who want a useful, self-contained post.',
  structure: 'A clear opening, short email-friendly sections, and a thoughtful ending.',
  research: 'For fact-heavy topics, use 2–5 credible sources. Never invent citations; list claims that need checking.',
  titleSeo: 'Prefer clear titles under 50 characters; go up to 75 only when justified. Use a readable SEO slug and share description.',
  visuals: 'Suggest one visually appealing, useful featured image that makes the topic clear at thumbnail size.',
  tags: 'Suggest a small relevant set, never more than 8 tags.',
}

const profileLimits: Record<keyof BrandProfile, number> = {
  voice: INPUT_LIMITS.brandVoice,
  audience: INPUT_LIMITS.brandAudience,
  structure: INPUT_LIMITS.brandStructure,
  research: INPUT_LIMITS.brandResearch,
  titleSeo: INPUT_LIMITS.brandTitleSeo,
  visuals: INPUT_LIMITS.brandVisuals,
  tags: INPUT_LIMITS.brandTags,
}

function validateProfile(profile: BrandProfile): BrandProfile {
  for (const key of Object.keys(profileLimits) as (keyof BrandProfile)[]) {
    assertMaxLength(profile[key], profileLimits[key], key)
  }
  return profile
}

export function loadBrandProfile(): BrandProfile {
  const saved = localStorage.getItem(BRAND_STORAGE_KEY)
  if (!saved) return { ...defaultProfile }
  const parsed: unknown = JSON.parse(saved)
  if (!parsed || typeof parsed !== 'object') throw new Error('The saved writing guide has an invalid format.')
  const profile = parsed as Partial<BrandProfile>
  const keys: (keyof BrandProfile)[] = ['voice', 'audience', 'structure', 'research', 'titleSeo', 'visuals', 'tags']
  if (keys.some((key) => profile[key] !== undefined && typeof profile[key] !== 'string')) {
    throw new Error('The saved writing guide has an invalid format.')
  }
  return {
    voice: profile.voice ?? defaultProfile.voice,
    audience: profile.audience ?? defaultProfile.audience,
    structure: profile.structure ?? defaultProfile.structure,
    research: profile.research ?? defaultProfile.research,
    titleSeo: profile.titleSeo ?? defaultProfile.titleSeo,
    visuals: profile.visuals ?? defaultProfile.visuals,
    tags: profile.tags ?? defaultProfile.tags,
  }
}

export function saveBrandProfile(profile: BrandProfile): void {
  localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(validateProfile(profile)))
}
