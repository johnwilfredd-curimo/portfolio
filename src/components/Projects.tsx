import { automationItems, mlItems } from '../content'
import { Decode, Title } from './Decode'
import { Row } from './Row'

export function Automations() {
  return (
    <section id="work" className="projects">
      <div className="head">
        <Title as="const CONSTANT_CASE = [">Automation Projects</Title>
        <p className="note">
          <Decode text="Self-directed practice and course/certification projects; not commissioned client work." torch />
        </p>
      </div>
      <Row items={automationItems} label="Automation projects" />
    </section>
  )
}

export function MlProjects() {
  return (
    <section id="ml" className="projects">
      <div className="head">
        <Title as="const CONSTANT_CASE = [">Machine Learning & Generative AI Projects</Title>
        <p>
          <Decode
            torch
            text="All four are served two ways over one shared module: a Streamlit app for people, a FastAPI service for software, with a committed Postman suite covering the response contract and its validation failures."
          />
        </p>
      </div>
      <Row items={mlItems} label="Machine learning and generative AI projects" wide />
      <p className="note note--after">
        <Decode
          torch
          text="Rebuilds of four Codebasics course projects. The briefs and the three ML datasets are the course's; the Q&A assistant uses public CFPB guides in place of the course's articles. The lifecycle structure, analysis, evaluation, serving layer, API, tests and deployment are mine. Self-directed learning projects, not commissioned client work. The live demos sleep when idle and may take a moment to wake."
        />
      </p>
    </section>
  )
}
