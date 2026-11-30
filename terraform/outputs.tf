output "aws_region" {
  value = var.aws_region
}

output "appsync_url" {
  value = aws_appsync_graphql_api.diagrams.uris["GRAPHQL"]
}

output "cognito_user_pool_id" {
  value = aws_cognito_user_pool.main.id
}

output "cognito_client_id" {
  value = aws_cognito_user_pool_client.frontend.id
}

# Set as APPSYNC_SHARE_API_KEY (server-only, no NEXT_PUBLIC_ prefix) in the Next.js host.
# Read with: terraform output -raw appsync_share_api_key
output "appsync_share_api_key" {
  value     = aws_appsync_api_key.share.key
  sensitive = true
}
