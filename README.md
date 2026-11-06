# viewgrams

A modern Mermaid diagram viewer and editor built with Next.js and AWS.

## Features

- Create and edit Mermaid diagrams, with Mermaid syntax highlighting, autocomplete and inline error markers
- Real-time rendering that keeps the last good diagram on screen while you fix errors
- Pan and zoom (drag, Ctrl/pinch to zoom, fit to screen) in the editor, focus view and shared view
- Themes (default, neutral, forest, dark, base), a hand-drawn style and background options
- Export SVG, PNG (1×/2×/4×) and `.mmd` source; copy as PNG, SVG markup or a Markdown code block
- 21 searchable templates covering every Mermaid diagram type
- Save diagrams to AWS (DynamoDB), with compact image thumbnails
- Read-only share links that work without an account
- User authentication with AWS Cognito
- GraphQL API with AWS AppSync

## Tech Stack

- **Frontend:** Next.js 16, React 19, TypeScript
- **Styling:** Tailwind CSS
- **Diagrams:** Mermaid.js
- **Backend:** AWS AppSync (GraphQL)
- **Database:** AWS DynamoDB
- **Storage:** AWS S3 (SVG + source uploads)
- **Authentication:** AWS Cognito
- **Infrastructure:** Terraform/OpenTofu

## Getting Started

### Prerequisites

- Node.js 20+
- AWS Account
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/opyjo/viewgrams.git
cd viewgrams
```

2. Install dependencies:
```bash
npm install
```

3. Set up AWS infrastructure (see `AWS_DEPLOYMENT_GUIDE.md`)

4. Create `.env.local` file:
```bash
NEXT_PUBLIC_APPSYNC_URL=your_appsync_url
NEXT_PUBLIC_COGNITO_USER_POOL_ID=your_pool_id
NEXT_PUBLIC_COGNITO_CLIENT_ID=your_client_id
NEXT_PUBLIC_COGNITO_REGION=us-east-2
# Public, read-only key used by share links (tofu output -raw appsync_public_api_key)
NEXT_PUBLIC_APPSYNC_API_KEY=da2-your_public_api_key
AWS_REGION=us-east-2
AWS_S3_BUCKET=your_bucket_name
```
Make sure your server/runtime has AWS credentials with permission to upload to the S3 bucket
(`AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY` locally, or an IAM role in production).

5. Run the development server:
```bash
npm run dev
```

### Testing

```bash
npm test
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Sharing diagrams

Signed-in users can turn on a read-only link for a saved diagram (**Share** in the editor header).
Links open at `/shared/<diagram id>` and work without an account.

This uses an AppSync API key that can call only `getPublicDiagram`; every other operation still
requires Cognito. After `tofu apply`, set `NEXT_PUBLIC_APPSYNC_API_KEY` from
`tofu output -raw appsync_public_api_key` and redeploy the frontend. AppSync keys expire after at most
365 days: rotate with `tofu apply -replace=aws_appsync_api_key.public` and update the variable.

## AWS Deployment

Follow the comprehensive guide in `AWS_DEPLOYMENT_GUIDE.md` for step-by-step instructions to:
- Set up DynamoDB
- Configure Cognito authentication
- Create AppSync GraphQL API
- Create S3 bucket for asset uploads
- Connect your Next.js app

## Project Structure

```
viewgrams/
├── app/              # Next.js app directory
├── components/       # React components
├── lib/              # Utility functions and API clients
├── graphql/          # GraphQL queries and mutations
├── terraform/        # Infrastructure as Code
│   ├── *.tf          # Terraform configuration files
│   └── resolvers/    # AppSync resolver templates
└── hooks/            # Custom React hooks
```

## License

MIT
