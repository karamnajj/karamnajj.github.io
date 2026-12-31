export const person = {
  name: 'Karam Alnajjar',
  role: 'Computer Science student seeking software engineering and AI/ML internships',
  proof: 'BSc at the University of Pécs, GPA 4.8/5. I build with Python, Java and LLM APIs.',
  location: 'Hungary, available to work in Budapest',
  email: 'karamnajj79@gmail.com',
  github: 'https://github.com/karamnajj',
  linkedin: 'https://www.linkedin.com/in/karam-alnajjar/',
  cv: '/Karam-Alnajjar-CV.pdf',
} as const;

export const repos = {
  training: 'https://github.com/karamnajj/training-intelligence-app',
  sentiment: 'https://github.com/karamnajj/tweet-sentiment-lstm',
  openai: 'https://github.com/karamnajj/openai-api-learning',
} as const;

export const skills: { group: string; rows: [skill: string, where: string][] }[] = [
  {
    group: 'Languages',
    rows: [
      ['Python', 'Tool-calling assistant, sentiment classifier'],
      ['Java', 'Gym management API'],
      ['C and C++', 'Harvard CS50x (C), my algorithms course (C++)'],
      ['SQL', 'Gym management API, on MySQL'],
    ],
  },
  {
    group: 'AI and machine learning',
    rows: [
      ['OpenAI API, function calling', 'Tool-calling assistant'],
      ['Pydantic, structured outputs', 'Recipe and film scripts next to the assistant'],
      ['TensorFlow/Keras, scikit-learn, pandas', 'Sentiment classifier'],
    ],
  },
  {
    group: 'Backend',
    rows: [
      ['Spring Boot, Spring Data JPA', 'Gym management API'],
      ['REST design, Swagger docs', 'Gym management API'],
    ],
  },
  {
    group: 'Directing AI coding tools',
    rows: [
      ['React, TypeScript, Express', 'Training Intelligence'],
      ['Firebase Auth, Firestore rules', 'Training Intelligence'],
    ],
  },
];

export const history: { what: string; where: string; when: string; detail: string }[] = [
  {
    what: 'Marketing Analytics Intern',
    where: 'MomentoAI, an AI startup (remote)',
    when: 'April 2024 – June 2025',
    detail: 'Analysed website traffic in Google Analytics, ran A/B tests, and segmented an audience of about 80,000 users.',
  },
  {
    what: 'BSc Computer Science',
    where: 'University of Pécs, Hungary',
    when: 'Sept 2025 – June 2028 (expected)',
    detail: 'GPA 4.8/5. Data structures and algorithms, databases, backend architecture, web programming.',
  },
  {
    what: 'Certificates',
    where: 'HarvardX and Anthropic',
    when: '',
    detail: 'CS50x, and AI Fluency: Framework & Foundations.',
  },
];

export const spoken =
  'Arabic (native), English (fluent), Italian (A2–B1), Turkish (conversational) and German (learning)';
