import { automationItems, mlItems, words } from '../content'
import { Decode, Title } from './Decode'
import { Row } from './Row'

export function Automations() {
  return (
    <section id="work" className="projects">
      <div className="head">
        <Title as="const CONSTANT_CASE = [">Automation Projects</Title>
        <p className="note">
          <Decode text={words.workNote} torch />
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
          <Decode text={words.mlIntro} torch />
        </p>
      </div>
      <Row items={mlItems} label="Machine learning and generative AI projects" wide />
      <p className="note note--after">
        <Decode text={words.mlNote} torch />
      </p>
    </section>
  )
}
