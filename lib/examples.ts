export type ExampleCategory = 'Flow & process' | 'Software & architecture' | 'Data & charts' | 'Planning & time' | 'Ideas & notes';

export interface Example {
    id: string;
    title: string;
    description: string;
    category: ExampleCategory;
    code: string;
}

export const EXAMPLE_CATEGORIES: ExampleCategory[] = [
    'Flow & process',
    'Software & architecture',
    'Data & charts',
    'Planning & time',
    'Ideas & notes',
];

export const examples: Example[] = [
    {
        id: 'flowchart',
        title: 'Flowchart',
        description: 'Steps, decisions and loops',
        category: 'Flow & process',
        code: `graph TD
    A[Start] --> B{Is it working?}
    B -- Yes --> C[Great!]
    B -- No --> D[Check documentation]
    D --> B`,
    },
    {
        id: 'state',
        title: 'State Diagram',
        description: 'States and transitions',
        category: 'Flow & process',
        code: `stateDiagram-v2
    [*] --> Still
    Still --> [*]
    Still --> Moving
    Moving --> Still
    Moving --> Crash
    Crash --> [*]`,
    },
    {
        id: 'journey',
        title: 'User Journey',
        description: 'Tasks scored by how people feel',
        category: 'Flow & process',
        code: `journey
    title My working day
    section Go to work
      Make tea: 5: Me
      Go upstairs: 3: Me
      Do work: 1: Me, Cat
    section Go home
      Go downstairs: 5: Me
      Sit down: 5: Me`,
    },
    {
        id: 'sequence',
        title: 'Sequence Diagram',
        description: 'Messages between participants',
        category: 'Software & architecture',
        code: `sequenceDiagram
    Alice->>Bob: Hello Bob, how are you?
    alt is sick
        Bob->>Alice: Not so good :(
    else is well
        Bob->>Alice: Feeling fresh like a daisy
    end
    opt Extra response
        Bob->>Alice: Thanks for asking
    end`,
    },
    {
        id: 'class',
        title: 'Class Diagram',
        description: 'Classes, members and relations',
        category: 'Software & architecture',
        code: `classDiagram
    Animal <|-- Duck
    Animal <|-- Fish
    Animal <|-- Zebra
    Animal : +int age
    Animal : +String gender
    Animal: +isMammal()
    Animal: +mate()
    class Duck{
        +String beakColor
        +swim()
        +quack()
    }
    class Fish{
        -int sizeInFeet
        -canEat()
    }
    class Zebra{
        +bool is_wild
        +run()
    }`,
    },
    {
        id: 'er',
        title: 'ER Diagram',
        description: 'Entities and relationships',
        category: 'Software & architecture',
        code: `erDiagram
    CUSTOMER ||--o{ ORDER : places
    ORDER ||--|{ LINE-ITEM : contains
    CUSTOMER }|..|{ DELIVERY-ADDRESS : uses
    CUSTOMER {
        string name
        string email PK
    }
    ORDER {
        int id PK
        date placedAt
    }`,
    },
    {
        id: 'architecture',
        title: 'Architecture',
        description: 'Cloud services and connections',
        category: 'Software & architecture',
        code: `architecture-beta
    group api(cloud)[API]

    service db(database)[Database] in api
    service disk1(disk)[Storage] in api
    service server(server)[Server] in api

    db:L -- R:server
    disk1:T -- B:server`,
    },
    {
        id: 'c4',
        title: 'C4 Context',
        description: 'People and systems at a glance',
        category: 'Software & architecture',
        code: `C4Context
    title System context for an online shop
    Person(customer, "Customer", "Buys products online")
    System(shop, "Web Shop", "Lets customers browse and order")
    System_Ext(payments, "Payment Provider", "Handles card payments")
    Rel(customer, shop, "Uses")
    Rel(shop, payments, "Takes payments via")`,
    },
    {
        id: 'block',
        title: 'Block Diagram',
        description: 'Components laid out in a grid',
        category: 'Software & architecture',
        code: `block-beta
    columns 3
    frontend["Frontend"] api["API"] db[("Database")]
    space:3
    frontend --> api
    api --> db`,
    },
    {
        id: 'packet',
        title: 'Packet',
        description: 'Bit layout of a network packet',
        category: 'Software & architecture',
        code: `packet-beta
    title UDP Packet
    0-15: "Source Port"
    16-31: "Destination Port"
    32-47: "Length"
    48-63: "Checksum"
    64-95: "Data (variable length)"`,
    },
    {
        id: 'requirement',
        title: 'Requirements',
        description: 'Requirements and what satisfies them',
        category: 'Software & architecture',
        code: `requirementDiagram

    requirement login_req {
        id: 1
        text: Users can sign in with email
        risk: medium
        verifymethod: test
    }

    element auth_service {
        type: service
    }

    auth_service - satisfies -> login_req`,
    },
    {
        id: 'git',
        title: 'Git Graph',
        description: 'Branches, commits and merges',
        category: 'Software & architecture',
        code: `gitGraph
    commit
    commit
    branch develop
    checkout develop
    commit
    commit
    checkout main
    merge develop
    commit`,
    },
    {
        id: 'pie',
        title: 'Pie Chart',
        description: 'Parts of a whole',
        category: 'Data & charts',
        code: `pie title Pets adopted by volunteers
    "Dogs" : 386
    "Cats" : 85
    "Rats" : 15`,
    },
    {
        id: 'xychart',
        title: 'XY Chart',
        description: 'Bar and line chart',
        category: 'Data & charts',
        code: `xychart-beta
    title "Sales Revenue"
    x-axis [jan, feb, mar, apr, may, jun]
    y-axis "Revenue (in $)" 4000 --> 11000
    bar [5000, 6000, 7500, 8200, 9500, 10500]
    line [5000, 6000, 7500, 8200, 9500, 10500]`,
    },
    {
        id: 'quadrant',
        title: 'Quadrant Chart',
        description: 'Items on two axes',
        category: 'Data & charts',
        code: `quadrantChart
    title Reach and engagement of campaigns
    x-axis Low Reach --> High Reach
    y-axis Low Engagement --> High Engagement
    quadrant-1 We should expand
    quadrant-2 Need to promote
    quadrant-3 Re-evaluate
    quadrant-4 May be improved
    Campaign A: [0.3, 0.6]
    Campaign B: [0.45, 0.23]
    Campaign C: [0.57, 0.69]
    Campaign D: [0.78, 0.34]`,
    },
    {
        id: 'sankey',
        title: 'Sankey',
        description: 'Flows between stages',
        category: 'Data & charts',
        code: `sankey-beta

Visitors,Sign-ups,400
Visitors,Bounced,600
Sign-ups,Trial,250
Sign-ups,Inactive,150
Trial,Paid,120
Trial,Churned,130`,
    },
    {
        id: 'radar',
        title: 'Radar Chart',
        description: 'Compare scores across axes',
        category: 'Data & charts',
        code: `radar-beta
    title Skill comparison
    axis design["Design"], code["Code"], test["Testing"], docs["Docs"], ops["Ops"]
    curve alice["Alice"]{4, 5, 3, 4, 2}
    curve bob["Bob"]{3, 4, 5, 2, 4}
    max 5
    min 0`,
    },
    {
        id: 'gantt',
        title: 'Gantt Chart',
        description: 'Tasks on a schedule',
        category: 'Planning & time',
        code: `gantt
    title A Gantt Diagram
    dateFormat  YYYY-MM-DD
    section Section
    A task           :a1, 2014-01-01, 30d
    Another task     :after a1  , 20d
    section Another
    Task in sec      :2014-01-12  , 12d
    another task      : 24d`,
    },
    {
        id: 'timeline',
        title: 'Timeline',
        description: 'Events in order',
        category: 'Planning & time',
        code: `timeline
    title History of social media
    2002 : LinkedIn
    2004 : Facebook : Google
    2005 : YouTube
    2006 : Twitter`,
    },
    {
        id: 'kanban',
        title: 'Kanban',
        description: 'Work items by status',
        category: 'Planning & time',
        code: `kanban
    todo[To do]
        task1[Write the spec]
        task2[Design the UI]
    doing[In progress]
        task3[Build the API]
    done[Done]
        task4[Set up the repo]`,
    },
    {
        id: 'mindmap',
        title: 'Mind Map',
        description: 'Ideas branching from a topic',
        category: 'Ideas & notes',
        code: `mindmap
  root((Product launch))
    Marketing
      Blog post
      Social media
    Engineering
      Release notes
      Monitoring
    Support
      FAQ
      Training`,
    },
];

export const defaultCode = examples[0].code;

export function searchExamples(query: string): Example[] {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return examples;
    return examples.filter((example) => {
        const haystack = `${example.title} ${example.description} ${example.category} ${example.id}`.toLowerCase();
        return terms.every((term) => haystack.includes(term));
    });
}
