import { hex, plain, sky } from '../src/stage/colour.ts'

/** The plain colours that belong to a page of the light look, as a rule for the style sheet. On a white page a white button would not show, so it gets a grey one. */
export function rule(name, colours) {
  const { night, shade, white } = plain(sky(colours)), plate = white ? ['5 7 11 / 0.08', '5 7 11 / 0.15'] : ['255 255 255 / 0.55', '255 255 255 / 0.85']
  return `:root[data-theme='light'][data-page='${name}'] {
  --night: ${hex(night)};
  --shade: ${hex(shade)};
  --plate: rgb(${plate[0]});
  --plate-up: rgb(${plate[1]});
}
`
}
