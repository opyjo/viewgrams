# The dev stack was created before Terraform state was kept. These blocks adopt the existing
# resources into state on the next apply; after that they do nothing and can be deleted.

import {
  to = aws_cognito_user_pool.main
  id = "us-east-1_c1w5waBTw"
}

import {
  to = aws_cognito_user_pool_client.frontend
  id = "us-east-1_c1w5waBTw/1ted7e30b85bqsekig43vtoiba"
}

import {
  to = aws_cognito_user_pool_domain.main
  id = "mermaidviewer-dev-fvo4e8"
}

import {
  to = random_string.suffix
  id = "fvo4e8"
}

import {
  to = aws_dynamodb_table.diagrams
  id = "mermaidviewer-dev-diagrams"
}

import {
  to = aws_dynamodb_table.projects
  id = "mermaidviewer-dev-projects"
}

import {
  to = aws_appsync_graphql_api.diagrams
  id = "nugno6tfezccxctiiiobm7wvn4"
}

import {
  to = aws_iam_role.appsync_dynamodb
  id = "mermaidviewer-dev-appsync-dynamodb"
}

import {
  to = aws_iam_role_policy.appsync_dynamodb
  id = "mermaidviewer-dev-appsync-dynamodb:mermaidviewer-dev-appsync-dynamodb-policy"
}

import {
  to = aws_appsync_datasource.diagrams
  id = "nugno6tfezccxctiiiobm7wvn4-DiagramsTable"
}

import {
  to = aws_appsync_datasource.projects
  id = "nugno6tfezccxctiiiobm7wvn4-ProjectsTable"
}

import {
  to = aws_appsync_datasource.none
  id = "nugno6tfezccxctiiiobm7wvn4-NoneDataSource"
}

import {
  to = aws_appsync_resolver.get_diagram
  id = "nugno6tfezccxctiiiobm7wvn4-Query-getDiagram"
}

import {
  to = aws_appsync_resolver.list_diagrams
  id = "nugno6tfezccxctiiiobm7wvn4-Query-listDiagrams"
}

import {
  to = aws_appsync_resolver.search_diagrams
  id = "nugno6tfezccxctiiiobm7wvn4-Query-searchDiagrams"
}

import {
  to = aws_appsync_resolver.create_diagram
  id = "nugno6tfezccxctiiiobm7wvn4-Mutation-createDiagram"
}

import {
  to = aws_appsync_resolver.update_diagram
  id = "nugno6tfezccxctiiiobm7wvn4-Mutation-updateDiagram"
}

import {
  to = aws_appsync_resolver.delete_diagram
  id = "nugno6tfezccxctiiiobm7wvn4-Mutation-deleteDiagram"
}

import {
  to = aws_appsync_resolver.on_create_diagram
  id = "nugno6tfezccxctiiiobm7wvn4-Subscription-onCreateDiagram"
}

import {
  to = aws_appsync_resolver.on_update_diagram
  id = "nugno6tfezccxctiiiobm7wvn4-Subscription-onUpdateDiagram"
}

import {
  to = aws_appsync_resolver.on_delete_diagram
  id = "nugno6tfezccxctiiiobm7wvn4-Subscription-onDeleteDiagram"
}

import {
  to = aws_appsync_resolver.get_project
  id = "nugno6tfezccxctiiiobm7wvn4-Query-getProject"
}

import {
  to = aws_appsync_resolver.list_projects
  id = "nugno6tfezccxctiiiobm7wvn4-Query-listProjects"
}

import {
  to = aws_appsync_resolver.create_project
  id = "nugno6tfezccxctiiiobm7wvn4-Mutation-createProject"
}

import {
  to = aws_appsync_resolver.update_project
  id = "nugno6tfezccxctiiiobm7wvn4-Mutation-updateProject"
}

import {
  to = aws_appsync_resolver.delete_project
  id = "nugno6tfezccxctiiiobm7wvn4-Mutation-deleteProject"
}

import {
  to = aws_appsync_resolver.move_all_diagrams_to_uncategorized
  id = "nugno6tfezccxctiiiobm7wvn4-Mutation-moveAllDiagramsToUncategorized"
}
