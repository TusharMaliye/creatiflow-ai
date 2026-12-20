import type { AspectRatio, CreativeStyle, GenerationMode } from "@/types";

export interface ExploreInspirationItem {
  id: string;
  category:
    | "Product Photography"
    | "Cinematic Art"
    | "Social Media"
    | "Marketing"
    | "Architecture"
    | "Fashion"
    | "Animation"
    | "Branding";
  title: string;
  prompt: string;
  mode: GenerationMode;
  aspectRatio: AspectRatio;
  style: CreativeStyle;
  gradient: string;
  accentLabel: string;
  /** Real curated Unsplash preview URL (clearly labeled as sample inspiration) */
  previewUrl: string;
}

export const EXPLORE_CATEGORIES = [
  "All",
  "Product Photography",
  "Cinematic Art",
  "Social Media",
  "Marketing",
  "Architecture",
  "Fashion",
  "Animation",
  "Branding",
] as const;

/**
 * Curated sample prompts for the Explore page.
 * Explicitly labeled as sample inspiration in the UI — never presented as user-generated content.
 */
export const EXPLORE_ITEMS: ExploreInspirationItem[] = [
  {
    id: "exp_1",
    category: "Product Photography",
    title: "Matte Ceramic Sneaker Campaign",
    prompt:
      "Create a dramatic studio product photograph of a futuristic matte-black running shoe suspended above wet volcanic stone, subtle purple and electric-blue rim lighting, ultra-crisp condensation droplets, 85mm commercial lens.",
    mode: "image",
    aspectRatio: "4:5",
    style: "commercial",
    gradient: "from-violet-600/40 via-indigo-900/30 to-zinc-950",
    accentLabel: "Sample Image Prompt",
    previewUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=80",
  },
  {
    id: "exp_2",
    category: "Cinematic Art",
    title: "Midnight Hypercar Neon Pursuit",
    prompt:
      "Generate a 5-second cinematic video tracking low beside a matte-obsidian sports car gliding through a rain-soaked futuristic Tokyo street at night, shimmering neon reflections, volumetric fog, anamorphic lens flare.",
    mode: "video",
    aspectRatio: "16:9",
    style: "cinematic",
    gradient: "from-blue-600/40 via-purple-900/30 to-zinc-950",
    accentLabel: "Sample Video Prompt",
    previewUrl: "https://images.unsplash.com/photo-1503376780353-7e6692767470?w=900&q=80",
  },
  {
    id: "exp_3",
    category: "Branding",
    title: "Botanical Luxury Perfume Launch",
    prompt:
      "Design a luxury minimalist brand campaign hero image of a smoked-glass perfume bottle resting on sculpted travertine marble, warm golden-hour shadows cutting across soft linen, refined editorial lighting.",
    mode: "image",
    aspectRatio: "1:1",
    style: "minimalist",
    gradient: "from-amber-600/30 via-stone-900/40 to-zinc-950",
    accentLabel: "Sample Image Prompt",
    previewUrl: "https://images.unsplash.com/photo-1541643600914-78b084683601?w=900&q=80",
  },
  {
    id: "exp_4",
    category: "Architecture",
    title: "Glass Pavilion Above the Clouds",
    prompt:
      "Architectural twilight photograph of a cantilevered brutalist glass pavilion perched on a misty fjord cliff, glowing warm interior lights contrasting against deep cobalt sky, calm mirror-like reflection pool.",
    mode: "image",
    aspectRatio: "16:9",
    style: "editorial",
    gradient: "from-sky-600/35 via-slate-900/40 to-zinc-950",
    accentLabel: "Sample Image Prompt",
    previewUrl: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&q=80",
  },
  {
    id: "exp_5",
    category: "Social Media",
    title: "Vertical Coffee Pour Reel",
    prompt:
      "Create a vertical 9:16 slow-motion promotional video of rich espresso swirling into iced oat milk inside a ribbed glass cup, sunlit minimalist cafe counter, crisp droplets, smooth macro camera tilt.",
    mode: "video",
    aspectRatio: "9:16",
    style: "commercial",
    gradient: "from-orange-500/35 via-amber-950/30 to-zinc-950",
    accentLabel: "Sample Video Prompt",
    previewUrl: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=900&q=80",
  },
  {
    id: "exp_6",
    category: "Fashion",
    title: "Iridescent Runway Editorial",
    prompt:
      "High-fashion editorial portrait of a model in a structured sculptural silver trench coat against a dark charcoal cyclorama, dramatic split lighting with soft violet backlight, Vogue-inspired texture and grain.",
    mode: "image",
    aspectRatio: "4:5",
    style: "editorial",
    gradient: "from-fuchsia-600/35 via-purple-950/40 to-zinc-950",
    accentLabel: "Sample Image Prompt",
    previewUrl: "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=900&q=80",
  },
  {
    id: "exp_7",
    category: "Marketing",
    title: "Wireless Audio Flagship Reveal",
    prompt:
      "Generate a sleek marketing hero shot of brushed-titanium over-ear headphones floating amidst subtle dark acoustic soundwaves, crisp studio specular highlights, deep slate background with subtle indigo glow.",
    mode: "image",
    aspectRatio: "16:9",
    style: "futuristic",
    gradient: "from-indigo-600/40 via-slate-900/40 to-zinc-950",
    accentLabel: "Sample Image Prompt",
    previewUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&q=80",
  },
  {
    id: "exp_8",
    category: "Animation",
    title: "Floating Crystal Terrarium Loop",
    prompt:
      "Create a stylized 3D animated short video of a glowing miniature forest inside a levitating glass prism, bioluminescent dust motes drifting slowly, smooth orbital camera motion, dreamy Pixar-meets-synthwave palette.",
    mode: "video",
    aspectRatio: "1:1",
    style: "3d-render",
    gradient: "from-emerald-500/30 via-indigo-950/35 to-zinc-950",
    accentLabel: "Sample Video Prompt",
    previewUrl: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=900&q=80",
  },
];

export const WELCOME_EXAMPLE_PROMPTS: Array<{
  title: string;
  subtitle: string;
  prompt: string;
  mode: GenerationMode;
  aspectRatio: AspectRatio;
  style: CreativeStyle;
}> = [
  {
    title: "Cinematic product ad",
    subtitle: "Sports shoe commercial shoot",
    prompt: "Create a cinematic advertisement for a sports shoe with dramatic rim lighting.",
    mode: "image",
    aspectRatio: "16:9",
    style: "cinematic",
  },
  {
    title: "Futuristic city at night",
    subtitle: "Neon skyline with rain reflections",
    prompt: "Generate a futuristic cyberpunk city at night with rain-slicked streets and violet neon reflections.",
    mode: "image",
    aspectRatio: "16:9",
    style: "futuristic",
  },
  {
    title: "Instagram campaign",
    subtitle: "Minimalist skincare flat-lay",
    prompt: "Create a professional Instagram campaign visual for a minimalist luxury skincare brand.",
    mode: "image",
    aspectRatio: "4:5",
    style: "minimalist",
  },
  {
    title: "Product promo video",
    subtitle: "5-second motion reveal",
    prompt: "Create a 5-second cinematic video of a luxury sports car driving through a futuristic city at night.",
    mode: "video",
    aspectRatio: "16:9",
    style: "cinematic",
  },
  {
    title: "Luxury brand campaign",
    subtitle: "Editorial studio direction",
    prompt: "Design a luxury watch brand campaign set against dark volcanic stone with subtle golden highlights.",
    mode: "image",
    aspectRatio: "1:1",
    style: "commercial",
  },
];
