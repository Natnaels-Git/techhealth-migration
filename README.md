# TechHealth – AWS Healthcare Infrastructure Migration

## Project Overview

TechHealth is a simulated healthcare patient portal infrastructure migration project built using Amazon Web Services (AWS), AWS Cloud Development Kit (CDK), and TypeScript.

The objective of this project was to design, provision, and deploy a scalable and secure cloud infrastructure while implementing an automated CI/CD pipeline using GitHub Actions.

The project demonstrates practical experience with Infrastructure as Code (IaC), AWS networking, compute resources, managed databases, load balancing, identity and access management, and automated deployments.

## Project Objectives

- Design and deploy a multi-AZ AWS infrastructure.
- Implement Infrastructure as Code using AWS CDK and TypeScript.
- Configure an Application Load Balancer for incoming application traffic.
- Deploy EC2 instances using an Auto Scaling Group.
- Provision a private Amazon RDS MySQL database.
- Configure security groups and IAM roles.
- Implement HTTPS using AWS Certificate Manager.
- Automate testing and infrastructure deployment using GitHub Actions.
- Authenticate GitHub Actions with AWS using OpenID Connect (OIDC).

## AWS Architecture

The infrastructure consists of the following components:


## Architecture Diagram

```mermaid
flowchart TB
    Internet((Internet))

    subgraph VPC["Amazon VPC - 10.0.0.0/16"]
        ALB["Application Load Balancer<br/>HTTP 80 → HTTPS 443"]

        subgraph AZ1["Availability Zone 1"]
            PUB1["Public Subnet"]
            EC2A["EC2 Instance 1"]
            DB1["Isolated Private DB Subnet"]
        end

        subgraph AZ2["Availability Zone 2"]
            PUB2["Public Subnet"]
            EC2B["EC2 Instance 2"]
            DB2["Isolated Private DB Subnet"]
        end

        RDS[("Amazon RDS<br/>MySQL 8.0<br/>Single-AZ")]

        ALB --> EC2A
        ALB --> EC2B

        EC2A --> RDS
        EC2B --> RDS
    end

    Internet --> ALB

    classDef public fill:#dbeafe,stroke:#2563eb,color:#111827
    classDef compute fill:#dcfce7,stroke:#16a34a,color:#111827
    classDef database fill:#fef3c7,stroke:#d97706,color:#111827

    class PUB1,PUB2 public
    class EC2A,EC2B compute
    class RDS database
```

### Networking
- Amazon VPC with CIDR range `10.0.0.0/16`.
- Two Availability Zones.
- Public subnets host the Application Load Balancer and EC2 instances.
- Isolated private subnets host the RDS database.
- No NAT Gateways are configured.



### Networking
- Amazon VPC with CIDR block `10.0.0.0/16`.
- Two Availability Zones.
- Public subnets hosting the Application Load Balancer and EC2 instances.
- Isolated private subnets hosting the RDS database.
- No NAT gateways, reducing infrastructure costs.

### Compute
- Amazon EC2 running Amazon Linux 2023.
- Two instances managed by an Auto Scaling Group.
- Instance type: `t3.micro`.
- Apache HTTP Server installed through EC2 user data.
- EC2 instances receive application traffic through the Application Load Balancer.

### Load Balancing
- Internet-facing Application Load Balancer.
- HTTP traffic redirected to HTTPS.
- HTTPS traffic forwarded to the EC2 target group.
- Health checks configured to monitor application availability.

### Database
- Amazon RDS for MySQL 8.0.
- Instance class: `db.t3.micro`.
- 20 GB allocated storage.
- Storage encryption enabled.
- Database deployed in isolated private subnets.
- Public accessibility disabled.
- Multi-AZ database deployment disabled for this learning environment.

### Security
- Security groups control communication between infrastructure components.
- EC2 instances accept HTTP traffic only from the ALB security group.
- RDS accepts MySQL traffic only from the EC2 security group.
- EC2 IAM role includes Systems Manager access.
- Database credentials generated and stored in AWS Secrets Manager.
- RDS storage encryption enabled.

### HTTPS
AWS Certificate Manager was used to import a self-signed TLS certificate.

The ALB listens on HTTPS port 443 and redirects HTTP traffic to HTTPS.

**Important:** The certificate is self-signed and intended for demonstration purposes. It is not publicly trusted, and production deployments should use a publicly trusted certificate matching the application's domain.

## Technologies and AWS Services

| Technology / Service | Purpose |
|---|---|
| AWS CDK | Infrastructure as Code |
| TypeScript | Infrastructure definition |
| Amazon VPC | Network isolation |
| Amazon EC2 | Application compute |
| Auto Scaling Group | Instance management |
| Application Load Balancer | Traffic distribution |
| Amazon RDS | Managed MySQL database |
| AWS Secrets Manager | Database credentials |
| AWS IAM | Identity and access management |
| AWS Certificate Manager | TLS certificate management |
| AWS Systems Manager | Instance management |
| AWS CloudFormation | Infrastructure provisioning |
| Git and GitHub | Version control |
| GitHub Actions | CI/CD automation |
| GitHub OIDC | Secure AWS authentication |

## Infrastructure as Code

The infrastructure was developed using AWS CDK with TypeScript.

The CDK application defines the networking, compute, database, security groups, IAM permissions, load balancing, and certificate configuration.

CloudFormation is responsible for provisioning and managing the deployed AWS resources.

This approach allows infrastructure changes to be version-controlled, repeatable, and reviewed before deployment.

## CI/CD Pipeline

GitHub Actions automates the project's build, testing, infrastructure synthesis, and deployment process.

### Continuous Integration (CI)

When a pull request targets the `main` branch, the pipeline:

1. Checks out the repository.
2. Installs Node.js dependencies.
3. Compiles TypeScript.
4. Runs automated Jest tests.
5. Executes CDK synthesis.

### Continuous Deployment (CD)

When changes are pushed to the protected `main` branch, the deployment job:

1. Checks out the updated repository.
2. Installs dependencies.
3. Authenticates with AWS using GitHub OIDC.
4. Verifies the AWS identity.
5. Executes `cdk deploy`.

This automates infrastructure deployment without requiring long-lived AWS access keys to be stored in GitHub.

### GitHub Branch Protection

The `main` branch is protected to encourage controlled changes through pull requests and automated validation.

The intended development workflow is:

Feature branch → Commit → Push → Pull Request → Automated CI → Review → Merge → Automated Deployment.

## Repository Structure

```text
techhealth-migration/
│
├── bin/
│   └── techhealth-migration.ts
│
├── lib/
│   └── techhealth-migration-stack.ts
│
├── test/
│   └── techhealth-migration.test.ts
│
├── .github/
│   └── workflows/
│       └── main.yml
│
├── .gitignore
├── cdk.json
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## Deployment Instructions

### Prerequisites

- Node.js and npm
- AWS CLI
- AWS CDK CLI
- TypeScript
- An AWS account with appropriate IAM permissions
- Git

### Clone the repository

```bash
git clone git@github.com:Natnaels-Git/techhealth-migration.git

cd techhealth-migration
```

### Install dependencies

```bash
npm ci
```

### Configure AWS credentials

Configure your AWS CLI credentials and select the appropriate AWS region.

### Build and test

```bash
npm run build
npm test
```

### Synthesize infrastructure

```bash
npx cdk synth
```

### Deploy infrastructure

```bash
npx cdk deploy
```

For automated deployments, GitHub Actions executes the deployment process after changes are merged into `main`.

## Cost Management and Cleanup

This project uses AWS resources that may incur charges, including EC2, RDS, and the Application Load Balancer.

For a temporary learning environment, the infrastructure can be removed using:

```bash
npx cdk destroy
```

The GitHub repository, source code, and GitHub Actions workflow remain available after destroying the AWS application stack.

The CDK bootstrap resources and separately configured IAM/OIDC resources are not automatically removed by destroying the application stack.

## Project Scope and Future Improvements

This project establishes the infrastructure foundation for a simulated healthcare patient portal.

Potential future improvements include:

- Integrating a functional healthcare web application.
- Connecting the application to the RDS database.
- Implementing a publicly trusted HTTPS certificate and custom domain.
- Moving application instances into private subnets with controlled outbound access.
- Replacing temporary broad deployment permissions with least-privilege IAM policies.
- Implementing CloudWatch monitoring and alerting.
- Introducing separate development and production environments.
- Adding deployment approval gates.

## Repository

**GitHub:** https://github.com/Natnaels-Git/techhealth-migration

---

*This is a cloud engineering portfolio project demonstrating AWS infrastructure design, Infrastructure as Code, automated testing, and CI/CD deployment.*