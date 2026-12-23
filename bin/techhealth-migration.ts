#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib/core';
import { TechhealthMigrationStack } from '../lib/techhealth-migration-stack';

const app = new cdk.App();

new TechhealthMigrationStack(app, 'TechhealthMigrationStack', {
  env: {
    account: '222580014779',
    region: 'us-east-1',
  },
});