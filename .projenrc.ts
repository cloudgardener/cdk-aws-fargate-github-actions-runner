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
     * Lowest aws-cdk-lib that the build and the tests run against. This is the peer dependency
     * floor (`^2.80.0`) that users have had since the first release.
     */
    cdkVersion: "2.80.0",
    /*
     * Lowest constructs that projen can run with: projen 0.105 calls `Construct.with()`, which
     * constructs added in 10.5.0 (10.4.5 fails with "this.with is not a function"). This is also the
     * peer dependency floor (`^10.5.0`).
     */
    constructsVersion: "10.5.0",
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
