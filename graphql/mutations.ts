import { gql } from '@apollo/client';

export const CREATE_DIAGRAM = gql`
  mutation CreateDiagram($input: CreateDiagramInput!) {
    createDiagram(input: $input) {
      id
      title
      description
      code
      svgPreview
      createdAt
      updatedAt
      projectId
    }
  }
`;

export const UPDATE_DIAGRAM = gql`
  mutation UpdateDiagram($input: UpdateDiagramInput!) {
    updateDiagram(input: $input) {
      id
      title
      description
      code
      svgPreview
      createdAt
      updatedAt
      projectId
    }
  }
`;

export const DELETE_DIAGRAM = gql`
  mutation DeleteDiagram($id: ID!) {
    deleteDiagram(id: $id) {
      id
    }
  }
`;

export const SHARE_DIAGRAM = gql`
  mutation ShareDiagram($id: ID!, $reset: Boolean) {
    shareDiagram(id: $id, reset: $reset) {
      id
      shareId
    }
  }
`;

export const UNSHARE_DIAGRAM = gql`
  mutation UnshareDiagram($id: ID!) {
    unshareDiagram(id: $id) {
      id
      shareId
    }
  }
`;
