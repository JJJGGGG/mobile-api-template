# Deploying

<!-- adapt: the template chooses no cloud. Fill this in with the app's provider, commands and accounts. -->

No deployment is set up yet. Agents never deploy without your OK in the session, and show the planned diff first.

## Before the first deploy

- [ ] A separate account or project for this app, never the organization's root one.
- [ ] Single sign-on with MFA, and real credentials only in the cloud's secret store.
- [ ] Budget alarms and spending limits.

## Steps

<!-- part:api -->
- API: build the image with `docker build -f apps/api/Dockerfile -t api .`, run the migrations from CI, then release the image.
<!-- end:part -->
<!-- part:mobile -->
- App: build a release with `BUILD_VARIANT` unset (`docs/build-variants.md`), then submit it to the stores.
<!-- end:part -->

## After deploying

- [ ] The logs hold no user data.
<!-- part:api -->
- [ ] `GET /health/live` and `GET /health/ready` answer 200.
<!-- end:part -->
<!-- part:mobile -->
- [ ] The released app opens and reaches its services.
<!-- end:part -->
