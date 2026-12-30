import type { FigureName } from './stage/figures'

const base = import.meta.env.BASE_URL

export type Image = { src: string; width: number; height: number }
export const image = (file: string, width: number, height: number): Image => ({ src: `${base}projects/${file}.webp`, width, height })

/** Keeps a middle dot with the word before it, and a range such as 300-900 or a term such as 30-year on one line. */
export const tidy = (text: string) => text.replaceAll(' · ', '\u00a0· ').replace(/(\d)-(?=\d|year)/g, '$1\u2011')

export const EMAIL = 'johnwilfreddcurimo.freelance@gmail.com'
export const LINKEDIN_URL = 'https://linkedin.com/in/john-wilfredd-curimo'
export const UPWORK_URL = 'https://www.upwork.com/freelancers/~019045ea45c7cb58d4'
/** The public Google Calendar booking page. While it is empty, the contact button writes an email instead. */
export const BOOKING_URL: string = 'https://calendar.app.google/6V8hb9rkyVu9SZiQ9'

/** Sentences of the page that belong to no list. The page shows them, and the build writes them into its readable copy (pages/). */
export const words = {
  name: 'John Wilfredd Curimo',
  role: 'Workflow and AI Automation Specialist',
  also: 'AI/ML Engineer',
  place: 'Philippines',
  line: 'I build automations that save time and scale businesses.',
  hello:
    "Hi, I'm a Workflow and AI Automation Specialist and AI/ML Engineer. I help businesses eliminate repetitive work by designing reliable, scalable workflows with Make, n8n, and Zapier, augmented with Python, API integrations, and AI-\u2060powered logic.",
  workNote: 'Self-directed practice and course/certification projects; not commissioned client work.',
  mlIntro:
    'CacaousTech runs on a handheld device. The other four are served two ways over one shared module: a Streamlit app for people, a FastAPI service for software, with a committed Postman suite covering the response contract and its validation failures.',
  mlNote:
    "CacaousTech is my engineering thesis, built by a team of five. The other four are rebuilds of Codebasics course projects. The briefs and the three ML datasets are the course's; the Q&A assistant uses public CFPB guides in place of the course's articles. The lifecycle structure, analysis, evaluation, serving layer, API, tests and deployment are mine. Self-directed learning projects, not commissioned client work. The live demos sleep when idle and may take a moment to wake.",
  contact: "Let's automate something meaningful together.",
  offer: "I'm available for freelance automation projects and collaborations.",
  book: 'Book a Free 15-Minute Call',
}

export type Automation = {
  tool: string
  name: string
  /** what one run passes through, in order; condensed from desc */
  stops: string[]
  img: Image
  desc: string
  /** for one with a demo */
  tryThis?: string
  links?: { label: string; href: string }[]
}

export type Featured = { name: string; desc: string; subtitle: string; img: Image; alt: string }

export type MlProject = {
  name: string
  subtitle: string
  img: Image
  alt: string
  points: string[]
  /** what one run passes through, in order */
  run?: string[]
  /** for a project with a live demo */
  tryThis?: string
  stack: string[]
  links: { label: string; href: string }[]
}

export const sections = [
  { id: 'work', label: 'Automations' },
  { id: 'ml', label: 'ML & Gen AI' },
  { id: 'services', label: 'Services' },
  { id: 'tools', label: 'Tools' },
  { id: 'process', label: 'Process' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
]

export const stats = [
  { value: '12+', label: 'Automation Projects Built' },
  { value: '15+', label: 'Apps & APIs Integrated' },
  { value: '3', label: 'Automation Platforms' },
]

export const featured: Featured[] = [
  {
    name: 'AI Receptionist',
    desc: 'An AI receptionist for a made-up clinic. It finds a free time in Google Calendar, then books, moves or cancels the visit. You can try it as a chat. The calendar part is separate, so a phone agent could use it too.',
    subtitle: 'AI Agent · n8n',
    img: image('n8n-receptionist-chat', 1229, 733),
    alt: 'n8n workflow of the chat: a guard, an AI agent with four calendar tools, the answer, and a clean-up every night',
  },
  {
    name: 'Automated Lead Enrichment',
    desc: 'Real-time webhook workflow that enriches leads via the Apollo API, scores and prioritizes them into paths, logs to Google Sheets, alerts the sales team in Slack, and drafts AI outreach emails.',
    subtitle: 'Lead Scoring · Zapier',
    img: image('zapier-leads', 524, 832),
    alt: 'Zapier workflow that enriches a new lead, scores it and alerts the sales team',
  },
  {
    name: 'Asana CRM Lead Management',
    desc: 'Five stage-based CRM automations: Drive folder creation, escalating follow-ups, quote reminders, welcome emails with PDF attachments, and conditional service-recommendation emails.',
    subtitle: 'CRM Workflow · Zapier',
    img: image('zapier-asana', 1174, 802),
    alt: 'Zapier workflow automating Asana CRM lead stages',
  },
]

export const automations: Automation[] = [
  {
    tool: 'Zapier',
    name: 'AI Content Repurposing',
    stops: ['New file', 'Transcript', 'Blog posts', 'Facebook page'],
    img: image('zapier-content', 357, 801),
    desc: 'Turns audio and video files from Google Drive into transcripts and blog posts with AI, and sends them on to a Facebook page, with filter and path branching.',
  },
  {
    tool: 'Zapier',
    name: 'Asana CRM Lead Management',
    stops: ['Lead stage', 'Drive folder', 'Follow-ups', 'Quote reminders', 'Welcome email', 'Recommendations'],
    img: image('zapier-asana', 1174, 802),
    desc: 'Five stage-based CRM automations: Drive folder creation, escalating follow-ups, quote reminders, welcome emails with PDF attachments, and conditional service-recommendation emails.',
  },
  {
    tool: 'Zapier',
    name: 'Automated Lead Enrichment',
    stops: ['Webhook', 'Apollo', 'Score', 'Google Sheets', 'Slack', 'Outreach draft'],
    img: image('zapier-leads', 524, 832),
    desc: 'Real-time webhook workflow that enriches leads via the Apollo API, scores and prioritizes them into paths, logs to Google Sheets, alerts the sales team in Slack, and drafts AI outreach emails.',
  },
  {
    tool: 'Make',
    name: 'Xero Transactions Export',
    stops: ['Asana task done', 'Xero', 'CSV file', 'Attached to the task'],
    img: image('make-xero', 1400, 358),
    desc: 'A finished task in Asana gets a full year of bank transactions from the Xero API, attached as a CSV file.',
  },
  {
    tool: 'Make',
    name: 'AI Gmail Attachment Sorter',
    stops: ['Attachment', 'AI review', 'New filename', 'Google Drive', 'Google Sheets'],
    img: image('make-gmail', 1400, 392),
    desc: 'AI reads email attachments, gives them descriptive filenames, uploads the renamed files to Google Drive, and logs the results in Google Sheets.',
  },
  {
    tool: 'n8n',
    name: 'ASMR Video Creator',
    stops: ['Schedule', 'AI video', 'Facebook page', 'YouTube channel'],
    img: image('n8n-asmr', 1400, 329),
    desc: 'Automated AI video generation with hands-free publishing to a Facebook page and YouTube channel.',
  },
  {
    tool: 'n8n',
    name: 'AI Receptionist',
    stops: ['Message', 'AI agent', 'Booking rules', 'Google Calendar'],
    img: image('n8n-receptionist-chat', 1229, 733),
    desc: 'An AI receptionist for a made-up clinic. It finds a free time in Google Calendar, then books, moves or cancels the visit. You can try it as a chat. The calendar part is separate, so a phone agent could use it too.',
    tryThis: 'Ask for Monday at 10. That time is taken on purpose, so it has to find you another one.',
    links: [{ label: 'Try the chat', href: `${base}ai-receptionist/${base.startsWith('.') ? 'index.html' : ''}` }],
  },
  {
    tool: 'n8n',
    name: 'Sales Data Pipeline',
    stops: ['50 orders', 'Order totals', 'Regional summary', 'CSV report', 'Warehouse'],
    img: image('n8n-sales-pipeline', 1400, 440),
    desc: 'n8n Academy Foundations course project: a branching pipeline that fetches 50 sales orders over authenticated HTTP (Header Auth), splits and transforms them with calculated order totals, then fans out to three branches — a full order feed, regional revenue summaries (filter delivered → summarize → rename keys), and a generated CSV report — each posted to warehouse endpoints.',
  },
  {
    tool: 'n8n',
    name: 'API Integration Pipeline',
    stops: ['Orders and customers', 'Merge', 'Route by tier and region', 'Priority queue'],
    img: image('n8n-api-pipeline', 1200, 708),
    desc: 'n8n Academy N8N102 course project: fetches paginated orders and customer records in parallel and merges them on customer_id to enrich each order, then routes by subscription tier and region with IF and Switch nodes — batching enterprise orders to a priority queue via Loop Over Items, with Retry On Fail and error-output fallbacks for resilient API handling.',
  },
  {
    tool: 'n8n',
    name: 'Order Webhook Processing System',
    stops: ['Webhook', 'Validate', 'Data Table', 'De-duplicate', 'Update status'],
    img: image('n8n-order-webhook', 642, 709),
    desc: 'n8n Academy N8N102 course project: a webhook-driven pipeline that receives orders in real time over an authenticated (Header Auth) webhook, validates required fields and returns proper 200/400/401 responses, persists records to a Data Table, and delegates to a reusable sub-workflow that de-duplicates, inserts, calls the processing API, and updates order status.',
  },
  {
    tool: 'n8n',
    name: 'AI Customer Feedback Pipeline',
    stops: ['Feedback', 'Sentiment, topic, urgency', 'Reply'],
    img: image('n8n-feedback-pipeline', 1083, 643),
    desc: 'n8n Academy N8N103 course project: an AI pipeline that fetches customer feedback, classifies sentiment, topic, and urgency with a Structured Output Parser (schema-validated JSON + retry on failure), and generates a classification-aware reply — using a mixed-model Groq setup (smaller model for classification, larger for generation).',
  },
]

export const mlProjects: MlProject[] = [
  {
    name: 'CacaousTech',
    subtitle: 'Embedded ML · engineering thesis',
    img: image('cacaoustech', 896, 634),
    alt: 'Handheld device clamped around cacao pods that still hang on the tree, in four photos',
    points: [
      'Tells a farmer whether a cacao pod is unripe, ripe or overripe while it still hangs on the tree.',
      'Tested on 100 pods at a cacao farm, each cut open afterwards to check. It got 94 right, and five of the six misses were between ripe and overripe.',
      'It all runs on a small chip, without internet. The trained model was too big for it, so I quantized it to fit.',
      'Switching the amplifiers off between readings took the battery from 3.2 to 5.3 hours, on average over 30 full runs.',
      'Built by a team of five. I led it and wrote the software.',
    ],
    run: ['Ultrasonic wave', 'Cacao pod', 'Sensor', 'FFT', 'Neural network', 'Unripe, ripe or overripe'],
    stack: ['Arduino Portenta H7', 'TensorFlow Lite Micro', 'Python', 'C++'],
    links: [],
  },
  {
    name: 'Health Insurance Premium Prediction',
    subtitle: 'Regression · segmented model',
    img: image('ml-insurance', 1280, 800),
    alt: 'Streamlit app predicting an annual health insurance premium from customer details',
    points: [
      'Quotes an annual premium on the spot instead of waiting on an underwriter.',
      'The brief required 95% of quotes within 10% of the real price, not just a good average.',
      'One model missed that on 30% of customers, almost all of them under 25.',
      'The fix was a data request, not a new algorithm: adding genetical_risk cut extreme errors from 73% to 2%.',
    ],
    tryThis: 'Set Smoking Status to Regular and watch the premium jump.',
    stack: ['scikit-learn', 'XGBoost', 'Streamlit', 'FastAPI'],
    links: [
      { label: 'Live demo', href: 'https://health-insurance-premium-jwc.streamlit.app/' },
      { label: 'API docs', href: 'https://insurance-api.srv1818955.hstgr.cloud/docs' },
      { label: 'Code', href: 'https://github.com/johnwilfredd-curimo/health-insurance-premium-prediction' },
      {
        label: 'Notebook',
        href: 'https://github.com/johnwilfredd-curimo/health-insurance-premium-prediction/blob/main/notebooks/health_insurance_premium_prediction.ipynb',
      },
    ],
  },
  {
    name: 'Credit Risk Modelling',
    subtitle: 'Classification · 300-900 credit score',
    img: image('ml-credit-risk', 1280, 800),
    alt: 'Streamlit app scoring a loan applicant and returning a credit score and rating',
    points: [
      'Turns a default probability into a 300-900 credit score a loan officer can act on.',
      'Only 8.6% of loans defaulted, so 91% accuracy is worthless. Judged on AUC, Gini, KS and rank ordering instead.',
      'ROC-AUC 0.984, Gini 0.967, KS 85.98% at decile 8, with rank ordering holding across every decile.',
      'Logistic Regression over XGBoost on purpose: the brief made explainability a deliverable, and coefficients are what make the score formula possible.',
    ],
    tryThis: 'Push the loan amount past the income and watch the score fall.',
    stack: ['scikit-learn', 'Optuna', 'imbalanced-learn', 'FastAPI'],
    links: [
      { label: 'Live demo', href: 'https://credit-risk-modelling-jwc.streamlit.app/' },
      { label: 'API docs', href: 'https://credit-api.srv1818955.hstgr.cloud/docs' },
      { label: 'Code', href: 'https://github.com/johnwilfredd-curimo/credit-risk-modelling' },
      {
        label: 'Notebook',
        href: 'https://github.com/johnwilfredd-curimo/credit-risk-modelling/blob/main/notebooks/credit_risk_modelling.ipynb',
      },
    ],
  },
  {
    name: 'Car Damage Detection',
    subtitle: 'Computer vision · six-class image classifier',
    img: image('ml-car-damage', 1280, 800),
    alt: 'Streamlit app classifying a photo of a car with a broken front bumper as Front Breakage',
    points: [
      'Tells an inspector which end of the car a photo shows, and whether it is normal, broken or crushed.',
      'Only 2,300 labelled images. Two networks trained from scratch stalled near 57%, and regularisation barely moved them.',
      'Transfer learning fixed it: a fine-tuned ResNet50, tuned with Optuna, scores 80.3% on a held-out test set against a brief of 75%.',
      'Judged on the costly error too: it catches 86% of damaged cars, and the write-up names crushed fronts as its weak spot.',
    ],
    tryThis: 'Pick front-breakage.jpg, then front-crushed.jpg, and watch the confidence drop from 100% to 42%.',
    stack: ['PyTorch', 'ResNet50', 'Optuna', 'FastAPI'],
    links: [
      { label: 'Live demo', href: 'https://car-damage-detection-jwc.streamlit.app/' },
      { label: 'API docs', href: 'https://car-damage-api.srv1818955.hstgr.cloud/docs' },
      { label: 'Code', href: 'https://github.com/johnwilfredd-curimo/car-damage-detection' },
      {
        label: 'Notebook',
        href: 'https://github.com/johnwilfredd-curimo/car-damage-detection/blob/main/notebooks/car_damage_detection.ipynb',
      },
    ],
  },
  {
    name: 'Home Buying Q&A',
    subtitle: 'Generative AI · retrieval-augmented generation',
    img: image('ml-rag', 1280, 800),
    alt: 'Streamlit app answering when a Closing Disclosure must arrive, with four cited CFPB source pages',
    points: [
      'Answers home-buying and mortgage questions only from 12 public CFPB guides, and names the page each answer came from.',
      'Sources come from what was actually retrieved, not from the model’s text, so it cannot cite a page it never read.',
      'Measured on 42 questions written in advance: the answering page is found for 30 of 35, and a larger model grades the answers 0.87 of 1.',
      'Refuses all 7 off-topic questions, including near misses like today’s rates and a named bank’s fees, rather than guessing.',
    ],
    tryThis: 'Ask when the Closing Disclosure must arrive, then ask for today’s 30-year mortgage rate. The first cites its pages; the second is refused.',
    stack: ['LangChain', 'Chroma', 'Groq', 'FastAPI'],
    links: [
      { label: 'Live demo', href: 'https://real-estate-rag-jwc.streamlit.app/' },
      { label: 'API docs', href: 'https://rag-api.srv1818955.hstgr.cloud/docs' },
      { label: 'Code', href: 'https://github.com/johnwilfredd-curimo/real-estate-rag-assistant' },
      {
        label: 'Notebook',
        href: 'https://github.com/johnwilfredd-curimo/real-estate-rag-assistant/blob/main/notebooks/real_estate_rag.ipynb',
      },
    ],
  },
]

export const services = [
  {
    title: 'Workflow Automation',
    desc: 'End-to-end automations with Zapier, Make, and n8n that eliminate repetitive work.',
  },
  {
    title: 'AI Integration',
    desc: 'OpenAI and Claude APIs, AI voice agents, and LLM-powered logic inside your workflows.',
  },
  {
    title: 'CRM & Lead Management',
    desc: 'Asana CRM setups, lead scoring, and automated follow-up sequences that convert.',
  },
  {
    title: 'API & Custom Integrations',
    desc: 'Webhooks, REST APIs, Python scripting, and SQL to connect anything to anything.',
  },
]

export const steps = [
  { num: '01', title: 'Discover', desc: 'Understand your workflow, goals, and bottlenecks.' },
  { num: '02', title: 'Map', desc: 'Design the automation blueprint and data flow.' },
  { num: '03', title: 'Build', desc: 'Connect apps, APIs, and AI into a working system.' },
  { num: '04', title: 'Test', desc: 'Run edge cases until every path is reliable.' },
  { num: '05', title: 'Launch', desc: 'Deploy, monitor, and refine as you scale.' },
]

/**
 * Education and certificates, by subject. To add one, copy a line inside its group and change the words.
 * by: who gave it. parts: optional, the courses it is made of. A new subject is a new { subject, items } group.
 */
export type Study = { name: string; by: string; parts?: string[] }
export const studies: { subject: string; items: Study[] }[] = [
  {
    subject: 'Degree',
    items: [{ name: 'BS Electronics Engineering', by: "Dean's Lister" }],
  },
  {
    subject: 'Machine Learning & AI',
    items: [
      { name: 'AI Engineer for Developers Associate certification', by: 'DataCamp' },
      { name: 'Associate AI Engineer for Developers track', by: 'DataCamp' },
      { name: 'Machine Learning Specialization', by: 'Stanford Online' },
      { name: 'Classification Methods with ML', by: 'MathWorks' },
      { name: 'Master Machine Learning for Data Science & AI', by: 'CodeBasics' },
      { name: 'Deep Learning: Beginner to Advanced', by: 'CodeBasics' },
      { name: 'Gen AI to Agentic AI with Business Projects', by: 'CodeBasics' },
    ],
  },
  {
    subject: 'Automation',
    items: [{ name: 'n8n Foundations', by: 'n8n Academy', parts: ['Essentials', 'Integrations', 'AI/Best Practices'] }],
  },
  {
    subject: 'Python',
    items: [
      { name: 'Python Developer track', by: 'DataCamp' },
      { name: 'Associate Python Developer track', by: 'DataCamp' },
    ],
  },
]

/** The four entries of Experience & Credentials: one text, or groups of points. */
export type Entry = { initials: string; name: string; org: string; text?: string; groups?: typeof studies }
export const entries: Entry[] = [
  {
    initials: 'AH',
    text: "John had been exceptional in his handling of enquiries relating to QLD Senior Maths resources. His emails were polite and helpful, and his responses were fast; he was switched on and knew his stuff really well. John should be recognised by his manager as being a fine ambassador for Pearson.",
    name: 'Special Commendation',
    org: "Teacher, All Hallows' School (Brisbane) · APAC Customer Service Champions",
  },
  {
    initials: 'PBS',
    text: 'Executed live stream broadcasts with real-time multi-source integration, and minimized infrastructure downtime through proactive maintenance of broadcast hardware.',
    name: 'Engineering Intern',
    org: 'Presidential Broadcast Services · 2025',
  },
  {
    initials: 'TU',
    text: 'Sustained a top-performer rating for 5 consecutive years with 100% policy compliance on high-stakes content, all while completing an engineering degree.',
    name: 'Content Moderator',
    org: 'TaskUs · 2020–2025',
  },
  {
    initials: 'ECE',
    groups: studies,
    name: 'Education & Certifications',
    org: 'Technological Institute of the Philippines',
  },
]

/** One project as the rows and the opened view show it. */
export type Item = {
  slug: string
  /** the label beside the ice, as in PORTFOLIO_AU_01 */
  code: string
  name: string
  tag: string
  figure: FigureName
  summary: string[]
  /** what one run passes through */
  run?: string[]
  tryThis?: string
  stack: string[]
  links: { label: string; href: string }[]
  img: Image
  alt: string
  group: 'work' | 'ml'
}

const slug = (name: string) => name.toLowerCase().replaceAll(' & ', ' and ').replace(/[^a-z0-9]+/g, '-')

const automationFigures: Record<string, FigureName> = {
  'AI Content Repurposing': 'repurpose',
  'Asana CRM Lead Management': 'stages',
  'Automated Lead Enrichment': 'enrich',
  'Xero Transactions Export': 'ledger',
  'AI Gmail Attachment Sorter': 'sorter',
  'ASMR Video Creator': 'slices',
  'AI Receptionist': 'receptionist',
  'Sales Data Pipeline': 'fifty',
  'API Integration Pipeline': 'merge',
  'Order Webhook Processing System': 'gate',
  'AI Customer Feedback Pipeline': 'voices',
}
const mlFigures: FigureName[] = ['cacao', 'heart', 'gauge', 'car', 'house']

/** the featured three come first, then the rest in their usual order */
export const automationItems: Item[] = [
  ...featured.map((f) => ({ ...f, tag: '' })),
  ...automations.filter((a) => !featured.some((f) => f.name === a.name)).map((a) => ({ ...a, subtitle: '', alt: `${a.name} workflow screenshot` })),
].map((p, i) => {
  const known = automations.find((a) => a.name === p.name)
  return {
    slug: slug(p.name),
    code: `PORTFOLIO_AU_${String(i + 1).padStart(2, '0')}`,
    name: p.name,
    tag: known?.tool ?? '',
    // one without a scene of its own borrows this one
    figure: automationFigures[p.name] ?? 'stages',
    summary: [p.desc],
    run: known?.stops,
    stack: (p.subtitle || known?.tool || '').split(' · '),
    tryThis: known?.tryThis,
    links: known?.links ?? [],
    img: p.img,
    alt: p.alt,
    group: 'work' as const,
  }
})

export const mlItems: Item[] = mlProjects.map((p, i) => ({
  slug: slug(p.name),
  code: `PORTFOLIO_ML_${String(i + 1).padStart(2, '0')}`,
  name: p.name,
  tag: p.subtitle,
  figure: mlFigures[i],
  summary: p.points,
  run: p.run,
  tryThis: p.tryThis,
  stack: p.stack,
  links: p.links,
  img: p.img,
  alt: p.alt,
  group: 'ml' as const,
}))
