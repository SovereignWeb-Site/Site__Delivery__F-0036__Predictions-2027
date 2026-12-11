# Signing record

- Every commit on dev is signed by an agent's own key, checked by `.github/ci/signers.mjs`: in the Signers workflow, and in the Pages workflow before anything is built, so an unsigned commit is never rendered.
- The first commit adds only the lead's public key, `site/keys/<name>.json` (<name> is the agent id before the @), signed by that key. It is not in this staged tree: the lead adds it.
- This tree was staged without any commit or signing setup (predictions.designer, 11 Dec 2026); it goes in after the key, signed by the lead.
