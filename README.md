# cdk-aws-fargate-github-actions-runner

[![View on Construct Hub](https://constructs.dev/badge?package=%40cloudgardener%2Fcdk-aws-fargate-github-actions-runner)](https://constructs.dev/packages/@cloudgardener/cdk-aws-fargate-github-actions-runner)

CDK construct library to deploy [GitHub Actions self-hosted runner](https://docs.github.com/en/actions/hosting-your-own-runners/about-self-hosted-runners) to AWS Fargate.

This is continuation to [`cdk-github-actions-runner`](https://github.com/nikovirtala/cdk-github-actions-runner) proof-of-concept.

## Example

```ts
import { App, Stack, aws_ecs as ecs, aws_ssm as ssm } from "aws-cdk-lib";
import { GithubActionsRunner } from "@cloudgardener/cdk-aws-fargate-github-actions-runner";

const app = new App();
const stack = new Stack(app, "stack");

// Get GitHub token e.g. from SSM Parameter Store
const token = ecs.Secret.fromSsmParameter(
  ssm.StringParameter.fromSecureStringParameterAttributes(
    stack,
    "GitHubAccessToken",
    {
      parameterName: "GITHUB_ACCESS_TOKEN",
      version: 0,
    }
  )
);

// Assign runner to repository
const context = "https://github.com/cloudgardener/runner-demo";

// Runners can be also assigned to organization
// const context = "https://github.com/cloudgardener";

// Deploy the runner
new GithubActionsRunner(stack, "runner", {
  githubToken: token,
  runnerContext: context,
});
```

## Compatibility

| Dependency       | Supported versions |
| ---------------- | ------------------ |
| `aws-cdk-lib`    | `^2.278.0`         |
| `constructs`     | `^10.8.1`          |
| Node.js          | `>= 20.0.0`        |

The build and the tests run against the lowest `aws-cdk-lib` and `constructs` versions listed here.

## Development

The project is managed with [projen](https://projen.io) and the
[`@nikovirtala/projen-constructs`](https://github.com/nikovirtala/projen-constructs) project type. Change the
configuration in `.projenrc.ts` and run `pnpm exec projen`. Do not edit the generated files.

```bash
pnpm install
pnpm exec projen build   # compile, test and package
```

