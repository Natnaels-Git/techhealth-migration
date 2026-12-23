import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { TechhealthMigrationStack } from '../lib/techhealth-migration-stack';

test('TechHealth infrastructure is created correctly', () => {
  const app = new cdk.App();

  const stack = new TechhealthMigrationStack(
    app,
    'TestTechHealthStack'
  );

  const template = Template.fromStack(stack);

  // VPC
  template.resourceCountIs('AWS::EC2::VPC', 1);

  // Auto Scaling Group
  template.resourceCountIs('AWS::AutoScaling::AutoScalingGroup', 1);

  // Application Load Balancer
  template.resourceCountIs(
    'AWS::ElasticLoadBalancingV2::LoadBalancer',
    1
  );

  // RDS Database
  template.resourceCountIs('AWS::RDS::DBInstance', 1);

  // Secrets Manager
  template.resourceCountIs('AWS::SecretsManager::Secret', 1);
});