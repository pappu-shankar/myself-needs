# Review rules

Before something lands, in this order:

1. **Does it do what was asked, and only that?** Compare the diff to the request, not to what seemed nice.
2. **Does it break a promise the app makes?** Isolation between users, money correctness, history that stays, data that never leaves the device unencrypted.
3. **Is it checked?** A bug fix has a test that failed before. A new rule is a test or lint rule. A visible change has been looked at.
4. **Is anything left that the next person must know?** Put it in `docs/process/findings.md` with an ID; do not leave it in a comment or a chat.
5. **Is the evidence honest?** Say what was run and what was not. A skipped check is reported as skipped.

## Pull requests

- One purpose per pull request; commits tell the story in order.
- The description says what changed, how it was verified, what is not done, and what the reviewer should look at first.
- No AI attribution lines in commits or descriptions.
- `pnpm verify` and `pnpm e2e` pass before review is requested.
