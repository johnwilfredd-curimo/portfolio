import { image, type Image } from '../src/content'

/**
 * The projects that have a page of their own, for a link in an application or a post.
 * To add one, copy a block and change the words. Say only what the build really does: see its screenshot and the facts file.
 * No email address and no phone number here: these pages are also linked from Upwork, where contact stays on Upwork.
 */
export type ProjectPage = {
  /** the address: …/portfolio/<slug>/ */
  slug: string
  /** its name in src/content.ts, where the picture and the tools come from */
  item: string
  title: string
  /** the browser tab and the blue line in search results */
  tab: string
  /** the grey text in search results, up to about 155 characters */
  about: string
  /** the sentence under the title */
  line: string
  tools: string[]
  /** its colour on the site: tone in src/stage/figures.ts */
  hue: string
  /** under the picture */
  caption: string
  /** more pictures, below the first one */
  more?: { img: Image; alt: string; caption: string }[]
  /** the title over the steps, when "What happens" would promise too much */
  heading?: string
  steps: string[]
  /** a chat with the running workflow. to: its address in n8n, which only answers this site. asks: examples to click. hint: the line under it */
  chat?: { to: string; hello: string; asks: string[]; hint: string }
  /** the box about bad days. Leave it out until the build really does what it says */
  care?: { title: string; rows: [what: string, then: string][] }
  note: string
}

export const projectPages: ProjectPage[] = [
  {
    slug: 'ai-receptionist',
    item: 'AI Receptionist',
    title: 'AI Receptionist',
    tab: 'AI receptionist with n8n: try the chat',
    about: 'An AI receptionist you can try: it checks Google Calendar, then books, moves or cancels your visit. A practice build with n8n.',
    line: 'Say when you want to come. It checks the calendar and books the visit.',
    tools: ['n8n', 'Groq', 'Google Calendar', 'Telegram'],
    hue: '#12c7ae',
    caption: 'The chat: the AI talks, and four tools do the work.',
    more: [
      {
        img: image('n8n-receptionist-calendar', 1245, 613),
        alt: 'n8n workflow of the calendar part: read the request, look in Google Calendar, decide, then book, move or cancel, and answer',
        caption: 'The calendar part: rules decide what is free, not the AI.',
      },
    ],
    steps: [
      'You write when you want to come.',
      'Rules check the opening hours and Google Calendar. The AI only does the talking.',
      'Free? It asks for your name and a yes, then books it.',
      'Plans change? It finds your visit, then moves or cancels it.',
    ],
    chat: {
      to: 'https://n8n-9zuy.srv1818955.hstgr.cloud/webhook/36effcdb-d996-4f62-befb-e6b01d0dbc53/chat',
      hello: 'Hi! This is a made-up clinic in Chicago. When would you like to come?',
      asks: ["What's your next free time?", 'Can I come on Monday at 10?', 'I have a rash. What is it?'],
      hint: 'Any name works. Visits are deleted every night.',
    },
    care: {
      title: 'If it goes wrong',
      rows: [
        ['The time is taken', 'It offers the nearest free times.'],
        ['A detail is missing', 'It asks for it. Nothing is booked before that.'],
        ["The calendar doesn't answer", 'Nothing gets booked. The visitor gets a friendly answer, and I get a message in Telegram.'],
        ['10 AM, but in which time zone?', "Always the clinic's. The calendar shows it right everywhere."],
      ],
    },
    note: 'My own practice build for a made-up clinic, not client work. The calendar part is separate, so a phone agent could use it too.',
  },
  {
    slug: 'lead-enrichment',
    item: 'Automated Lead Enrichment',
    title: 'Lead Enrichment',
    tab: 'Lead enrichment with Zapier and Apollo',
    about: 'A Zapier workflow that looks up every new lead in Apollo, sorts it by priority, tells the sales team in Slack, and writes the first email. A practice build.',
    line: 'It looks up every new lead, and tells sales which ones come first.',
    tools: ['Zapier', 'Apollo', 'Google Sheets', 'Slack', 'Gmail'],
    hue: '#3d63ff',
    caption: 'The real workflow in Zapier: high priority on the left, low on the right.',
    steps: [
      'A new lead comes in.',
      'It looks up the company in Apollo.',
      'It sorts the lead by company size and fit: high or low priority.',
      'High: saved in Google Sheets, a message in Slack, and AI writes the first email.',
      'Low: the sales team gets an email, so no lead gets lost.',
    ],
    care: {
      title: "For a real team, I'd add",
      rows: [
        ['The same lead comes in twice', 'Check the sheet first, so nobody gets two emails.'],
        ["Apollo doesn't know the company", 'Hand the lead to a person, with a short note.'],
        ['AI writes the email', 'Someone reads it before it goes out.'],
        ['A step fails', 'Try again, and tell someone right away.'],
      ],
    },
    note: 'My own practice build, not client work.',
  },
  {
    slug: 'asana-crm',
    item: 'Asana CRM Lead Management',
    title: 'Asana CRM',
    tab: 'Asana CRM follow-ups with Zapier',
    about: 'Move a lead in Asana and the right thing happens: client folder, follow-ups, quote reminder, welcome email or recommendation. A practice build with Zapier.',
    line: 'Move a lead to the next stage, and the follow-up goes out by itself.',
    tools: ['Zapier', 'Asana', 'Google Drive', 'Gmail'],
    hue: '#c04be0',
    caption: 'The real workflow in Zapier: one path for each stage.',
    steps: [
      'Ready to start: it makes the client folder in Google Drive, and a task with the link.',
      'No response: it sends a follow-up and waits. No answer in the inbox? It sends a second one.',
      'Quoted: the same for the quote.',
      'Approved: the welcome email goes out, with the PDF.',
      'Paid and closed: the client gets a recommendation that fits the service they bought.',
    ],
    care: {
      title: "For a real team, I'd add",
      rows: [
        ['The quote is still open after a month', 'Tell the team, so a person calls.'],
        ['Someone moves a lead by mistake', 'Wait a few minutes before the email goes out.'],
        ['A step fails', 'Try again, and tell someone right away.'],
      ],
    },
    note: 'My own practice build, not client work.',
  },
]
