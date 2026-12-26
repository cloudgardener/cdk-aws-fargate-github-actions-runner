import { AwsCdkConstructLibraryProject, defaults } from "@nikovirtala/projen-constructs";
import { javascript } from "projen";

/* The Node.js version the build, CI and mise use: the library's default. */
const buildNodeVersion = defaults.minNodeVersion;

const project = new AwsCdkConstructLibraryProject({
    name: "@cloudgardener/cdk-aws-fargate-github-actions-runner",
    description: "CDK construct library to deploy GitHub Actions self-hosted runner to AWS Fargate.",
    repositoryUrl: "https://github.com/cloudgardener/cdk-aws-fargate-github-actions-runner.git",
    license: "MIT",
    majorVersion: 1,
    author: "Niko Virtala",
    authorAddress: "niko@cloudgardener.dev",
    defaultReleaseBranch: "main",
    /*
     * Lowest aws-cdk-lib that the build and the tests run against, and the floor of the peer
     * dependency (`^2.278.0`).
     *
     * AWS publishes no end-of-life dates for aws-cdk-lib minor versions, so the rule is: the lowest
     * version without a known advisory of moderate or higher severity, in aws-cdk-lib itself or in a
     * dependency it bundles. To apply it:
     *   1. List the advisories of aws-cdk-lib: `gh api repos/aws/aws-cdk/security-advisories`.
     *   2. Install the candidate and the latest constructs in an empty directory and run
     *      `npm audit --omit=dev` there. This finds the bundled dependencies (minimatch, brace-expansion).
     *   3. Take the lowest version where both lists have nothing of moderate or higher severity.
     * Checked on 2026-12-26: 2.278.0 has two low advisories in the bundled minimatch left.
     * Before it, GHSA-h6j4-qpp7-q28p (moderate, fixed in 2.267.0) and the bundled minimatch
     * GHSA-g3hv-75wg-m249 (moderate, fixed in 2.278.0).
     */
    cdkVersion: "2.278.0",
    /*
     * `@types/node` follows `minNodeVersion` by default, which would be 20. Vitest 5 declares
     * `@types/node` ^22 || >=24 as a peer, so take the lowest major it accepts.
     */
    devDeps: ["@nikovirtala/projen-constructs", "@types/node@^22"],
    /*
     * The library applies its jsii default (which follows its TypeScript version) to JsiiProject
     * only, so AwsCdkConstructLibraryProject would fall back to projen's own default.
     */
    jsiiVersion: defaults.jsiiVersion,
    /*
     * `minNodeVersion` becomes `engines.node` of the published package, so it is the lowest Node.js
     * version users may run: the one aws-cdk-lib itself accepts. The build, the workflows and mise use
     * the library's default Node.js instead.
     */
    minNodeVersion: "20.0.0",
    workflowNodeVersion: buildNodeVersion,
    miseOptions: { nodeVersion: buildNodeVersion },
    npmAccess: javascript.NpmAccess.PUBLIC,
    catalog: {
        announce: true,
        twitter: "nikovirtala",
    },
    keywords: ["aws", "cdk", "aws-cdk", "fargate", "github", "github-actions", "runner"],
});

/*
 * The library does not exclude these files from the package (the 1.0.739 release did not contain
 * them). The construct needs only lib/ and image/.
 */
project.npmignore?.exclude("/Brewfile", "/pnpm-workspace.yaml");

project.synth();
