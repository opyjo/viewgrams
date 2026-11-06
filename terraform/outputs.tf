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

# Read with: tofu output -raw appsync_public_api_key
output "appsync_public_api_key" {
  value     = aws_appsync_api_key.public.key
  sensitive = true
}
