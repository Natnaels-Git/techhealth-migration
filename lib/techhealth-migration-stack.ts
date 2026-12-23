import * as cdk from 'aws-cdk-lib';
import { Stack, StackProps } from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as autoscaling from 'aws-cdk-lib/aws-autoscaling';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';

import { Construct } from 'constructs';

export class TechhealthMigrationStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // VPC Configuration
    const vpc = new ec2.Vpc(this, 'TechHealthVPC', {
      vpcName: 'TechHealth-VPC',
      maxAzs: 2,

      natGateways: 0,

      subnetConfiguration: [
        {
          name: 'PublicSubnet',
          subnetType: ec2.SubnetType.PUBLIC,
          cidrMask: 24,
        },
        {
          name: 'PrivateDatabaseSubnet',
          subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
          cidrMask: 24,
        },
      ],
    });

// Application Load Balancer Security Group
const albSecurityGroup = new ec2.SecurityGroup(this, 'ALBSecurityGroup', {
  vpc,
  description: 'Security group for TechHealth Application Load Balancer',
  allowAllOutbound: true,
});

albSecurityGroup.addIngressRule(
  ec2.Peer.anyIpv4(),
  ec2.Port.tcp(80),
  'Allow HTTP traffic from the internet'
);

albSecurityGroup.addIngressRule(
  ec2.Peer.anyIpv4(),
  ec2.Port.tcp(443),
  'Allow HTTPS traffic from the internet'
);

// EC2 Security Group
const ec2SecurityGroup = new ec2.SecurityGroup(this, 'EC2SecurityGroup', {
  vpc,
  description: 'Security group for TechHealth EC2 instances',
  allowAllOutbound: true,
});

ec2SecurityGroup.addIngressRule(
  albSecurityGroup,
  ec2.Port.tcp(80),
  'Allow HTTP traffic from ALB only'

);


// RDS Security Group
const rdsSecurityGroup = new ec2.SecurityGroup(this, 'RDSSecurityGroup', {
  vpc,
  description: 'Security group for TechHealth RDS database',
  allowAllOutbound: true,
});

// Allow MySQL traffic exclusively from EC2
rdsSecurityGroup.addIngressRule(
  ec2SecurityGroup,
  ec2.Port.tcp(3306),
  'Allow MySQL traffic from EC2 only'
);

// IAM Role for EC2
const ec2Role = new iam.Role(this, 'TechHealthEC2Role', {
  assumedBy: new iam.ServicePrincipal('ec2.amazonaws.com'),
  description: 'IAM role for TechHealth EC2 instances',
});

// Attach SSM Managed Instance Core policy
ec2Role.addManagedPolicy(
  iam.ManagedPolicy.fromAwsManagedPolicyName(
    'AmazonSSMManagedInstanceCore'
  )
);
// EC2 User Data - Install and configure Apache
const userData = ec2.UserData.forLinux();

userData.addCommands(
  'dnf update -y',
  'dnf install -y httpd',
  'systemctl enable httpd',
  'systemctl start httpd',
  `echo '<html><body><h1>TechHealth Patient Portal</h1><p>Application server is running.</p></body></html>' > /var/www/html/index.html`
);


// EC2 Auto Scaling Group
const applicationFleet = new autoscaling.AutoScalingGroup(
  this,
  'TechHealthAutoScalingGroup',
  {
    vpc,

    vpcSubnets: {
      subnetType: ec2.SubnetType.PUBLIC,
    },

    instanceType: ec2.InstanceType.of(
      ec2.InstanceClass.T3,
      ec2.InstanceSize.MICRO
    ),

    machineImage: ec2.MachineImage.latestAmazonLinux2023(),

    securityGroup: ec2SecurityGroup,

    role: ec2Role,

    minCapacity: 2,
    maxCapacity: 2,
    desiredCapacity: 2,

   userData,
  }
);

// Application Load Balancer
const loadBalancer = new elbv2.ApplicationLoadBalancer(
  this,
  'TechHealthALB',
  {
    vpc,
    internetFacing: true,
    securityGroup: albSecurityGroup,
    vpcSubnets: {
      subnetType: ec2.SubnetType.PUBLIC,
    },
  }
);

// Import the SSL/TLS certificate from AWS Certificate Manager
const certificate = acm.Certificate.fromCertificateArn(
  this,
  'TechHealthCertificate',
  'arn:aws:acm:us-east-1:222580014779:certificate/fd6b1a07-dff3-4c4c-9eb3-e0f2cb2a48c1'
);

// HTTPS listener on port 443
const httpsListener = loadBalancer.addListener('HttpsListener', {
  port: 443,
  certificates: [certificate],
  open: false,
});

// Forward HTTPS traffic to our EC2 Auto Scaling Group
httpsListener.addTargets('TechHealthEC2Targets', {
  port: 80,
  targets: [applicationFleet],
  healthCheck: {
    path: '/',
    healthyHttpCodes: '200-399',
  },
});

// Redirect HTTP traffic from port 80 to HTTPS port 443
loadBalancer.addListener('HttpRedirectListener', {
  port: 80,
  open: false,
  defaultAction: elbv2.ListenerAction.redirect({
    protocol: 'HTTPS',
    port: '443',
    permanent: true,
  }),
});

// RDS MySQL Database
const database = new rds.DatabaseInstance(this, 'TechHealthDatabase', {
  engine: rds.DatabaseInstanceEngine.mysql({
    version: rds.MysqlEngineVersion.VER_8_0,
  }),

  vpc,

  vpcSubnets: {
    subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
  },

  securityGroups: [rdsSecurityGroup],

  instanceType: ec2.InstanceType.of(
    ec2.InstanceClass.BURSTABLE3,
    ec2.InstanceSize.MICRO
  ),

  allocatedStorage: 20,
  maxAllocatedStorage: 20,

  storageEncrypted: true,

  credentials: rds.Credentials.fromGeneratedSecret('admin'),

  databaseName: 'TechHealthDB',

  multiAz: false,

  publiclyAccessible: false,

  removalPolicy: cdk.RemovalPolicy.DESTROY,

  deletionProtection: false,
});
// Allow EC2 to retrieve database credentials from Secrets Manager
database.secret?.grantRead(ec2Role);

// RDS Outputs
new cdk.CfnOutput(this, 'TechHealthDatabaseEndpoint', {
  value: database.dbInstanceEndpointAddress,
  description: 'TechHealth RDS Database Endpoint',
});

new cdk.CfnOutput(this, 'TechHealthDatabasePort', {
  value: database.dbInstanceEndpointPort,
  description: 'TechHealth RDS Database Port',
});


// Output ALB DNS
new cdk.CfnOutput(this, 'TechHealthALBDNS', {
  value: loadBalancer.loadBalancerDnsName,
  description: 'TechHealth Application Load Balancer DNS',
});

    // Output VPC ID
    new cdk.CfnOutput(this, 'TechHealthVPC-ID', {
      value: vpc.vpcId,
      description: 'TechHealth VPC ID',
    });
  }
}