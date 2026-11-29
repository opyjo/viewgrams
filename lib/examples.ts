export interface Example {
    id: string;
    title: string;
    code: string;
}

export const examples: Example[] = [
    {
        id: 'flowchart',
        title: 'Flowchart',
        code: `graph TD
    A[Start] --> B{Is it working?}
    B -- Yes --> C[Great!]
    B -- No --> D[Check documentation]
    D --> B`,
    },
    {
        id: 'sequence',
        title: 'Sequence Diagram',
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
        code: `erDiagram
    CUSTOMER ||--o{ ORDER : places
    ORDER ||--|{ LINE-ITEM : contains
    CUSTOMER }|..|{ DELIVERY-ADDRESS : uses`,
    },
    {
        id: 'state',
        title: 'State Diagram',
        code: `stateDiagram-v2
    [*] --> Still
    Still --> [*]
    Still --> Moving
    Moving --> Still
    Moving --> Crash
    Crash --> [*]`,
    },
    {
        id: 'gantt',
        title: 'Gantt Chart',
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
        id: 'pie',
        title: 'Pie Chart',
        code: `pie showData
    title Where the time goes
    "Meetings" : 35
    "Coding" : 40
    "Reviews" : 15
    "Email" : 10`,
    },
    {
        id: 'journey',
        title: 'User Journey',
        code: `journey
    title Ordering a coffee
    section Discover
      Open the app: 4: Customer
      Browse the menu: 3: Customer
    section Order
      Customize drink: 5: Customer
      Pay: 2: Customer, Payment
    section Pickup
      Wait for drink: 2: Customer
      Collect at counter: 5: Customer, Barista`,
    },
    {
        id: 'gitgraph',
        title: 'Git Graph',
        code: `gitGraph
    commit
    commit
    branch feature
    checkout feature
    commit
    commit
    checkout main
    merge feature
    commit
    branch hotfix
    checkout hotfix
    commit
    checkout main
    merge hotfix tag: "v1.0.1"`,
    },
    {
        id: 'mindmap',
        title: 'Mindmap',
        code: `mindmap
  root((Product launch))
    Marketing
      Blog post
      Social media
      Newsletter
    Engineering
      Feature freeze
      QA pass
      Release
    Support
      Docs update
      FAQ`,
    },
    {
        id: 'timeline',
        title: 'Timeline',
        code: `timeline
    title Project milestones
    section Planning
      Jan : Kickoff : Requirements
      Feb : Design review
    section Build
      Mar : Alpha
      Apr : Beta
    section Launch
      May : General availability`,
    },
    {
        id: 'quadrant',
        title: 'Quadrant Chart',
        code: `quadrantChart
    title Feature prioritization
    x-axis Low effort --> High effort
    y-axis Low impact --> High impact
    quadrant-1 Plan carefully
    quadrant-2 Do first
    quadrant-3 Maybe later
    quadrant-4 Avoid
    Dark mode: [0.3, 0.6]
    SSO: [0.75, 0.85]
    New logo: [0.2, 0.2]
    Rewrite backend: [0.9, 0.4]`,
    },
    {
        id: 'xychart',
        title: 'XY Chart',
        code: `xychart-beta
    title "Monthly signups"
    x-axis [Jan, Feb, Mar, Apr, May, Jun]
    y-axis "Signups" 0 --> 1200
    bar [320, 450, 610, 580, 870, 1040]
    line [320, 450, 610, 580, 870, 1040]`,
    },
    {
        id: 'sankey',
        title: 'Sankey Diagram',
        code: `sankey-beta

Visitors,Signed up,600
Visitors,Bounced,400
Signed up,Trial,450
Signed up,Inactive,150
Trial,Paid,200
Trial,Churned,250`,
    },
    {
        id: 'block',
        title: 'Block Diagram',
        code: `block-beta
    columns 3
    client["Client"] space api["API"]
    space:3
    db[("Database")] space cache["Cache"]
    client --> api
    api --> db
    api --> cache`,
    },
    {
        id: 'architecture',
        title: 'Architecture',
        code: `architecture-beta
    group cloud(cloud)[Cloud]

    service web(internet)[Web app] in cloud
    service api(server)[API] in cloud
    service db(database)[Database] in cloud
    service files(disk)[Storage] in cloud

    web:R --> L:api
    api:R --> L:db
    api:B --> T:files`,
    },
    {
        id: 'c4',
        title: 'C4 Context',
        code: `C4Context
    title System context for the store
    Person(customer, "Customer", "Buys products online")
    System(store, "Online store", "Lets customers browse and order")
    System_Ext(payments, "Payment provider", "Handles card payments")
    System_Ext(email, "Email service", "Sends order confirmations")

    Rel(customer, store, "Places orders")
    Rel(store, payments, "Charges cards")
    Rel(store, email, "Sends emails")`,
    },
    {
        id: 'kanban',
        title: 'Kanban',
        code: `kanban
  todo[To do]
    t1[Write release notes]
    t2[Update pricing page]
  doing[In progress]
    t3[Fix login bug]
  done[Done]
    t4[Ship dark mode]`,
    },
    {
        id: 'requirement',
        title: 'Requirement Diagram',
        code: `requirementDiagram

    requirement login_req {
        id: 1
        text: Users can sign in with email
        risk: medium
        verifymethod: test
    }

    element login_page {
        type: page
    }

    login_page - satisfies -> login_req`,
    },
];

export const defaultCode = examples[0].code;
