import { CoursePreview, Testimonial } from '../types/course';

/**
 * Clearly labelled sample catalog data used for Phase 1 public website preview.
 * In Phase 3, this will be served directly from PostgreSQL via Spring Boot REST APIs.
 */
export const DEMO_COURSES: CoursePreview[] = [
  {
    id: 'course-english',
    slug: 'english-communication',
    title: 'English Communication',
    description:
      'Build confident speaking, crisp business writing, and everyday grammar mastery through bite-sized interactive dialogues.',
    category: 'Languages',
    difficulty: 'BEGINNER',
    durationHours: 14,
    lessonCount: 28,
    moduleCount: 5,
    instructorName: 'Elena Vance (Sample)',
    accentGradient: 'from-brand-600 via-brand-500 to-accent-500',
    badgeColor: 'bg-brand-50 text-brand-700 dark:bg-brand-900/50 dark:text-brand-200',
    highlights: [
      'Real-world workplace email & presentation drills',
      'Grammar check-ins with instant explanations',
      'Vocabulary builder tailored to daily scenarios',
    ],
    tags: ['Speaking', 'Grammar', 'Writing'],
  },
  {
    id: 'course-java',
    slug: 'java-programming',
    title: 'Java Programming',
    description:
      'Master Java 21 fundamentals, object-oriented design, collections, streams, and Spring Boot readiness with hands-on quizzes.',
    category: 'Programming',
    difficulty: 'INTERMEDIATE',
    durationHours: 24,
    lessonCount: 42,
    moduleCount: 7,
    instructorName: 'Marcus Chen (Sample)',
    accentGradient: 'from-slate-800 via-brand-700 to-brand-500',
    badgeColor: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-200',
    highlights: [
      'Inheritance, polymorphism & clean OOP modeling',
      'Collections, Streams API & modern Java records',
      'Debugging exercises & checkpoint assessments',
    ],
    tags: ['Java 21', 'OOP', 'Backend'],
  },
  {
    id: 'course-python',
    slug: 'python-fundamentals',
    title: 'Python Fundamentals',
    description:
      'Learn clean, readable Python from variables and loops to data structures, file I/O, and automation-ready mini projects.',
    category: 'Programming',
    difficulty: 'BEGINNER',
    durationHours: 18,
    lessonCount: 34,
    moduleCount: 6,
    instructorName: 'Priya Nair (Sample)',
    accentGradient: 'from-accent-700 via-accent-600 to-brand-500',
    badgeColor: 'bg-teal-50 text-teal-700 dark:bg-teal-900/50 dark:text-teal-200',
    highlights: [
      'Functions, lists, dictionaries & comprehensions',
      'Problem-solving challenges with instant grading',
      'Foundation for data analysis & future AI work',
    ],
    tags: ['Python', 'Logic', 'Automation'],
  },
  {
    id: 'course-web',
    slug: 'web-development',
    title: 'Web Development',
    description:
      'Go from semantic HTML and responsive CSS to interactive TypeScript and React interfaces built for modern devices.',
    category: 'Web Development',
    difficulty: 'INTERMEDIATE',
    durationHours: 28,
    lessonCount: 48,
    moduleCount: 8,
    instructorName: 'David Okafor (Sample)',
    accentGradient: 'from-brand-700 via-indigo-600 to-sky-500',
    badgeColor: 'bg-sky-50 text-sky-700 dark:bg-sky-900/50 dark:text-sky-200',
    highlights: [
      'Responsive layouts with Flexbox, Grid & Tailwind',
      'Interactive React state, forms & routing',
      'Accessibility and clean component architecture',
    ],
    tags: ['HTML/CSS', 'TypeScript', 'React'],
  },
  {
    id: 'course-digital',
    slug: 'digital-skills',
    title: 'Digital Skills',
    description:
      'Sharpen productivity, cloud collaboration, spreadsheet formulas, cyber hygiene, and AI literacy for the modern workplace.',
    category: 'Career Skills',
    difficulty: 'BEGINNER',
    durationHours: 10,
    lessonCount: 20,
    moduleCount: 4,
    instructorName: 'Sophia Alvarez (Sample)',
    accentGradient: 'from-amber-500 via-orange-500 to-brand-600',
    badgeColor: 'bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
    highlights: [
      'Cloud docs, task workflows & async collaboration',
      'Security basics, strong auth & phishing awareness',
      'Smart, responsible everyday use of AI tools',
    ],
    tags: ['Productivity', 'Security', 'AI Literacy'],
  },
];

export const COURSE_CATEGORIES = [
  'All',
  ...Array.from(new Set(DEMO_COURSES.map((course) => course.category))),
];

export const SAMPLE_TESTIMONIALS: Testimonial[] = [
  {
    id: 't1',
    name: 'Aarav Patel',
    role: 'Junior Software Developer (Sample)',
    quote:
      'Breaking Java OOP down into short interactive lessons and instant quizzes helped concepts finally click after months of passive video watching.',
    course: 'Java Programming',
    initials: 'AP',
    avatarBg: 'bg-brand-600',
  },
  {
    id: 't2',
    name: 'Mei-Ling Zhou',
    role: 'Product Coordinator (Sample)',
    quote:
      'The daily streak goal kept me practicing English communication for 15 minutes every morning before work. Small wins add up fast.',
    course: 'English Communication',
    initials: 'MZ',
    avatarBg: 'bg-accent-600',
  },
  {
    id: 't3',
    name: 'Lucas Fernandez',
    role: 'Career Switcher (Sample)',
    quote:
      'Clear module roadmaps, clean progress visuals, and honest explanations after wrong quiz answers make LearnHub feel thoughtfully crafted.',
    course: 'Web Development',
    initials: 'LF',
    avatarBg: 'bg-amber-500',
  },
];
