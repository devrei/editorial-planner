export const INPUT_LIMITS = {
  articleBody: 2000,
  articleTitle: 150,
  articleSummary: 300,
  articleSlug: 120,
  articleTags: 400,
  seoTitle: 120,
  metaDescription: 300,
  socialDescription: 300,
  translationLanguage: 80,
  brandVoice: 500,
  brandAudience: 300,
  brandStructure: 600,
  brandVisuals: 300,
  brandResearch: 800,
  brandTitleSeo: 500,
  brandTags: 300,
  ollamaUrl: 2048,
  modelName: 128,
  siteDomain: 2048,
  urlPattern: 512,
} as const

export function assertMaxLength(value: string, limit: number, label: string): void {
  if (value.length > limit) {
    throw new Error(`${label} cannot exceed ${limit} characters.`)
  }
}

export function countArticleBodyCharacters(bodyHtml: string): number {
  const parsed = new DOMParser().parseFromString(bodyHtml, 'text/html')
  return parsed.body.textContent?.length ?? 0
}
