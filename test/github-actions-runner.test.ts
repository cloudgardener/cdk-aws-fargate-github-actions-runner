import { App, aws_ec2 as ec2, aws_ecs as ecs, Stack, aws_ssm as ssm } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vitest";
import { GithubActionsRunner, type GithubActionsRunnerProps } from "../src";

const RUNNER_CONTEXT = "https://github.com/cloudgardener/runner-demo";

function createStack(
    props: Partial<GithubActionsRunnerProps> = {},
    stackSetup?: (stack: Stack) => Partial<GithubActionsRunnerProps>,
) {
    const app = new App();
    const stack = new Stack(app, "stack");
    const token = ecs.Secret.fromSsmParameter(
        ssm.StringParameter.fromSecureStringParameterAttributes(stack, "GitHubAccessToken", {
            parameterName: "GITHUB_ACCESS_TOKEN",
            version: 0,
        }),
    );
    const extra = stackSetup?.(stack) ?? {};
    const runner = new GithubActionsRunner(stack, "runner", {
        githubToken: token,
        runnerContext: RUNNER_CONTEXT,
        ...props,
        ...extra,
    });
    return { stack, runner, template: Template.fromStack(stack) };
}

describe("GithubActionsRunner defaults", () => {
    const { template } = createStack();

    it("creates its own VPC without NAT gateways", () => {
        template.resourceCountIs("AWS::EC2::VPC", 1);
        template.resourceCountIs("AWS::EC2::NatGateway", 0);
    });

    it("creates its own ECS cluster with Fargate capacity providers", () => {
        template.resourceCountIs("AWS::ECS::Cluster", 1);
        template.hasResourceProperties("AWS::ECS::ClusterCapacityProviderAssociations", {
            CapacityProviders: ["FARGATE", "FARGATE_SPOT"],
        });
    });

    it("prefers Fargate Spot", () => {
        template.hasResourceProperties("AWS::ECS::Service", {
            CapacityProviderStrategy: [
                { CapacityProvider: "FARGATE_SPOT", Weight: 1 },
                { CapacityProvider: "FARGATE", Weight: 0 },
            ],
        });
    });

    it("keeps the logs for 7 days", () => {
        template.hasResourceProperties("AWS::Logs::LogGroup", { RetentionInDays: 7 });
    });

    it("assigns a public IP to the task", () => {
        template.hasResourceProperties("AWS::ECS::Service", {
            DesiredCount: 1,
            NetworkConfiguration: { AwsvpcConfiguration: { AssignPublicIp: "ENABLED" } },
        });
    });
});

describe("GithubActionsRunner options", () => {
    it("uses the given VPC and cluster and creates none", () => {
        const { template } = createStack({}, (stack) => {
            const vpc = ec2.Vpc.fromVpcAttributes(stack, "ExistingVpc", {
                vpcId: "vpc-12345",
                availabilityZones: ["eu-north-1a"],
                publicSubnetIds: ["subnet-12345"],
            });
            const cluster = ecs.Cluster.fromClusterAttributes(stack, "ExistingCluster", {
                clusterName: "existing-cluster",
                vpc,
                securityGroups: [],
            });
            return { vpc, cluster };
        });

        template.resourceCountIs("AWS::EC2::VPC", 0);
        template.resourceCountIs("AWS::EC2::NatGateway", 0);
        template.resourceCountIs("AWS::ECS::Cluster", 0);
        template.hasResourceProperties("AWS::ECS::Service", {
            Cluster: "existing-cluster",
            NetworkConfiguration: { AwsvpcConfiguration: { Subnets: ["subnet-12345"] } },
        });
    });

    it("prefers regular Fargate when useSpotCapacity is false", () => {
        const { template } = createStack({ useSpotCapacity: false });

        template.hasResourceProperties("AWS::ECS::Service", {
            CapacityProviderStrategy: [
                { CapacityProvider: "FARGATE_SPOT", Weight: 0 },
                { CapacityProvider: "FARGATE", Weight: 1 },
            ],
        });
    });

    it("uses logRetentionDays", () => {
        const { template } = createStack({ logRetentionDays: 30 });

        template.hasResourceProperties("AWS::Logs::LogGroup", { RetentionInDays: 30 });
    });
});

describe("GithubActionsRunner container", () => {
    const { template } = createStack();

    it("passes the token as a container secret", () => {
        template.hasResourceProperties("AWS::ECS::TaskDefinition", {
            ContainerDefinitions: [
                Match.objectLike({
                    Secrets: [{ Name: "GITHUB_ACCESS_TOKEN", ValueFrom: Match.anyValue() }],
                }),
            ],
        });
    });

    it("does not pass the token as an environment variable", () => {
        template.hasResourceProperties("AWS::ECS::TaskDefinition", {
            ContainerDefinitions: [
                Match.objectLike({
                    Environment: [{ Name: "GITHUB_ACTIONS_RUNNER_CONTEXT", Value: RUNNER_CONTEXT }],
                }),
            ],
        });
        const taskDefinitions = Object.values(template.findResources("AWS::ECS::TaskDefinition"));
        for (const definition of taskDefinitions) {
            const environment = definition.Properties.ContainerDefinitions[0].Environment as { Name: string }[];
            expect(environment.map((variable) => variable.Name)).not.toContain("GITHUB_ACCESS_TOKEN");
        }
    });
});
