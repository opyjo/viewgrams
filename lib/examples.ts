export interface Example {
    id: string;
    title: string;
    category: 'Architecture' | 'Behavioral' | 'Data' | 'Planning';
    description: string;
    code: string;
}

export interface SyntaxSnippet {
    id: string;
    label: string;
    code: string;
}

export const examples: Example[] = [
    {
        id: 'flowchart',
        title: 'Flowchart',
        category: 'Architecture',
        description: 'Decision tree & process logic',
        code: `flowchart TD
    A([Request Received]) --> B{Authenticated?}
    B -- Yes --> C[Validate Payload]
    B -- No --> D[Return 401 Unauthorized]
    C --> E{Schema Valid?}
    E -- Yes --> F[(Write to Database)]
    E -- No --> G[Return 422 Errors]
    F --> H([Emit Webhook Event])`,
    },
    {
        id: 'sequence',
        title: 'Sequence Diagram',
        category: 'Behavioral',
        description: 'Service-to-service API flow',
        code: `sequenceDiagram
    autonumber
    participant Client
    participant API as API Gateway
    participant Auth as Auth Service
    participant DB as Postgres

    Client->>API: POST /v1/diagrams
    API->>Auth: Verify JWT token
    alt Token valid
        Auth-->>API: 200 OK (userId)
        API->>DB: INSERT diagram record
        DB-->>API: Created row
        API-->>Client: 201 Created
    else Token expired
        Auth-->>API: 401 Unauthorized
        API-->>Client: 401 Refresh required
    end`,
    },
    {
        id: 'architecture',
        title: 'System Architecture',
        category: 'Architecture',
        description: 'Cloud edge, queue & workers',
        code: `flowchart LR
    subgraph Edge["Edge Layer"]
        CDN[CloudFront CDN]
        WAF[WAF Filter]
    end

    subgraph Core["Application Core"]
        API[GraphQL API]
        Worker[Render Worker]
        Queue((SQS Queue))
    end

    subgraph Storage["Persistence"]
        DDB[(DynamoDB)]
        S3[(S3 Assets)]
    end

    CDN --> WAF --> API
    API --> DDB
    API --> Queue --> Worker
    Worker --> S3`,
    },
    {
        id: 'class',
        title: 'Class Diagram',
        category: 'Data',
        description: 'Domain model & inheritance',
        code: `classDiagram
    class Workspace {
        +String id
        +String name
        +createProject()
        +listDiagrams()
    }
    class Diagram {
        +String id
        +String title
        +String source
        +renderSvg()
        +exportPng()
    }
    class Project {
        +String id
        +String color
        +Int diagramCount
    }
    Workspace "1" --> "*" Project : organizes
    Project "1" --> "*" Diagram : contains`,
    },
    {
        id: 'er',
        title: 'ER Diagram',
        category: 'Data',
        description: 'Relational database schema',
        code: `erDiagram
    USER ||--o{ PROJECT : owns
    USER ||--o{ DIAGRAM : authors
    PROJECT ||--o{ DIAGRAM : groups
    DIAGRAM ||--o{ VERSION : snapshots

    USER {
        uuid id PK
        string email UK
        timestamp created_at
    }
    PROJECT {
        uuid id PK
        string name
        string color
    }
    DIAGRAM {
        uuid id PK
        string title
        text source_code
        timestamp updated_at
    }`,
    },
    {
        id: 'state',
        title: 'State Diagram',
        category: 'Behavioral',
        description: 'Document lifecycle states',
        code: `stateDiagram-v2
    [*] --> Draft
    Draft --> Rendering : edit code
    Rendering --> Valid : parse ok
    Rendering --> SyntaxError : parse fail
    SyntaxError --> Rendering : fix syntax
    Valid --> Saved : Cmd+S
    Saved --> Draft : modify
    Saved --> Exported : download SVG/PNG
    Exported --> [*]`,
    },
    {
        id: 'gantt',
        title: 'Gantt Chart',
        category: 'Planning',
        description: 'Milestone delivery roadmap',
        code: `gantt
    title Product Launch Roadmap
    dateFormat YYYY-MM-DD
    section Discovery
    UX Audit & Research     :done, a1, 2026-01-05, 10d
    Design System Tokens    :done, a2, after a1, 8d
    section Engineering
    Canvas & Editor Rebuild :active, b1, after a2, 14d
    Library & Projects UI   :b2, after a2, 10d
    section Release
    QA & Accessibility Pass :c1, after b1, 6d
    Production Rollout      :milestone, after c1, 1d`,
    },
    {
        id: 'mindmap',
        title: 'Mindmap',
        category: 'Planning',
        description: 'Hierarchical brainstorming',
        code: `mindmap
  root((Viewgrams))
    Editor
      Syntax highlighting
      Live preview
      Auto-save drafts
    Canvas
      Pan & Zoom
      Theme presets
      Focus mode
    Exports
      Crisp SVG
      Retina PNG
      Version snapshots`,
    },
];

export const syntaxSnippets: SyntaxSnippet[] = [
    {
        id: 'subgraph',
        label: 'Subgraph block',
        code: `\n    subgraph GroupName["Group Title"]\n        N1[Node 1] --> N2[Node 2]\n    end`,
    },
    {
        id: 'decision',
        label: 'Decision branch',
        code: `\n    Check{Condition?}\n    Check -- Yes --> Pass[Continue]\n    Check -- No --> Fail[Handle Error]`,
    },
    {
        id: 'note',
        label: 'Sequence note',
        code: `\n    Note right of Client: Add clarifying detail here`,
    },
    {
        id: 'style',
        label: 'Custom node style',
        code: `\n    style A fill:#0f766e,stroke:#115e59,color:#ffffff`,
    },
];

export const defaultCode = examples[0].code;
