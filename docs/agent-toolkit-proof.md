# AWS Agent Toolkit Amplify skill: proof log

Sanitized log. No credentials, account IDs, or secrets are recorded here.

## 2026-12-23 IST, step 1 local build

- Node.js: v24.22.1 (meets the Node 24+ prerequisite in the Amplify agent docs).
- AWS CLI: not preinstalled on the build VM. Installed official AWS CLI v2
  (aws-cli/2.44.7) from awscli.amazonaws.com into a local tools folder. Free,
  no credentials configured, no AWS resources touched.
- Ran the official command in the app folder:
  `aws agent-toolkit add-skill --skill-name aws-amplify`
- Result: blocked by the build VM egress proxy. The CLI could not connect
  through the proxy, and direct egress failed TLS validation. No skill files
  were installed and no credentials were used or requested.
- Next step: rerun the same official command in an environment with normal
  AWS egress (Sahin's machine or the deploy session) before deployment, keep
  the dated terminal output, and note which decisions the skill influenced.
  Do not claim skill usage in the article until that succeeds.

Official docs: https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html
