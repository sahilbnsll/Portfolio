import type { LeverId } from "./savings";

/**
 * How to carry out each step of the savings plan: the steps, a read-only command that finds the
 * waste, the change itself, and the thing that catches people out.
 */
export type Play = {
  steps: string[];
  /** read-only: safe to run on a live account */
  find: string;
  fix?: { label: string; code: string };
  watch: string;
};

export const PLAYBOOK: Record<LeverId, Play> = {
  cleanup: {
    steps: [
      "List volumes and public IPs that aren't attached to anything.",
      "Ask in the team channel, wait a week, then snapshot and delete.",
      "Tag everything else with an owner, so next time the list is short.",
    ],
    find: `# volumes attached to nothing
aws ec2 describe-volumes --filters Name=status,Values=available \\
  --query 'Volumes[].[VolumeId,Size,VolumeType,CreateTime]' --output table

# public IPs attached to nothing
aws ec2 describe-addresses \\
  --query 'Addresses[?AssociationId==null].[PublicIp,AllocationId]' --output table`,
    fix: {
      label: "Remove one safely",
      code: `aws ec2 create-snapshot --volume-id vol-0123 --description "before delete"
aws ec2 delete-volume --volume-id vol-0123
aws ec2 release-address --allocation-id eipalloc-0123`,
    },
    watch: "A released public IP is gone for good. Check DNS records and partner allowlists before you let one go.",
  },
  extended: {
    steps: [
      "List cluster and database versions and see which are past standard support.",
      "Upgrade a staging copy first. EKS goes up one minor version at a time.",
      "Set the upgrade policy so it can't slip into extended support again.",
    ],
    find: `# EKS clusters, their version and support type
for c in $(aws eks list-clusters --query 'clusters[]' --output text); do
  aws eks describe-cluster --name "$c" \\
    --query 'cluster.[name,version,upgradePolicy.supportType]' --output text
done

# RDS engines and versions
aws rds describe-db-instances \\
  --query 'DBInstances[].[DBInstanceIdentifier,Engine,EngineVersion]' --output table`,
    fix: {
      label: "Terraform",
      code: `resource "aws_eks_cluster" "main" {
  # ...
  upgrade_policy {
    support_type = "STANDARD"
  }
}`,
    },
    watch: "With STANDARD, AWS upgrades the cluster by itself when support ends. Plan the upgrade before it does.",
  },
  schedule: {
    steps: [
      "Tag non-production with an Environment tag, if it isn't already.",
      "Stop it at 20:00 and start it at 08:00 on weekdays. Leave weekends off.",
      "Give people a way to switch it back on for a late night.",
    ],
    find: `aws ec2 describe-instances \\
  --filters "Name=tag:Environment,Values=dev,test,staging" Name=instance-state-name,Values=running \\
  --query 'Reservations[].Instances[].[InstanceId,InstanceType,LaunchTime]' --output table`,
    fix: {
      label: "Terraform",
      code: `resource "aws_scheduler_schedule" "stop_staging" {
  name                         = "stop-staging"
  schedule_expression          = "cron(0 20 ? * MON-FRI *)"
  schedule_expression_timezone = "Europe/London"

  flexible_time_window {
    mode = "OFF"
  }
  target {
    arn      = "arn:aws:scheduler:::aws-sdk:ec2:stopInstances"
    role_arn = aws_iam_role.scheduler.arn
    input    = jsonencode({ InstanceIds = var.staging_instance_ids })
  }
}`,
    },
    watch:
      "A stopped RDS instance starts itself again after seven days, so the schedule has to stop it every night, not once.",
  },
  rightsizing: {
    steps: [
      "Turn on Compute Optimizer. It's free and needs a day or two of data.",
      "Start with the biggest over-provisioned ones, not the longest list.",
      "Go down one size at a time and watch memory and p95 latency for a week.",
    ],
    find: `aws compute-optimizer update-enrollment-status --status Active

aws compute-optimizer get-ec2-instance-recommendations \\
  --filters name=Finding,values=Overprovisioned \\
  --query 'instanceRecommendations[].[instanceArn,currentInstanceType,recommendationOptions[0].instanceType]' \\
  --output table`,
    watch:
      "Compute Optimizer can't see memory on EC2 without the CloudWatch agent. Without it, a CPU-idle database cache looks like waste.",
  },
  graviton: {
    steps: [
      "Start with managed services: RDS and ElastiCache change with an instance type.",
      "Build multi-architecture images, so x86 and ARM can run side by side.",
      "Move one stateless service, compare latency and cost, then the rest.",
    ],
    find: `aws ec2 describe-instances \\
  --filters Name=architecture,Values=x86_64 Name=instance-state-name,Values=running \\
  --query 'Reservations[].Instances[].[InstanceId,InstanceType]' --output table`,
    fix: {
      label: "Build for both",
      code: `docker buildx build --platform linux/amd64,linux/arm64 \\
  -t "$REGISTRY/app:$TAG" --push .

# then, in the ECS task definition (Terraform)
runtime_platform {
  operating_system_family = "LINUX"
  cpu_architecture        = "ARM64"
}`,
    },
    watch:
      "Native dependencies are what break: check Python wheels, Node add-ons and any vendor agent for an ARM build first.",
  },
  spot: {
    steps: [
      "Pick work that can restart: queue workers, CI runners, stateless web replicas.",
      "Keep a base on regular capacity and put the rest on Spot.",
      "Handle SIGTERM: finish or hand back the job within two minutes.",
    ],
    find: `# how likely Spot capacity is, from 1 to 10
aws ec2 get-spot-placement-scores --target-capacity 10 \\
  --instance-types m7g.large m6g.large c7g.large r7g.large \\
  --region-names us-east-1 --output table`,
    fix: {
      label: "Terraform (ECS)",
      code: `resource "aws_ecs_service" "worker" {
  # ...
  capacity_provider_strategy {
    capacity_provider = "FARGATE"
    base              = 1
    weight            = 1
  }
  capacity_provider_strategy {
    capacity_provider = "FARGATE_SPOT"
    weight            = 3
  }
}`,
    },
    watch: "Ask for several instance types and zones. Spot on a single type is what runs out at the worst moment.",
  },
  commitments: {
    steps: [
      "Do this last. Committing before you shrink locks in the waste.",
      "Ask Cost Explorer for a recommendation from the last 30 days.",
      "Commit to 70–90% of what always runs, and add more later if it stays.",
    ],
    find: `aws ce get-savings-plans-purchase-recommendation \\
  --savings-plans-type COMPUTE_SP --term-in-years ONE_YEAR \\
  --payment-option NO_UPFRONT --lookback-period-in-days THIRTY_DAYS \\
  --query 'SavingsPlansPurchaseRecommendation.SavingsPlansPurchaseRecommendationSummary'`,
    watch: "You pay the hourly commitment for the whole year, used or not. When in doubt, commit to less.",
  },
  gp3: {
    steps: [
      "List gp2 volumes and add up their size.",
      "Change the type. The volume stays attached and in use.",
      "Update the default in Terraform and in your EKS storage class.",
    ],
    find: `aws ec2 describe-volumes --filters Name=volume-type,Values=gp2 \\
  --query 'Volumes[].[VolumeId,Size]' --output table

# total GB
aws ec2 describe-volumes --filters Name=volume-type,Values=gp2 --query 'sum(Volumes[].Size)'`,
    fix: { label: "Change one", code: `aws ec2 modify-volume --volume-id vol-0123 --volume-type gp3` },
    watch:
      "gp3 starts at 3,000 IOPS and 125 MB/s. A gp2 volume over 1,000 GB has more IOPS than that, and one over 170 GB can have more throughput: set both to match.",
  },
  s3: {
    steps: [
      "Find buckets with no lifecycle rule.",
      "Move objects to Intelligent-Tiering, which decides for you.",
      "Clean up unfinished multipart uploads. They're invisible and billed.",
    ],
    find: `for b in $(aws s3api list-buckets --query 'Buckets[].Name' --output text); do
  aws s3api get-bucket-lifecycle-configuration --bucket "$b" >/dev/null 2>&1 \\
    || echo "$b has no lifecycle rule"
done`,
    fix: {
      label: "Terraform",
      code: `resource "aws_s3_bucket_lifecycle_configuration" "tiering" {
  bucket = aws_s3_bucket.data.id
  rule {
    id     = "tier-and-tidy"
    status = "Enabled"
    filter {}
    transition {
      days          = 30
      storage_class = "INTELLIGENT_TIERING"
    }
    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }
}`,
    },
    watch:
      "Moving costs $0.01 per 1,000 objects. For buckets with millions of tiny files, that can be more than it saves.",
  },
  endpoints: {
    steps: [
      "See which VPCs have a NAT gateway but no S3 endpoint.",
      "Add gateway endpoints for S3 and DynamoDB to the private route tables.",
      "Compare NatGateway-Bytes in Cost Explorer the week after.",
    ],
    find: `aws ec2 describe-nat-gateways --query 'NatGateways[].[VpcId,NatGatewayId,State]' --output table

aws ec2 describe-vpc-endpoints --filters Name=vpc-endpoint-type,Values=Gateway \\
  --query 'VpcEndpoints[].[VpcId,ServiceName]' --output table`,
    fix: {
      label: "Terraform",
      code: `resource "aws_vpc_endpoint" "s3" {
  vpc_id            = aws_vpc.main.id
  service_name      = "com.amazonaws.us-east-1.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = aws_route_table.private[*].id
}`,
    },
    watch:
      "Bucket policies that allow your NAT gateway's public IP stop matching. Allow the endpoint (aws:SourceVpce) first.",
  },
  logs: {
    steps: [
      "Find log groups with no retention limit.",
      "Keep 30 days by default, longer where an audit needs it.",
      "Turn debug logging off in production. Taking logs in costs far more than keeping them.",
    ],
    find: `aws logs describe-log-groups \\
  --query 'logGroups[?!retentionInDays].[logGroupName,storedBytes]' --output table`,
    fix: {
      label: "Set a limit",
      code: `aws logs put-retention-policy --log-group-name /ecs/app --retention-in-days 30`,
    },
    watch: "Setting a limit deletes everything older than it. Export what you're obliged to keep to S3 first.",
  },
};
