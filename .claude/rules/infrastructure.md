---
paths:
  - "infra/**"
---

# Infrastructure

The template chooses no cloud and has no `infra/` folder. These rules apply once an app adds one. <!-- adapt: add the provider and its tools -->

- **Decision:** Infrastructure is code in the repo, never set up by hand in a console. (user)
  - **Why:** It can then be reviewed, repeated and removed.
  - **Implications:**
    - Infrastructure code has its own tests, and a plan (or synth) works offline.
    - A security linter for the infrastructure code runs on every plan, such as `cdk-nag` on AWS.

- **Decision:** Agents never deploy or destroy anything; they show the planned diff and wait for the user's OK. (user)
  - **Why:** A cloud change can cost money or delete data.

- **Decision:** Every log group has a retention period, the database has deletion protection, and database logs record no statements with user data. (user)
  - **Why:** Logs and data then live only as long, and in as much detail, as intended.

- **Decision:** Budget alarms and spending limits exist before the first deploy. (user)
  - **Why:** A mistake or abuse has a limited cost.
  <!-- part:api -->
  - **Implications:**
    - The API is throttled at the gateway too, because its own rate limit is per instance.
  <!-- end:part -->

- **Decision:** Permissions are least privilege: each role gets only what it uses. (user)
  - **Why:** A leaked or misused role then reaches little.
