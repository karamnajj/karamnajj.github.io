export const person = {
  name: 'Karam Alnajjar',
  role: 'Computer Science student seeking software engineering and AI/ML internships',
  location: 'Pécs, Hungary',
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

export const spoken =
  'Arabic (native), English (fluent), Italian (A2–B1), Turkish (conversational) and German (learning)';
