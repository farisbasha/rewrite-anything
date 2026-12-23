# Proof

One application so far: the React Boilerplate CRA template (styled-components 5.3.5 in Create React App 5), pre-registered in
[PREREG.md](PREREG.md) (its first section says in which order the draft, the port draft and the A/A run came). The pack's status comes from the proof ledger
(`rwa ledger show styled-components-to-tailwind`), written only by the hosted run on `main`. No result yet: the port and its runs come
next.

## Not covered

From the pre-registration:

- hover, focus and active styles (the radio's hover border and focus ring, the links' opacity), CSS animations (the loading
  indicator's spin and dash; animations are switched off in captures);
- the system theme in a dark browser (the capture browser answers light) and a change of the system theme after load;
- the documentation and GitHub links' targets, the document title and meta tags, the favicon and manifest;
- the dev server, the original's Jest tests and its generators (`internals/`), the real GitHub API, other browsers.
