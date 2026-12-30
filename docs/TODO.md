# To do

Small next steps that have no issue yet. Remove an item when it is done or becomes an issue. Bigger
work belongs in a [plan](plans/v1.md), and what was put off belongs in [DEFERRED.md](DEFERRED.md).

## Repository settings, for the owner

The order matters. GitHub only lets one branch publish the site, and it picks the branch that is the
default when the `github-pages` environment is made. Changing the default later doesn't change it.

- [ ] Rename `master` to `main`
- [ ] Set the Pages source to GitHub Actions
- [ ] Make `dev` the default branch, so GitHub offers the templates
- [ ] Open Settings, Environments, `github-pages` and check that `main` may deploy. If the environment
      isn't there yet, the first deployment makes it: check it then
- [ ] Protect `dev` and `main`: a pull request and the checks **Code** and **Browser**, no force
      pushes, no required approval

## Before version 0.1

- [ ] Choose the picture tool, and check that every model it uses allows a public game
- [ ] Open a Google Cloud account with billing and a spending alert, and record the voices as
      [CLAUDE.md](../CLAUDE.md#recording-the-voices) describes
- [ ] Ask the biology teacher about jalak Bali's home: the sources say savanna, not dry forest
