import type { ContentLength, ContentTone, ToolCategoryId, WritingTool } from '../types/writecraft';

export const WRITING_LANGUAGES = [
  'English',
  'Bengali',
  'Spanish',
  'French',
  'German',
  'Hindi',
  'Arabic',
  'Portuguese',
  'Italian',
  'Dutch',
  'Japanese',
  'Korean',
  'Chinese (Simplified)',
  'Turkish',
  'Polish',
  'Indonesian',
];

export const WRITING_TONES: ContentTone[] = [
  'Professional',
  'Friendly',
  'Conversational',
  'Formal',
  'Persuasive',
  'Creative',
  'Informative',
  'Inspirational',
  'Humorous',
  'Emotional',
  'Educational',
  'Luxury',
  'Marketing-focused',
];

export const TOOL_CATEGORIES: Array<{
  id: ToolCategoryId;
  label: string;
  description: string;
}> = [
  {
    id: 'blog',
    label: 'Blog & Article Writing',
    description: 'Ideas, SEO titles, introductions, outlines, full articles, and section drafting.',
  },
  {
    id: 'social',
    label: 'Social Media Content',
    description: 'Captions, threads, ads, video scripts, hashtags, and multi-channel calendars.',
  },
  {
    id: 'marketing',
    label: 'Marketing & Advertising',
    description: 'Ad headlines, AIDA/PAS copy, sales emails, CTAs, slogans, and landing pages.',
  },
  {
    id: 'website-seo',
    label: 'Website Copy & SEO',
    description: 'Homepage sections, meta tags, keyword briefs, product SEO, and website FAQs.',
  },
  {
    id: 'ecommerce',
    label: 'eCommerce & Product Content',
    description: 'Amazon/Shopify listings, feature bullets, comparisons, and product naming.',
  },
  {
    id: 'business',
    label: 'Business & Professional Writing',
    description: 'Proposals, business plans, bios, resumes, press releases, and formal letters.',
  },
  {
    id: 'creative',
    label: 'Creative Writing',
    description: 'Short stories, poetry, dialogue, character profiles, speeches, and scripts.',
  },
  {
    id: 'improvement',
    label: 'Writing Improvement',
    description: 'Grammar, paraphrasing, summarizing, tone shifting, and readability polish.',
  },
];

function tool(
  id: string,
  name: string,
  category: ToolCategoryId,
  categoryLabel: string,
  description: string,
  fields: WritingTool['fields'],
  promptDirective: string,
  defaultLength: ContentLength = 'medium',
  supportsVariations = true,
  extra?: Partial<WritingTool>
): WritingTool {
  return {
    id,
    name,
    category,
    categoryLabel,
    description,
    fields,
    promptDirective,
    defaultLength,
    supportsVariations,
    ...extra,
  };
}

export const TOOLS_CATALOG: WritingTool[] = [
  // A. Blog & Article Writing (15)
  tool(
    'blog-ideas',
    'Blog Post Ideas Generator',
    'blog',
    'Blog & Article Writing',
    'Brainstorm high-engagement blog topics tailored to your niche and audience.',
    ['topic', 'audience', 'industry', 'primaryKeywords', 'additionalInstructions'],
    'Generate original, actionable blog post ideas with a brief angle summary for each.',
    'medium',
    true,
    { topicLabel: 'Niche or Core Theme', topicPlaceholder: 'e.g., Remote engineering team productivity' }
  ),
  tool(
    'blog-title',
    'Blog Title Generator',
    'blog',
    'Blog & Article Writing',
    'Craft clickable, reader-focused headlines for upcoming articles.',
    ['topic', 'audience', 'primaryKeywords', 'additionalInstructions'],
    'Generate compelling, clear blog titles across varied headline formats (how-to, list, curiosity, contrarian).',
    'short'
  ),
  tool(
    'seo-blog-title',
    'SEO Blog Title Generator',
    'blog',
    'Blog & Article Writing',
    'Produce search-optimized article titles under 60 characters.',
    ['topic', 'primaryKeywords', 'secondaryKeywords', 'audience'],
    'Write search-engine-friendly blog titles under 60 characters placing the primary keyword naturally near the front.',
    'short'
  ),
  tool(
    'blog-intro',
    'Blog Introduction Generator',
    'blog',
    'Blog & Article Writing',
    'Hook readers immediately and frame why the article matters.',
    ['topic', 'audience', 'primaryKeywords', 'additionalInstructions'],
    'Write a sharp opening hook, establish the reader problem, and preview the article value without fluff.',
    'short'
  ),
  tool(
    'blog-outline',
    'Blog Outline Generator',
    'blog',
    'Blog & Article Writing',
    'Structure articles with logical H2/H3 sections and talking points.',
    ['topic', 'audience', 'primaryKeywords', 'secondaryKeywords', 'additionalInstructions'],
    'Create a clean, structured Markdown outline with H2 headings, H3 sub-points, and key takeaways.',
    'medium'
  ),
  tool(
    'long-form-article-tool',
    'Long-Form Article Writer',
    'blog',
    'Blog & Article Writing',
    'Draft a complete structured article with headings and depth.',
    ['topic', 'audience', 'primaryKeywords', 'secondaryKeywords', 'additionalInstructions'],
    'Write a complete, well-structured long-form article with an engaging introduction, clear H2/H3 sections, practical examples, and a conclusion.',
    'long',
    false
  ),
  tool(
    'article-section',
    'Article Section Writer',
    'blog',
    'Blog & Article Writing',
    'Expand any single article heading or subtopic into rich body prose.',
    ['topic', 'primaryKeywords', 'audience', 'additionalInstructions'],
    'Write a cohesive, detailed article section for the given heading, including examples and crisp formatting.',
    'medium'
  ),
  tool(
    'blog-conclusion',
    'Blog Conclusion Generator',
    'blog',
    'Blog & Article Writing',
    'Close articles with memorable takeaways and a natural call to action.',
    ['topic', 'sourceText', 'audience', 'additionalInstructions'],
    'Summarize the core argument cleanly and end with an engaging closing prompt or next step.',
    'short',
    true,
    { sourceTextLabel: 'Key Points Covered (optional)', sourceTextPlaceholder: 'Paste draft points or outline...' }
  ),
  tool(
    'listicle-writer',
    'Listicle Generator',
    'blog',
    'Blog & Article Writing',
    'Create numbered list articles with punchy explanations per item.',
    ['topic', 'audience', 'primaryKeywords', 'additionalInstructions'],
    'Write a numbered listicle with clear item titles and substantive, practical paragraphs under each item.',
    'long'
  ),
  tool(
    'howto-article',
    'How-To Article Writer',
    'blog',
    'Blog & Article Writing',
    'Produce clear step-by-step instructional guides for readers.',
    ['topic', 'audience', 'primaryKeywords', 'additionalInstructions'],
    'Write a practical step-by-step How-To guide with prerequisites, numbered steps, and common pitfalls to avoid.',
    'long'
  ),
  tool(
    'news-article',
    'News Article Writer',
    'blog',
    'Blog & Article Writing',
    'Draft objective, inverted-pyramid news stories and announcements.',
    ['topic', 'sourceText', 'audience', 'additionalInstructions'],
    'Write a crisp journalistic news piece leading with the core who/what/when/where/why facts followed by supporting context.',
    'medium',
    true,
    { sourceTextLabel: 'Facts, Quotes & Dates', sourceTextPlaceholder: 'Enter key facts, names, dates, or quotes...' }
  ),
  tool(
    'article-rewriter',
    'Professional Article Rewriter',
    'blog',
    'Blog & Article Writing',
    'Refresh existing articles with improved flow, originality, and clarity.',
    ['sourceText', 'primaryKeywords', 'audience', 'additionalInstructions'],
    'Thoroughly rewrite the provided article to improve clarity, flow, and freshness while retaining all factual accuracy.',
    'long',
    true,
    { sourceTextLabel: 'Original Article Text', sourceTextPlaceholder: 'Paste the article you want rewritten...' }
  ),
  tool(
    'faq-generator',
    'FAQ Generator',
    'blog',
    'Blog & Article Writing',
    'Generate clear questions and concise, helpful answers for any topic.',
    ['topic', 'productDescription', 'audience', 'primaryKeywords'],
    'Create a well-organized FAQ list addressing common reader or customer questions with clear, direct answers.',
    'medium'
  ),
  tool(
    'paragraph-expander',
    'Paragraph Expander',
    'blog',
    'Blog & Article Writing',
    'Turn short notes or brief paragraphs into detailed explanations.',
    ['sourceText', 'audience', 'additionalInstructions'],
    'Expand the provided text into richer, smoother prose with concrete detail and logical transitions.',
    'medium',
    true,
    { sourceTextLabel: 'Paragraph or Notes to Expand', sourceTextPlaceholder: 'Paste short sentences or bullet notes...' }
  ),
  tool(
    'paragraph-summarizer',
    'Paragraph Summarizer',
    'blog',
    'Blog & Article Writing',
    'Distill long paragraphs into concise, scannable summaries.',
    ['sourceText', 'additionalInstructions'],
    'Summarize the key insights from the provided text cleanly without losing essential facts.',
    'short',
    true,
    { sourceTextLabel: 'Source Paragraph or Passage', sourceTextPlaceholder: 'Paste the text to summarize...' }
  ),

  // B. Social Media Content (15)
  tool(
    'facebook-post',
    'Facebook Post Generator',
    'social',
    'Social Media Content',
    'Create engaging Facebook posts designed to spark discussion and shares.',
    ['topic', 'audience', 'additionalInstructions'],
    'Write an engaging Facebook post with a strong opening line, readable spacing, and a conversation-starting question.',
    'short'
  ),
  tool(
    'facebook-ad-copy',
    'Facebook Ad Copy Generator',
    'social',
    'Social Media Content',
    'Write conversion-focused Meta ads with hook, body, and CTA.',
    ['productName', 'productDescription', 'audience', 'additionalInstructions'],
    'Write high-converting Facebook/Instagram ad copy highlighting benefits, social proof angle, and a clear call to action.',
    'short'
  ),
  tool(
    'instagram-caption',
    'Instagram Caption Generator',
    'social',
    'Social Media Content',
    'Generate scroll-stopping captions tailored for visual posts and Reels.',
    ['topic', 'productName', 'audience', 'additionalInstructions'],
    'Write an engaging Instagram caption with a punchy first line, concise storytelling, and a subtle engagement prompt.',
    'short'
  ),
  tool(
    'instagram-hashtags',
    'Instagram Hashtag Generator',
    'social',
    'Social Media Content',
    'Curate relevant niche, mid-tier, and broad hashtags for discoverability.',
    ['topic', 'industry', 'audience'],
    'Provide a categorized set of 20–25 relevant Instagram hashtags grouped by reach tier (Niche, Community, Broad).',
    'short'
  ),
  tool(
    'instagram-bio',
    'Instagram Bio Generator',
    'social',
    'Social Media Content',
    'Craft crisp 150-character Instagram bios that communicate value fast.',
    ['productName', 'industry', 'audience', 'additionalInstructions'],
    'Write concise Instagram bios (under 150 characters each) stating who you help, what you offer, and a clean CTA.',
    'short'
  ),
  tool(
    'linkedin-post',
    'LinkedIn Post Generator',
    'social',
    'Social Media Content',
    'Write authoritative, high-readability LinkedIn posts for professionals.',
    ['topic', 'industry', 'audience', 'additionalInstructions'],
    'Write a sharp LinkedIn post with a 1-line hook, crisp short paragraphs, practical insight, and a thoughtful discussion prompt.',
    'medium'
  ),
  tool(
    'linkedin-article',
    'LinkedIn Article Writer',
    'social',
    'Social Media Content',
    'Draft long-form thought-leadership articles for LinkedIn Publishing.',
    ['topic', 'industry', 'audience', 'primaryKeywords', 'additionalInstructions'],
    'Write a polished LinkedIn thought-leadership article with executive takeaways, clean headings, and industry credibility.',
    'long'
  ),
  tool(
    'twitter-post',
    'Twitter/X Post Generator',
    'social',
    'Social Media Content',
    'Generate punchy single posts or concise multi-post X threads.',
    ['topic', 'audience', 'additionalInstructions'],
    'Write tight, high-impact Twitter/X posts under 280 characters (or short numbered threads if requested).',
    'short'
  ),
  tool(
    'youtube-title',
    'YouTube Title Generator',
    'social',
    'Social Media Content',
    'Create high-CTR video titles balanced for search and curiosity.',
    ['topic', 'primaryKeywords', 'audience'],
    'Generate clickable, accurate YouTube video titles under 70 characters without misleading clickbait.',
    'short'
  ),
  tool(
    'youtube-description',
    'YouTube Description Generator',
    'social',
    'Social Media Content',
    'Write SEO-rich YouTube video descriptions with timestamps and links.',
    ['topic', 'primaryKeywords', 'secondaryKeywords', 'additionalInstructions'],
    'Write a structured YouTube description with a strong 2-line preview, key topics covered, placeholder chapters, and CTA.',
    'medium'
  ),
  tool(
    'youtube-script',
    'YouTube Script Writer',
    'social',
    'Social Media Content',
    'Draft complete video scripts with hook, pacing cues, and outro.',
    ['topic', 'audience', 'primaryKeywords', 'additionalInstructions'],
    'Write a natural spoken-word YouTube script with [Hook], [Intro], structured [Main Points], [B-Roll/Visual Cues], and [Outro CTA].',
    'long'
  ),
  tool(
    'tiktok-caption',
    'TikTok Caption Generator',
    'social',
    'Social Media Content',
    'Craft snappy, trend-ready TikTok captions and tags.',
    ['topic', 'audience', 'additionalInstructions'],
    'Write brief, engaging TikTok captions with a curiosity hook and 4–6 targeted hashtags.',
    'short'
  ),
  tool(
    'pinterest-description',
    'Pinterest Description Generator',
    'social',
    'Social Media Content',
    'Write keyword-rich Pin titles and descriptions that drive clicks.',
    ['topic', 'primaryKeywords', 'audience'],
    'Write a Pinterest Pin title and keyword-rich description encouraging saves and outbound clicks.',
    'short'
  ),
  tool(
    'social-calendar',
    'Social Media Content Calendar',
    'social',
    'Social Media Content',
    'Plan a multi-day content calendar across channels with post angles.',
    ['productName', 'industry', 'audience', 'additionalInstructions'],
    'Create a structured 7-day or 14-day multi-platform social media calendar table with Day, Platform, Format, Topic, and Hook.',
    'long',
    false
  ),
  tool(
    'social-campaign',
    'Social Media Campaign Generator',
    'social',
    'Social Media Content',
    'Design an integrated launch or promo campaign across social channels.',
    ['productName', 'productDescription', 'audience', 'additionalInstructions'],
    'Build a cohesive social media campaign plan with campaign theme, messaging pillars, channel rollout, and sample posts.',
    'long'
  ),

  // C. Marketing & Advertising (15)
  tool(
    'google-ads-headlines',
    'Google Ads Headlines',
    'marketing',
    'Marketing & Advertising',
    'Generate punchy Search Ad headlines strictly within 30 characters.',
    ['productName', 'productDescription', 'primaryKeywords', 'audience'],
    'Write Google Responsive Search Ad headlines strictly <= 30 characters each, mixing keyword relevance, benefits, and CTAs.',
    'short'
  ),
  tool(
    'google-ads-descriptions',
    'Google Ads Descriptions',
    'marketing',
    'Marketing & Advertising',
    'Write clear Search Ad descriptions within the 90-character limit.',
    ['productName', 'productDescription', 'primaryKeywords', 'audience'],
    'Write Google Search Ad descriptions strictly <= 90 characters each highlighting core value and a strong call to action.',
    'short'
  ),
  tool(
    'fb-ad-headlines',
    'Facebook Ad Headlines',
    'marketing',
    'Marketing & Advertising',
    'Craft short, benefit-led headlines for Meta ad placements.',
    ['productName', 'productDescription', 'audience'],
    'Write crisp, benefit-focused Facebook ad headlines (under 40 characters ideal) built to earn clicks.',
    'short'
  ),
  tool(
    'fb-primary-text',
    'Facebook Primary Text',
    'marketing',
    'Marketing & Advertising',
    'Write persuasive primary body copy for paid social campaigns.',
    ['productName', 'productDescription', 'audience', 'additionalInstructions'],
    'Write compelling Facebook Primary Text copy opening with a relatable pain point or outcome and ending with a clear CTA.',
    'medium'
  ),
  tool(
    'product-ad-copy',
    'Product Advertisement Copy',
    'marketing',
    'Marketing & Advertising',
    'Create versatile ad copy ready for display, print, or social promos.',
    ['productName', 'productDescription', 'audience', 'additionalInstructions'],
    'Write persuasive product advertisement copy spotlighting transformation, differentiators, and urgency.',
    'medium'
  ),
  tool(
    'marketing-email',
    'Marketing Email Generator',
    'marketing',
    'Marketing & Advertising',
    'Write engaging newsletter and lifecycle emails with subject lines.',
    ['topic', 'productName', 'audience', 'additionalInstructions'],
    'Write a complete marketing email including Subject Line, Preview Text, Body Copy, and CTA button text.',
    'medium'
  ),
  tool(
    'promotional-email',
    'Promotional Email Generator',
    'marketing',
    'Marketing & Advertising',
    'Draft offer, launch, and seasonal discount emails that convert.',
    ['productName', 'productDescription', 'audience', 'additionalInstructions'],
    'Write a high-converting promotional email with Subject Line, Preview Text, clear offer framing, benefits, and CTA.',
    'medium'
  ),
  tool(
    'sales-copy',
    'Sales Copy Generator',
    'marketing',
    'Marketing & Advertising',
    'Write persuasive long or short sales messaging focused on ROI.',
    ['productName', 'productDescription', 'audience', 'additionalInstructions'],
    'Write persuasive conversion sales copy addressing buyer objections, value proposition, proof angles, and next steps.',
    'long'
  ),
  tool(
    'aida-copy',
    'AIDA Copywriting Generator',
    'marketing',
    'Marketing & Advertising',
    'Structure copy using Attention, Interest, Desire, and Action.',
    ['productName', 'productDescription', 'audience'],
    'Write structured copy explicitly broken into Attention, Interest, Desire, and Action sections.',
    'medium'
  ),
  tool(
    'pas-copy',
    'PAS Copywriting Generator',
    'marketing',
    'Marketing & Advertising',
    'Structure copy using Problem, Agitate, and Solution.',
    ['productName', 'productDescription', 'audience'],
    'Write high-empathy persuasive copy structured cleanly into Problem, Agitate, and Solution.',
    'medium'
  ),
  tool(
    'cta-generator',
    'Call-to-Action Generator',
    'marketing',
    'Marketing & Advertising',
    'Generate crisp action phrases for buttons, banners, and forms.',
    ['productName', 'topic', 'audience'],
    'Generate action-oriented CTA button labels and supporting micro-copy across low-friction and direct conversion styles.',
    'short'
  ),
  tool(
    'slogan-generator',
    'Slogan Generator',
    'marketing',
    'Marketing & Advertising',
    'Create memorable brand and campaign slogans.',
    ['productName', 'productDescription', 'industry', 'audience'],
    'Generate memorable, rhythmic brand slogans that capture positioning in 3–8 words.',
    'short'
  ),
  tool(
    'tagline-generator',
    'Tagline Generator',
    'marketing',
    'Marketing & Advertising',
    'Distill your brand promise into a sharp, enduring tagline.',
    ['productName', 'productDescription', 'industry'],
    'Craft distinctive, concise brand taglines ready for headers, packaging, and pitch decks.',
    'short'
  ),
  tool(
    'usp-generator',
    'Unique Selling Proposition Generator',
    'marketing',
    'Marketing & Advertising',
    'Clarify what sets your product apart from every alternative.',
    ['productName', 'productDescription', 'audience', 'industry'],
    'Articulate sharp, defensible Unique Selling Propositions focusing on specific buyer outcomes and differentiation.',
    'short'
  ),
  tool(
    'landing-page-copywriter',
    'Landing Page Copywriter',
    'marketing',
    'Marketing & Advertising',
    'Write full conversion landing page copy from hero to final CTA.',
    ['productName', 'productDescription', 'audience', 'primaryKeywords', 'additionalInstructions'],
    'Write complete landing page copy structured into Hero Headline & Subhead, Value Pillars, How It Works, Objection Handling, and Final CTA.',
    'long'
  ),

  // D. Website Copy & SEO (13)
  tool(
    'website-headline',
    'Website Headline Generator',
    'website-seo',
    'Website Copy & SEO',
    'Write clear, value-driven H1 hero headlines for websites.',
    ['productName', 'productDescription', 'audience'],
    'Generate crisp, outcome-led website H1 hero headlines (6–12 words) that pass the 5-second clarity test.',
    'short'
  ),
  tool(
    'website-subheading',
    'Website Subheading Generator',
    'website-seo',
    'Website Copy & SEO',
    'Create supporting hero subheadings that clarify who it is for and how.',
    ['productName', 'productDescription', 'audience', 'topic'],
    'Write clear 1–2 sentence website hero subheadings that complement the main headline and explain how value is delivered.',
    'short',
    true,
    { topicLabel: 'Hero Headline (optional)', topicPlaceholder: 'Paste your H1 headline if already chosen...' }
  ),
  tool(
    'website-about-us',
    'Website About Us Writer',
    'website-seo',
    'Website Copy & SEO',
    'Craft authentic About Us pages highlighting mission, team, and story.',
    ['productName', 'productDescription', 'industry', 'audience', 'additionalInstructions'],
    'Write a trustworthy, human About Us page covering origin, mission, approach, and commitment to customers.',
    'long'
  ),
  tool(
    'homepage-writer',
    'Homepage Content Writer',
    'website-seo',
    'Website Copy & SEO',
    'Draft structured homepage sections for SaaS, agency, or B2B sites.',
    ['productName', 'productDescription', 'audience', 'primaryKeywords'],
    'Write structured homepage copy including Hero, Problem/Solution, Core Capabilities, Social Proof Prompts, and CTA.',
    'long'
  ),
  tool(
    'services-page',
    'Services Page Writer',
    'website-seo',
    'Website Copy & SEO',
    'Present services clearly with deliverables, benefits, and inquiry prompts.',
    ['productName', 'productDescription', 'industry', 'audience'],
    'Write persuasive Services page copy detailing scope, client outcomes, process steps, and inquiry call to action.',
    'long'
  ),
  tool(
    'landing-page-gen',
    'Landing Page Generator',
    'website-seo',
    'Website Copy & SEO',
    'Build complete wireframe-ready page copy optimized for leads.',
    ['productName', 'productDescription', 'audience', 'primaryKeywords'],
    'Generate modular landing page sections with clear section labels, scannable bullets, and conversion CTAs.',
    'long'
  ),
  tool(
    'seo-meta-title',
    'SEO Meta Title Generator',
    'website-seo',
    'Website Copy & SEO',
    'Craft search-snippet titles between 50–60 characters.',
    ['topic', 'primaryKeywords', 'productName'],
    'Write SEO meta title tags strictly between 45 and 60 characters incorporating the primary keyword cleanly.',
    'short'
  ),
  tool(
    'seo-meta-description',
    'SEO Meta Description Generator',
    'website-seo',
    'Website Copy & SEO',
    'Write compelling meta descriptions within 140–158 characters.',
    ['topic', 'primaryKeywords', 'secondaryKeywords', 'audience'],
    'Write engaging SEO meta descriptions between 135 and 158 characters encouraging organic search clicks.',
    'short'
  ),
  tool(
    'seo-keyword-ideas',
    'SEO Keyword Ideas',
    'website-seo',
    'Website Copy & SEO',
    'Discover long-tail, question, and commercial intent keyword clusters.',
    ['topic', 'industry', 'audience'],
    'Generate organized keyword clusters (Informational, Commercial, Long-Tail, Questions) without fabricating search volume figures.',
    'medium'
  ),
  tool(
    'seo-content-brief',
    'SEO Content Brief Generator',
    'website-seo',
    'Website Copy & SEO',
    'Produce detailed writer briefs with intent, headings, and terms.',
    ['topic', 'primaryKeywords', 'secondaryKeywords', 'audience'],
    'Generate a thorough SEO content brief covering search intent, target reader, recommended H1/H2/H3 structure, semantic subtopics, and FAQs.',
    'long',
    false
  ),
  tool(
    'seo-article-writer',
    'SEO-Friendly Article Writer',
    'website-seo',
    'Website Copy & SEO',
    'Write structured, readable articles naturally incorporating target keywords.',
    ['topic', 'primaryKeywords', 'secondaryKeywords', 'audience'],
    'Write a complete SEO-friendly article with logical H2/H3 hierarchy, concise paragraphs, natural keyword integration, and FAQ section.',
    'long',
    false
  ),
  tool(
    'product-page-seo',
    'Product Page SEO Writer',
    'website-seo',
    'Website Copy & SEO',
    'Optimize product landing pages with meta tags and rich buyer copy.',
    ['productName', 'productDescription', 'primaryKeywords', 'audience'],
    'Write SEO-ready product page copy including Meta Title, Meta Description, H1, Feature Overview, and Buyer FAQ.',
    'long'
  ),
  tool(
    'website-faq',
    'Website FAQ Generator',
    'website-seo',
    'Website Copy & SEO',
    'Answer buyer, pricing, onboarding, and support questions cleanly.',
    ['productName', 'productDescription', 'audience'],
    'Create clear website FAQ entries covering pricing, onboarding, security/trust, and practical usage questions.',
    'medium'
  ),

  // E. eCommerce & Product Content (10)
  tool(
    'product-description',
    'Product Description Generator',
    'ecommerce',
    'eCommerce & Product Content',
    'Turn specs into vivid, benefit-driven product descriptions.',
    ['productName', 'productDescription', 'audience', 'primaryKeywords'],
    'Write engaging eCommerce product descriptions blending sensory detail, practical benefits, and scannable bullet highlights.',
    'medium'
  ),
  tool(
    'product-title',
    'Product Title Generator',
    'ecommerce',
    'eCommerce & Product Content',
    'Create clean, searchable product titles for catalogs and marketplaces.',
    ['productName', 'productDescription', 'primaryKeywords'],
    'Generate clear, high-converting product titles including key attributes (brand/type/material/use case).',
    'short'
  ),
  tool(
    'product-features',
    'Product Features Generator',
    'ecommerce',
    'eCommerce & Product Content',
    'Format technical specs into crisp, scannable feature bullets.',
    ['productName', 'productDescription', 'audience'],
    'Write crisp, structured feature bullet points with bold lead-ins explaining what each feature does.',
    'short'
  ),
  tool(
    'product-benefits',
    'Product Benefits Generator',
    'ecommerce',
    'eCommerce & Product Content',
    'Translate product capabilities into meaningful customer outcomes.',
    ['productName', 'productDescription', 'audience'],
    'Convert product attributes into clear emotional and practical customer benefits.',
    'short'
  ),
  tool(
    'amazon-product-desc',
    'Amazon Product Description',
    'ecommerce',
    'eCommerce & Product Content',
    'Generate Amazon-compliant title, 5 bullet points, and description.',
    ['productName', 'productDescription', 'primaryKeywords', 'audience'],
    'Write an Amazon listing package with SEO Title, 5 capitalized-lead-in Bullet Points, and A+ style Product Description.',
    'long'
  ),
  tool(
    'shopify-product-desc',
    'Shopify Product Description',
    'ecommerce',
    'eCommerce & Product Content',
    'Craft brand-forward Shopify product copy ready to publish.',
    ['productName', 'productDescription', 'audience', 'primaryKeywords'],
    'Write clean Shopify store product copy with an opening hook, narrative paragraph, scannable highlights, and care/fit note.',
    'medium'
  ),
  tool(
    'ecommerce-category',
    'eCommerce Category Description',
    'ecommerce',
    'eCommerce & Product Content',
    'Write collection intro copy that guides shoppers and aids SEO.',
    ['topic', 'industry', 'primaryKeywords', 'audience'],
    'Write an informative, shopper-friendly collection/category description summarizing range highlights and buying tips.',
    'medium',
    true,
    { topicLabel: 'Category Name', topicPlaceholder: 'e.g., Ergonomic Standing Desks' }
  ),
  tool(
    'product-comparison',
    'Product Comparison Writer',
    'ecommerce',
    'eCommerce & Product Content',
    'Compare two or more products objectively to aid buyer decisions.',
    ['sourceText', 'audience', 'additionalInstructions'],
    'Write a balanced, structured comparison covering key specs, strengths, trade-offs, and best-fit recommendation.',
    'long',
    false,
    { sourceTextLabel: 'Products & Details to Compare', sourceTextPlaceholder: 'List Product A vs Product B and key specs...' }
  ),
  tool(
    'product-review',
    'Product Review Writer',
    'ecommerce',
    'eCommerce & Product Content',
    'Draft structured editorial product reviews with pros, cons, and verdict.',
    ['productName', 'productDescription', 'audience', 'additionalInstructions'],
    'Write an objective editorial review structured into Overview, Design & Build, Performance, Pros & Cons, and Final Verdict.',
    'long'
  ),
  tool(
    'product-name-gen',
    'Product Name Generator',
    'ecommerce',
    'eCommerce & Product Content',
    'Invent memorable, brandable names for new products or lines.',
    ['productDescription', 'industry', 'audience', 'additionalInstructions'],
    'Generate creative, distinctive product name concepts with a brief rationale for each name.',
    'short'
  ),

  // F. Business & Professional Writing (12)
  tool(
    'professional-email',
    'Professional Email Writer',
    'business',
    'Business & Professional Writing',
    'Draft clear, polite, action-oriented business emails.',
    ['topic', 'audience', 'sourceText', 'additionalInstructions'],
    'Write a polished professional email with Subject Line, clear opening, concise body, and respectful closing.',
    'short',
    true,
    { sourceTextLabel: 'Key Points or Context (optional)', sourceTextPlaceholder: 'Mention dates, requests, or background...' }
  ),
  tool(
    'business-proposal',
    'Business Proposal Writer',
    'business',
    'Business & Professional Writing',
    'Structure persuasive client proposals with scope, timeline, and value.',
    ['productName', 'productDescription', 'audience', 'additionalInstructions'],
    'Write a structured business proposal including Executive Summary, Problem Statement, Proposed Solution, Deliverables, Timeline, and Next Steps.',
    'long',
    false
  ),
  tool(
    'business-plan',
    'Business Plan Generator',
    'business',
    'Business & Professional Writing',
    'Outline comprehensive startup or expansion business plans.',
    ['productName', 'productDescription', 'industry', 'audience', 'additionalInstructions'],
    'Draft a structured business plan covering Executive Summary, Market Opportunity, Value Proposition, Go-To-Market Strategy, Operations, and Financial Considerations.',
    'long',
    false
  ),
  tool(
    'company-profile',
    'Company Profile Writer',
    'business',
    'Business & Professional Writing',
    'Present your company overview, capabilities, and values professionally.',
    ['productName', 'productDescription', 'industry', 'audience'],
    'Write a polished corporate profile covering Overview, Core Capabilities, Mission & Values, and Client Commitment.',
    'medium'
  ),
  tool(
    'professional-bio',
    'Professional Biography Generator',
    'business',
    'Business & Professional Writing',
    'Write executive, speaker, or LinkedIn bios in 1st or 3rd person.',
    ['sourceText', 'industry', 'additionalInstructions'],
    'Write a crisp, credible professional biography highlighting experience, achievements, and current focus.',
    'short',
    true,
    { sourceTextLabel: 'Career Background & Highlights', sourceTextPlaceholder: 'Name, current role, years of experience, achievements...' }
  ),
  tool(
    'resume-summary',
    'Resume Summary Writer',
    'business',
    'Business & Professional Writing',
    'Craft impactful 3–4 line career summaries tailored to target roles.',
    ['sourceText', 'topic', 'additionalInstructions'],
    'Write a concise, achievement-focused resume summary tailored to the target role.',
    'short',
    true,
    {
      topicLabel: 'Target Role',
      topicPlaceholder: 'e.g., Senior Product Manager',
      sourceTextLabel: 'Experience & Skills',
      sourceTextPlaceholder: 'Key skills, years of experience, measurable wins...',
    }
  ),
  tool(
    'cover-letter',
    'Cover Letter Generator',
    'business',
    'Business & Professional Writing',
    'Write tailored cover letters connecting your wins to the role.',
    ['topic', 'productName', 'sourceText', 'additionalInstructions'],
    'Write a personalized, concise cover letter demonstrating role fit, relevant impact, and enthusiasm without clichés.',
    'medium',
    true,
    {
      topicLabel: 'Target Role & Company',
      topicPlaceholder: 'e.g., Staff Frontend Engineer at Acme Corp',
      sourceTextLabel: 'Your Background & Key Achievements',
      sourceTextPlaceholder: 'Summarize relevant experience and projects...',
    }
  ),
  tool(
    'job-description',
    'Job Description Writer',
    'business',
    'Business & Professional Writing',
    'Create inclusive, clear job postings with role impact and requirements.',
    ['topic', 'productName', 'industry', 'additionalInstructions'],
    'Write a structured job description with Role Overview, Key Responsibilities, Required Qualifications, Nice-to-Haves, and Culture Note.',
    'long',
    false,
    { topicLabel: 'Job Title & Level', topicPlaceholder: 'e.g., Senior UX Researcher (Remote)' }
  ),
  tool(
    'meeting-summary',
    'Meeting Summary Generator',
    'business',
    'Business & Professional Writing',
    'Turn raw meeting notes into decisions, takeaways, and action items.',
    ['sourceText', 'additionalInstructions'],
    'Organize the provided meeting notes into Executive Summary, Key Decisions, Open Questions, and Action Items (Owner / Task / Due).',
    'medium',
    false,
    { sourceTextLabel: 'Raw Meeting Notes or Transcript', sourceTextPlaceholder: 'Paste notes, bullets, or transcript...' }
  ),
  tool(
    'business-report',
    'Business Report Writer',
    'business',
    'Business & Professional Writing',
    'Convert data notes into structured executive business reports.',
    ['topic', 'sourceText', 'audience', 'additionalInstructions'],
    'Write a formal business report with Executive Summary, Findings & Analysis, Risks/Constraints, and Recommendations.',
    'long',
    false,
    { sourceTextLabel: 'Data Points & Observations', sourceTextPlaceholder: 'Paste metrics, quarterly observations, or notes...' }
  ),
  tool(
    'press-release',
    'Press Release Generator',
    'business',
    'Business & Professional Writing',
    'Draft media-ready press releases in standard AP/PR format.',
    ['productName', 'topic', 'sourceText', 'additionalInstructions'],
    'Write a standard press release with FOR IMMEDIATE RELEASE header, Headline, Subhead, Dateline, Body, Quote Placeholder, and Boilerplate.',
    'medium',
    false,
    { sourceTextLabel: 'Announcement Details & Quotes', sourceTextPlaceholder: 'Who, what, when, launch impact, executive quote...' }
  ),
  tool(
    'formal-letter',
    'Formal Letter Writer',
    'business',
    'Business & Professional Writing',
    'Compose formal correspondence for legal, academic, or official use.',
    ['topic', 'audience', 'sourceText', 'additionalInstructions'],
    'Write a properly formatted formal letter with clear salutation, structured body paragraphs, and formal sign-off.',
    'medium',
    true,
    { sourceTextLabel: 'Context & Specific Details', sourceTextPlaceholder: 'Recipient details, purpose, reference numbers...' }
  ),

  // G. Creative Writing (10)
  tool(
    'story-idea',
    'Story Idea Generator',
    'creative',
    'Creative Writing',
    'Spark original story premises, conflicts, and twists.',
    ['topic', 'industry', 'additionalInstructions'],
    'Generate compelling story concepts including Logline, Protagonist, Central Conflict, Setting, and Plot Twist.',
    'medium',
    true,
    { topicLabel: 'Genre & Theme', topicPlaceholder: 'e.g., Near-future mystery set in a coastal observatory' }
  ),
  tool(
    'short-story',
    'Short Story Writer',
    'creative',
    'Creative Writing',
    'Write atmospheric, character-driven short fiction.',
    ['topic', 'audience', 'additionalInstructions'],
    'Write an immersive short story with vivid sensory detail, authentic dialogue, pacing, and a resonant ending.',
    'long'
  ),
  tool(
    'poetry-writer',
    'Poetry Writer',
    'creative',
    'Creative Writing',
    'Compose evocative poetry across free verse, sonnet, or lyric styles.',
    ['topic', 'additionalInstructions'],
    'Write expressive, rhythmically cohesive poetry rich in imagery and emotional resonance.',
    'short'
  ),
  tool(
    'creative-dialogue',
    'Creative Dialogue Generator',
    'creative',
    'Creative Writing',
    'Write natural, subtext-rich dialogue between characters.',
    ['topic', 'sourceText', 'additionalInstructions'],
    'Write crisp, character-distinct scene dialogue with brief action beats and subtext.',
    'medium',
    true,
    { sourceTextLabel: 'Characters & Scene Tension', sourceTextPlaceholder: 'Describe who is speaking and what each wants...' }
  ),
  tool(
    'character-description',
    'Character Description Generator',
    'creative',
    'Creative Writing',
    'Build multidimensional character profiles with arcs and quirks.',
    ['topic', 'additionalInstructions'],
    'Create a rich character dossier covering Appearance, Voice/Mannerisms, Core Motivation, Flaw, Backstory, and Arc.',
    'medium'
  ),
  tool(
    'book-title',
    'Book Title Generator',
    'creative',
    'Creative Writing',
    'Generate evocative titles and subtitles for fiction or nonfiction.',
    ['topic', 'audience', 'additionalInstructions'],
    'Generate memorable book title and subtitle pairings tailored to genre expectations.',
    'short'
  ),
  tool(
    'book-description',
    'Book Description Writer',
    'creative',
    'Creative Writing',
    'Write gripping back-cover blurbs and Amazon book descriptions.',
    ['productName', 'sourceText', 'audience', 'additionalInstructions'],
    'Write a compelling book blurb with a strong hook, high-stakes setup, and zero spoilers.',
    'medium',
    true,
    {
      topicLabel: 'Book Title & Genre',
      sourceTextLabel: 'Plot Summary or Key Themes',
      sourceTextPlaceholder: 'Summarize main premise, stakes, and setting...',
    }
  ),
  tool(
    'speech-writer',
    'Speech Writer',
    'creative',
    'Creative Writing',
    'Draft memorable keynotes, toasts, and commencement speeches.',
    ['topic', 'audience', 'sourceText', 'additionalInstructions'],
    'Write a natural, spoken-word speech with rhythmic pauses, storytelling opening, clear core message, and memorable closing.',
    'long'
  ),
  tool(
    'inspirational-quotes',
    'Inspirational Quotes Generator',
    'creative',
    'Creative Writing',
    'Craft original motivational lines and editorial pull-quotes.',
    ['topic', 'audience'],
    'Write concise, original, impactful quotes suitable for graphics, newsletters, and talks.',
    'short'
  ),
  tool(
    'video-script',
    'Video Script Generator',
    'creative',
    'Creative Writing',
    'Write narrative video scripts with scene direction and narration.',
    ['topic', 'audience', 'additionalInstructions'],
    'Write a visual-first video script with Scene/Shot descriptions paired with crisp voiceover or dialogue.',
    'long'
  ),

  // H. Writing Improvement (12)
  tool(
    'grammar-checker',
    'Grammar Checker',
    'improvement',
    'Writing Improvement',
    'Correct grammar, punctuation, and agreement with brief notes.',
    ['sourceText', 'additionalInstructions'],
    'Provide the fully corrected text first, followed by a concise bulleted list explaining the key grammar fixes made.',
    'medium',
    false,
    { sourceTextLabel: 'Text to Check', sourceTextPlaceholder: 'Paste text to proofread...' }
  ),
  tool(
    'sentence-rewriter',
    'Sentence Rewriter',
    'improvement',
    'Writing Improvement',
    'Offer sharper, smoother alternatives for awkward sentences.',
    ['sourceText', 'additionalInstructions'],
    'Rewrite the provided sentence(s) to improve cadence, clarity, and impact while preserving meaning.',
    'short',
    true,
    { sourceTextLabel: 'Sentence(s) to Rewrite', sourceTextPlaceholder: 'Paste one or more sentences...' }
  ),
  tool(
    'text-paraphraser',
    'Text Paraphraser',
    'improvement',
    'Writing Improvement',
    'Rephrase passages cleanly in fresh wording without losing meaning.',
    ['sourceText', 'additionalInstructions'],
    'Paraphrase the provided text using fresh vocabulary and sentence structures while accurately preserving all meaning.',
    'medium',
    true,
    { sourceTextLabel: 'Text to Paraphrase', sourceTextPlaceholder: 'Paste paragraph or excerpt...' }
  ),
  tool(
    'text-summarizer',
    'Text Summarizer',
    'improvement',
    'Writing Improvement',
    'Condense long documents into executive bullets and a short takeaway.',
    ['sourceText', 'additionalInstructions'],
    'Provide a concise summary paragraph followed by the key bullet takeaways.',
    'short',
    false,
    { sourceTextLabel: 'Text to Summarize', sourceTextPlaceholder: 'Paste article, report, or notes...' }
  ),
  tool(
    'text-expander',
    'Text Expander',
    'improvement',
    'Writing Improvement',
    'Flesh out brief drafts with fuller explanation and examples.',
    ['sourceText', 'audience', 'additionalInstructions'],
    'Expand the input text substantially with concrete supporting points, examples, and smooth transitions.',
    'long',
    true,
    { sourceTextLabel: 'Brief Draft to Expand', sourceTextPlaceholder: 'Paste short draft or outline...' }
  ),
  tool(
    'text-simplifier',
    'Text Simplifier',
    'improvement',
    'Writing Improvement',
    'Make dense or technical writing easy for anyone to understand.',
    ['sourceText', 'audience'],
    'Rewrite the text in plain, clear language free of unnecessary jargon so any reader grasps it immediately.',
    'medium',
    true,
    { sourceTextLabel: 'Complex Text to Simplify', sourceTextPlaceholder: 'Paste dense or technical text...' }
  ),
  tool(
    'tone-changer',
    'Tone Changer',
    'improvement',
    'Writing Improvement',
    'Adapt any message into your chosen voice (friendly, luxury, formal, etc.).',
    ['sourceText', 'additionalInstructions'],
    'Transform the provided text completely into the requested Tone of Voice while keeping the core message intact.',
    'medium',
    true,
    { sourceTextLabel: 'Original Text', sourceTextPlaceholder: 'Paste text whose tone you want to shift...' }
  ),
  tool(
    'professional-converter',
    'Professional Text Converter',
    'improvement',
    'Writing Improvement',
    'Elevate casual notes or rough drafts into executive-ready prose.',
    ['sourceText', 'audience'],
    'Convert casual or rough text into polished, diplomatic, business-professional communication.',
    'medium',
    true,
    { sourceTextLabel: 'Casual or Rough Text', sourceTextPlaceholder: 'Paste rough message or notes...' }
  ),
  tool(
    'spelling-corrector',
    'Spelling Corrector',
    'improvement',
    'Writing Improvement',
    'Fix typos, spelling mistakes, and inconsistent capitalization.',
    ['sourceText'],
    'Return the text with all spelling, typo, and capitalization errors cleanly fixed while leaving style untouched.',
    'medium',
    false,
    { sourceTextLabel: 'Text to Spellcheck', sourceTextPlaceholder: 'Paste text to correct...' }
  ),
  tool(
    'readability-improver',
    'Readability Improver',
    'improvement',
    'Writing Improvement',
    'Break up walls of text and streamline sentence flow for fast reading.',
    ['sourceText', 'audience'],
    'Improve scannability and readability using active voice, concise sentences, clean paragraph breaks, and clearer transitions.',
    'medium',
    true,
    { sourceTextLabel: 'Text to Polish', sourceTextPlaceholder: 'Paste dense text to improve readability...' }
  ),
  tool(
    'content-improver',
    'Content Improver',
    'improvement',
    'Writing Improvement',
    'Upgrade overall persuasiveness, structure, and word choice.',
    ['sourceText', 'audience', 'additionalInstructions'],
    'Elevate the overall quality, engagement, precision, and polish of the provided draft.',
    'medium',
    true,
    { sourceTextLabel: 'Draft Content', sourceTextPlaceholder: 'Paste your draft to upgrade...' }
  ),
  tool(
    'plagiarism-awareness',
    'Plagiarism-risk Awareness Assistant',
    'improvement',
    'Writing Improvement',
    'Flag generic/derivative phrasing and suggest original rewrites.',
    ['sourceText', 'additionalInstructions'],
    'Review the text for overused stock phrases, cliché structures, or unattributed-sounding claims, explain originality risks honestly (noting this is an editorial review, not an external web index scan), and provide a fresh, original rewrite.',
    'medium',
    false,
    { sourceTextLabel: 'Text to Review for Originality', sourceTextPlaceholder: 'Paste draft to inspect and originalize...' }
  ),
];

export function getToolsByCategory(category: ToolCategoryId): WritingTool[] {
  return TOOLS_CATALOG.filter((t) => t.category === category);
}

export function getToolById(id: string): WritingTool | undefined {
  return TOOLS_CATALOG.find((t) => t.id === id);
}
