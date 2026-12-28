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
  steps: string[]
  /** the box about bad days. Leave it out until the build really does what it says */
  care?: { title: string; rows: [what: string, then: string][] }
  note: string
}

export const projectPages: ProjectPage[] = [
  {
    slug: 'ai-receptionist',
    item: 'AI Voice Receptionist',
    title: 'AI Receptionist',
    tab: 'AI receptionist with n8n and Vapi',
    about: 'An AI receptionist that answers the call, checks Google Calendar, and books, moves or cancels the visit. A practice build with n8n, Vapi and Airtable.',
    line: 'It picks up the phone, finds a free time, and books the visit.',
    tools: ['n8n', 'Vapi', 'Google Calendar', 'Airtable'],
    hue: '#12c7ae',
    caption: 'The real workflow in n8n, one color for each part.',
    steps: [
      'The caller says when they want to come.',
      "It checks Google Calendar while they're still on the line.",
      'Free? It books the time and saves the details in Airtable.',
      'Plans change? It finds the booking, then moves or cancels it.',
      'After the call, the result is saved too.',
    ],
    note: 'My own practice build for a clinic scenario, not client work.',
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
