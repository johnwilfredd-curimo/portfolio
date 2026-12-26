import {
  siAirtable,
  siArduino,
  siAsana,
  siClaude,
  siCplusplus,
  siDocker,
  siFastapi,
  siGit,
  siGithub,
  siGooglecolab,
  siGooglesheets,
  siJupyter,
  siLangchain,
  siLinux,
  siMake,
  siMlflow,
  siN8n,
  siNotion,
  siNumpy,
  siOptuna,
  siPandas,
  siPostman,
  siPydantic,
  siPython,
  siPytorch,
  siScikitlearn,
  siStreamlit,
  siTensorflow,
  siTraefikproxy,
  siTrello,
  siXero,
  siZapier,
  type SimpleIcon,
} from 'simple-icons'
import {
  apiArt,
  awsMark,
  balanceArt,
  chromaArt,
  databaseArt,
  goHighLevelImg,
  googleArt,
  groqArt,
  keyArt,
  matlabMark,
  matplotlibMark,
  openAiMark,
  seabornMark,
  slackMark,
  vapiArt,
  webhookArt,
  xgboostImg,
  type BrandArt,
  type BrandMark,
} from './components/brandMarks'

/**
 * The real colours of a logo. The closed shapes of its drawing are numbered in their order.
 * "a|b" is a colour for the dark look and one for the light look; "ink" is white in the dark and black in the light.
 */
export type Paint = {
  base: string
  /** the shapes that are not in the base colour */
  but?: Record<number, string>
  /** the shape that lies under the logo in white, for logos that are white inside */
  under?: number
  /** makes that shape a little smaller, so that no white shows around the logo */
  tuck?: string
  /** colours that take the place of the base, flowing from the left to the right, or down */
  fade?: string[]
  down?: boolean
  /** a thin line around it, for a black logo on a dark page */
  edge?: string
}

export type Tool = {
  name: string
  icon?: SimpleIcon
  /** a logo that simple-icons does not have (see brandMarks.ts) */
  mark?: BrandMark
  paint?: Paint
  /** a drawing that brings its own colours */
  art?: BrandArt
  /** a picture, where the vendor has no small drawing */
  img?: string
  /** the colour of its glow, where the logo does not say it */
  light?: string
}

/** the colour a tool's block glows in */
export const glow = ({ icon, mark, paint, light }: Tool) => {
  const c = light ?? paint?.base ?? `#${icon?.hex ?? mark?.hex}`
  return c === 'ink' ? '#dfe8ff' : c.split('|')[0]
}

type ToolGroup = {
  label: string
  tools: Tool[]
}

/** a little smaller around the middle of the 24 by 24 drawing */
const TUCK = 'translate(.6 .6) scale(.95)'

export const toolGroups: ToolGroup[] = [
  {
    label: 'Automation & Integration',
    tools: [
      { name: 'Zapier', icon: siZapier, paint: { base: '#ff4f00', under: 0, tuck: TUCK } },
      { name: 'Make (Integromat)', icon: siMake, paint: { base: '#b02de9', fade: ['#ff36f5', '#b835ee', '#7a2bea'] } },
      { name: 'n8n', icon: siN8n },
      { name: 'GoHighLevel', img: goHighLevelImg, light: '#2f9bff' },
      { name: 'REST APIs', art: apiArt, light: '#46d39a' },
      { name: 'Postman', icon: siPostman, paint: { base: '#ff6c37', under: 0, tuck: TUCK } },
      { name: 'Webhooks', art: webhookArt, light: '#e0457b' },
      { name: 'OAuth', art: keyArt, light: '#ffc94d' },
    ],
  },
  {
    label: 'AI & LLMs',
    tools: [
      { name: 'OpenAI API', mark: openAiMark, paint: { base: 'ink' } },
      { name: 'Claude API', icon: siClaude },
      { name: 'Groq', art: groqArt, light: '#f54f35' },
      { name: 'LangChain', icon: siLangchain, paint: { base: '#7fc8ff|#1c3c3c' } },
      { name: 'Chroma', art: chromaArt, light: '#327eff' },
      { name: 'Vapi', art: vapiArt, light: '#7df0c0' },
    ],
  },
  {
    label: 'Machine Learning & Data',
    tools: [
      { name: 'PyTorch', icon: siPytorch },
      { name: 'scikit-learn', icon: siScikitlearn, paint: { base: '#f7931e', but: { 1: 'ink', 2: '#3499cd' } } },
      { name: 'XGBoost', img: xgboostImg, light: '#2f9bd8' },
      { name: 'Optuna', icon: siOptuna, paint: { base: '#5d97f5|#002c76' } },
      { name: 'NumPy', icon: siNumpy, paint: { base: '#4dabcf', but: { 8: '#4d77cf' } } },
      { name: 'pandas', icon: siPandas, paint: { base: '#f4f6fa|#150458', but: { 1: '#e70488', 5: '#ffca00' } }, light: '#e70488' },
      {
        name: 'Matplotlib',
        mark: matplotlibMark,
        paint: { base: '#ffd42f', fade: ['#2f7fd8', '#35c2c9', '#ffd42f', '#ff7a3d'], but: { 0: '#3b9ad4|#11557c', 1: '#6f8297', 2: '#6f8297', 3: '#6f8297', 4: '#6f8297', 6: '#6f8297' } },
        light: '#3b9ad4',
      },
      { name: 'Seaborn', mark: seabornMark, paint: { base: '#a9cbe4|#7fa9cc', but: { 0: '#4c72b0', 1: '#33457d', 2: '#6d8fc6', 65: '#8fb8d9' } }, light: '#4c72b0' },
      { name: 'Jupyter', icon: siJupyter, paint: { base: '#f37726', but: { 0: '#b4b6ba|#616262', 1: '#8f9196|#767677', 2: '#d3d5d9|#9e9e9e' } } },
      { name: 'MLflow', icon: siMlflow, paint: { base: '#0194e2', but: { 0: '#43c9ed' } } },
      { name: 'AWS SageMaker', mark: awsMark, paint: { base: '#f4f6fa|#232f3e', but: { 4: '#ff9900', 5: '#ff9900' } }, light: '#ff9900' },
      { name: 'imbalanced-learn', art: balanceArt, light: '#f7931e' },
      { name: 'FastAPI', icon: siFastapi, paint: { base: '#05998b', under: 0, tuck: TUCK } },
      { name: 'Pydantic', icon: siPydantic },
      { name: 'Streamlit', icon: siStreamlit, paint: { base: '#ff4b4b', but: { 0: '#8d3a41|#7d353b', 1: '#c94448|#bd4043' } } },
    ],
  },
  {
    label: 'Deployment & DevOps',
    tools: [
      { name: 'Docker', icon: siDocker },
      { name: 'Traefik', icon: siTraefikproxy },
      { name: 'Linux VPS', icon: siLinux, paint: { base: '#16181d', edge: '#9aa1ad', but: { 1: '#fff', 2: '#fff', 4: '#fff', 5: '#fcc624', 6: '#fcc624', 7: '#fcc624' } }, light: '#fcc624' },
      { name: 'Git', icon: siGit },
      { name: 'GitHub', icon: siGithub, paint: { base: 'ink' } },
    ],
  },
  {
    label: 'Languages',
    tools: [
      { name: 'Python', icon: siPython, paint: { base: '#4b8bbe|#3776ab', but: { 2: '#ffd43b', 3: '#ffd43b' } } },
      { name: 'C/C++', icon: siCplusplus, paint: { base: '#2f7fc4', fade: ['#659ad2', '#1d6fb4', '#00599c'], down: true, under: 0, tuck: TUCK } },
      { name: 'MATLAB', mark: matlabMark, paint: { base: '#e8663c', fade: ['#2f8fc4', '#7a2f2a', '#e2582f', '#fbb03b'], but: { 1: '#3f9fd8', 2: '#5cc3d8', 3: '#5cc3d8' } } },
      { name: 'SQL', art: databaseArt, light: '#4aa3ff' },
    ],
  },
  {
    label: 'Apps & Workspace',
    tools: [
      { name: 'Google Workspace', art: googleArt, light: '#4285f4' },
      { name: 'Google Sheets', icon: siGooglesheets, paint: { base: '#34a853', but: { 1: '#8fd6a3|#188038' }, under: 5 } },
      { name: 'Google Colab', icon: siGooglecolab, paint: { base: '#f9ab00', but: { 2: '#e8710a', 3: '#e8710a' } } },
      { name: 'Airtable', icon: siAirtable, paint: { base: '#18bfff', but: { 0: '#fcb400', 2: '#f82b60' } } },
      { name: 'Notion', icon: siNotion, paint: { base: '#000', under: 3 }, light: '#dfe8ff' },
      { name: 'Slack', mark: slackMark, paint: { base: '#e01e5a', but: { 2: '#36c5f0', 3: '#36c5f0', 4: '#2eb67d', 5: '#2eb67d', 6: '#ecb22e', 7: '#ecb22e' } } },
      { name: 'Asana', icon: siAsana },
      { name: 'Trello', icon: siTrello, paint: { base: '#1f74ee', fade: ['#2f8bff', '#0b57d0'], down: true, under: 0, tuck: TUCK } },
      { name: 'Xero', icon: siXero, paint: { base: '#13b5ea', under: 0, tuck: TUCK } },
    ],
  },
  {
    label: 'Embedded & Hardware',
    tools: [
      { name: 'TFLite Micro', icon: siTensorflow, paint: { base: '#ff8a00', fade: ['#ffae2b', '#ff7a0f'] } },
      { name: 'Arduino', icon: siArduino, paint: { base: '#12a5ab|#00878f' } },
    ],
  },
]
