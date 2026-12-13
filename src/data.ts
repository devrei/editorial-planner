export const categories = [
  { id: 'furniture', label: 'Furniture & thoughtful shopping', shortLabel: 'Furniture' },
  { id: 'studio', label: 'Art materials & office organization', shortLabel: 'Studio systems' },
  { id: 'garden', label: 'Planning a garden', shortLabel: 'Garden' },
  { id: 'korea', label: 'Korean entertainment & history', shortLabel: 'Korean culture' },
] as const

export type CategoryId = (typeof categories)[number]['id']
export type EditorialStatus = 'needs-review' | 'approved' | 'declined' | 'scheduled' | 'published'

export interface EditorialDraft {
  id: string
  title: string
  slug: string
  category: CategoryId | 'uncategorized'
  summary: string
  socialDescription: string
  seoTitle?: string
  metaDescription?: string
  audience: string
  goal: string
  body: string
  featuredImage: string
  tags: string[]
  status: EditorialStatus
  scheduledAt?: string
  scoreOrigin: 'sample' | 'ollama' | 'none'
  researchNotes: string[]
  claimsToVerify: string[]
  scoreRationale: string
  score: {
    usefulness: number
    distinction: number
    voiceFit: number
    sourcing: number
  }
  desktop?: {
    name: string
    revision: string | null
    metadataRevision: string | null
    markdown: string
  }
}

export const demoDrafts: EditorialDraft[] = [
  {
    id: 'room-first-furniture',
    title: 'A Furniture Checklist That Starts With the Room',
    slug: 'furniture-checklist-starts-with-room',
    category: 'furniture',
    summary: 'A practical way to compare furniture by how it fits a real space and routine.',
    socialDescription: 'A simple room-first checklist for comparing furniture, space, and budget before you buy.',
    audience: 'People furnishing a small home office or creative workspace.',
    goal: 'Offer a reusable checklist that makes shopping decisions feel less overwhelming.',
    body: '<p>I used to start furniture shopping by looking at products. That made every option feel possible—and every decision harder.</p><p>A better starting point is the room itself: measure the space, write down what the furniture needs to do, and decide which trade-offs matter before browsing.</p><h2>Start with the constraints</h2><p>Measure the footprint, note the paths you need to keep clear, and set a budget range. Then compare a short list on the things you can actually check: dimensions, materials, adjustability, delivery, and care.</p><p>The point is not to find a perfect piece. It is to make a choice you can explain and live with.</p>',
    featuredImage: 'A simple room sketch beside a furniture measuring tape and short checklist.',
    tags: ['Furniture', 'Shopping', 'Decision making'],
    status: 'approved',
    scoreOrigin: 'sample',
    researchNotes: ['Check manufacturer dimensions and care information before recommending a specific product.'],
    claimsToVerify: [],
    scoreRationale: 'The structure is practical and conversational; the shopping checklist could use a concrete example.',
    score: { usefulness: 88, distinction: 79, voiceFit: 91, sourcing: 72 },
  },
  {
    id: 'art-supply-zones',
    title: 'Organizing Art Supplies Around the Way You Work',
    slug: 'organize-art-supplies-by-workflow',
    category: 'studio',
    summary: 'Arrange materials by the work they support, not just by product type.',
    socialDescription: 'Make an art-supply setup that helps you start a project and makes cleanup easier.',
    audience: 'Artists and hobbyists who share a desk or work in a small space.',
    goal: 'Help readers create a setup that makes starting and cleaning up easier.',
    body: '<p>A tidy shelf can still make it hard to begin. If the supplies for one activity live in four different places, the room is organized but the work is not.</p><p>Try grouping materials around the activity they support. Put the items you reach for together, keep tools used every day within easy reach, and give unfinished work a temporary home.</p><h2>Make the next step obvious</h2><p>Before buying organizers, watch how you use the space for a week. Notice what gets left out, what you search for, and what takes the longest to put away.</p><p>Then change one zone at a time. A useful system should make it easier to return to a project, not just look good in a photo.</p>',
    featuredImage: 'An overhead view of art supplies grouped into a few activity-based trays.',
    tags: ['Art supplies', 'Organization', 'Creative work'],
    status: 'needs-review',
    scoreOrigin: 'sample',
    researchNotes: ['Add original observations or a before-and-after example from a real workspace.'],
    claimsToVerify: [],
    scoreRationale: 'The angle is useful and voice-aligned; a personal example would make it more distinctive.',
    score: { usefulness: 92, distinction: 82, voiceFit: 89, sourcing: 76 },
  },
  {
    id: 'garden-small-experiment',
    title: 'Plan a Garden as a Small Experiment',
    slug: 'plan-a-garden-as-a-small-experiment',
    category: 'garden',
    summary: 'Use a modest first season to learn what the space, schedule, and budget can support.',
    socialDescription: 'A small first-season garden can teach you what your space and routine can really support.',
    audience: 'New gardeners planning a balcony, patio, or small yard.',
    goal: 'Turn garden planning into manageable choices and observations.',
    body: '<p>A garden plan can become a shopping list before you have learned what the space is like. For a first season, it can be more useful to treat the garden as an experiment.</p><p>Start by observing light, choosing a small number of plants, and setting a care routine you can realistically keep. Keep notes on what changes through the week.</p><h2>Learn before you expand</h2><p>Track what grew well, what needed more attention, and what you enjoyed maintaining. Those observations will make next season’s decisions more grounded than a long list of ideal plants.</p><p>A small garden that teaches you something is a successful first garden.</p>',
    featuredImage: 'A small garden journal with a simple weekly sunlight and watering tracker.',
    tags: ['Gardening', 'Planning', 'Small spaces'],
    status: 'approved',
    scoreOrigin: 'sample',
    researchNotes: ['Plant choices depend on climate, season, and available light; verify local growing guidance.'],
    claimsToVerify: ['Local planting dates and plant suitability depend on climate and growing conditions.'],
    scoreRationale: 'The small-experiment framing is clear and actionable; local growing details need verification.',
    score: { usefulness: 86, distinction: 84, voiceFit: 88, sourcing: 68 },
  },
  {
    id: 'drama-history-sources',
    title: 'A Historical Drama Is a Starting Point, Not a Source',
    slug: 'historical-drama-starting-point-not-source',
    category: 'korea',
    summary: 'A source-checking routine for readers curious about the history behind a drama.',
    socialDescription: 'A careful way to follow your curiosity about history after watching a Korean period drama.',
    audience: 'English-language viewers who want to learn more after watching historical fiction.',
    goal: 'Encourage curious, careful research without treating fiction as a history lesson.',
    body: '<p>A historical drama can make the past feel close. It can also leave you wondering which details came from records, which were changed for the story, and which are simply part of the genre.</p><p>I like to treat that curiosity as a starting point. Write down the specific claim or custom that caught your attention, then look for sources that explain the period and identify where the evidence comes from.</p><h2>Follow the question, not the plot</h2><p>Compare a museum or archive resource with a scholar or historian who explains the context. If English-language sources disagree or leave gaps, keep that uncertainty visible rather than filling it with a confident guess.</p><p>The goal is not to fact-check every scene. It is to leave with a more careful question than the one you started with.</p>',
    featuredImage: 'A drama still represented as a blank screen beside archive notes and a source checklist.',
    tags: ['Korean history', 'Television', 'Research'],
    status: 'needs-review',
    scoreOrigin: 'sample',
    researchNotes: ['Find Korean primary sources or museum/archive materials and consult Korean historians; no sources are verified in this sample.'],
    claimsToVerify: ['Any specific historical details from a drama need confirmation against historical sources.'],
    scoreRationale: 'The careful research angle is promising; the actual historical claims and sources still need checking.',
    score: { usefulness: 84, distinction: 90, voiceFit: 86, sourcing: 45 },
  },
  {
    id: 'ollama-furniture-measurements',
    title: 'Choosing Furniture That Feels Like Home',
    slug: 'choosing-furniture-that-feels-like-home',
    category: 'furniture',
    summary: 'A quick guide for thoughtful shoppers to pick pieces that fit space, style, and sustainability.',
    socialDescription: 'A quick guide for thoughtful shoppers to pick pieces that fit space, style, and sustainability.',
    audience: 'Curious readers who want a useful, self-contained post.',
    goal: 'Help readers make informed, mindful furniture choices without overwhelm.',
    body: '<p>When you walk into a showroom, the smell of fresh paint and the hum of a sales rep can be intoxicating. But the best furniture decisions come from a clear sense of what you need, how it fits your life, and what feels right to you. Below are three short, email-friendly sections that cut through the noise and guide you to a home that’s both beautiful and thoughtful.</p><h2>Know Your Space</h2><p>Start with a simple map: measure the room, note windows, doors, and any architectural quirks. If you’re buying a sofa, make sure it’s no more than half the room’s length—otherwise it’ll feel cramped. A good rule of thumb: leave at least 18–24 inches of walking space around furniture. This small step saves you from a future fit-failing purchase.</p><h2>Material Matters</h2><p>Not all wood or upholstery is created equal. If you’re looking for durability, look for hardwoods like oak or maple; they’re less prone to dents than softwoods. For upholstery, a tight weave (e.g., 400–500 counts) tends to hold up better over time. And if sustainability is a priority, ask for certifications like FSC or look for recycled-content options. These choices keep your home greener and often last longer.</p><h2>Mix and Match</h2><p>You don’t need to buy everything from the same brand. A mid-century modern coffee table can pair nicely with a contemporary sofa, as long as the scale and color palette feel cohesive. Layering textures—think a wool throw over a leather chair—adds depth without clutter. And remember: a single statement piece can anchor a room, allowing the rest of the furniture to breathe.</p><p>Shopping for furniture is more than a transaction; it’s a conversation with your space and your values. By measuring your room, choosing quality materials, and mixing styles thoughtfully, you create a home that feels intentional and lived-in. Take your time, test pieces in real light, and let each item tell a part of your story. Happy shopping!</p>',
    featuredImage: 'A warm living room featuring a mid-century modern sofa, a reclaimed wood coffee table, and a potted plant in natural light.',
    tags: ['Furniture', 'Thoughtful shopping', 'Sustainable decor', 'Home buying guide', 'Interior design'],
    status: 'needs-review',
    scoreOrigin: 'ollama',
    researchNotes: [
      'Verify the durability comparison between hardwoods and softwoods using reliable, current sources.',
      'Confirm whether upholstery thread-count comparisons are meaningful and supported by textile standards or research.',
      'Check current FSC certification guidance and claims about recycled-content furniture.',
    ],
    claimsToVerify: [
      'The “no more than half the room’s length” sofa guideline is unsourced and may not fit every room.',
      'The 18–24 inch furniture-clearance recommendation needs a reliable source and context.',
      'The hardwood-versus-softwood dent-resistance comparison needs support and may vary by species and finish.',
      'The “400–500 counts” upholstery claim does not specify a counting standard and needs verification.',
      'Claims that FSC or recycled-content options make furniture greener or longer-lasting need supporting sources.',
    ],
    scoreRationale: 'The draft is approachable and practical, but several measurement and material claims require verification before publication.',
    score: { usefulness: 90, distinction: 80, voiceFit: 95, sourcing: 70 },
  },
]

export function categoryLabel(id: EditorialDraft['category']): string {
  return categories.find((category) => category.id === id)?.label ?? 'Uncategorized'
}
