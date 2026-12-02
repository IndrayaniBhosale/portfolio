export type SectionId =
  | "home"
  | "about"
  | "projects"
  | "experience"
  | "leadership"
  | "education"
  | "hobbies"
  | "music"
  | "contact";

export const Info = {
  name: "Indrayani Bhosale",
  title: "Software Engineer",
  location: "United States",
  email: "indrayanibhosale01@gmail.com",
  github: "https://github.com/IndrayaniBhosale",
  linkedin: "https://linkedin.com/in/indrayani-bhosale7/",
};

// The "Request my resume" button opens an email to you with this subject and message already filled in.
export const ResumeRequest = {
  subject: "Resume request",
  body: "Hi Indrayani,\n\nI'd like to request your resume.\n\nName:\nCompany / role:\n\nThanks!",
};

export const AboutMe = [
  "Moving across the world to study computer science turned out to be the biggest debugging session of my life. I grew up in India, studied computer engineering in Pune, and landed in California for my master's at Cal State Fullerton, which taught me as much about adapting as it did about code. I love building things that work end to end, and I'm happiest when I'm helping someone else get unstuck, which is what I did for 100+ students as a C++ lab assistant. Away from the screen I'm planning trips, taking photos, baking or at the gym. I'm looking for a full-time software engineering role, and I'm open to relocating.",
];

export const Skills: Record<string, string[]> = {
  Languages: ["Python", "SQL (Joins, Window Functions, Aggregations)", "JavaScript", "Java", "C++"],
  "AI & ML": ["PyTorch", "TensorFlow", "Scikit-learn", "FastAPI", "OpenAI API (Prompt Engineering, AI Agents)", "SHAP", "XGBoost", "Model Evaluation"],
  Frameworks: ["React.js", "Node.js", "Express.js", "Flask"],
  "Data & Cloud": ["Apache Spark", "PySpark", "Hadoop", "PostgreSQL", "MongoDB", "AWS (EC2, S3)", "Excel", "Tableau", "Power BI", "Pandas", "NumPy"],
  Tools: ["Git", "Claude", "Cursor", "Postman", "RESTful APIs", "JWT", "CI/CD", "Agile/Scrum"],
};

export type Project = {
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  /** GitHub link. Leave out if the project has no public repo; the card then shows no link. */
  url?: string;
  /** Optional screenshot, e.g. "/projects/terraalert.png" (put the file in public/projects). */
  image?: string;
};

export const Projects: Project[] = [
  {
    title: "TerraAlert",
    image: "/projects/terraalert.svg",
    subtitle: "Multi-hazard disaster prediction",
    description:
      "Multi-hazard disaster prediction platform trained on 2M+ records from USGS, NASA and NOAA feeds, covering 7 algorithms across 4 hazard types (F1 0.84). The score looked suspiciously good, so I dug in, found the model was leaking post-event data, and refactored it down to features available before an event actually happens. Used SHAP afterward to confirm geography was carrying most of the real signal.",
    tags: ["Python", "PyTorch", "FastAPI", "React"],
    url: "https://github.com/IndrayaniBhosale/terraalert",
  },
  {
    title: "Distributed Image Processing Pipeline",
    image: "/projects/image-pipeline.svg",
    subtitle: "Spark and HDFS image pipeline",
    description:
      "Fault-tolerant pipeline over Apache Spark and HDFS processing 60,000+ images, bringing runtime from about 2 hours down to 45 minutes. Trained a TensorFlow classifier on CIFAR-10 at 75% accuracy, with PySpark handling feature engineering in parallel.",
    tags: ["Python", "Apache Spark", "TensorFlow", "Hadoop"],
    url: "https://github.com/IndrayaniBhosale/Distributed-Image-Processing-Pipeline",
  },
  {
    title: "DevNotes",
    image: "/projects/devnotes.svg",
    subtitle: "Full-stack smart code snippet manager",
    description:
      "Full-stack code snippet manager with a RESTful API on Node.js, Express and MongoDB, and JWT authentication for registration, login and sessions. Improved API response time by 40% through compound indexing, caching and pagination, and cut the React app's initial page load time by 35% with code splitting, lazy loading and React Hooks for state management.",
    tags: ["React", "Node.js", "Express", "MongoDB", "JWT"],
  },
  {
    title: "Demand Prediction & Inventory Optimization",
    image: "/projects/demand-prediction.svg",
    subtitle: "ML demand forecasting pipeline",
    description:
      "End-to-end ML pipeline predicting warehouse-level demand from ~300K rows of real-world retail sales data. Cleaned and preprocessed the data, engineered temporal and product features, and trained a Random Forest regressor evaluated on MAE and RMSE (MAE ≈ 27 units). Feature importance showed retail sales and transfers as the strongest leading indicators of warehouse demand.",
    tags: ["Python", "scikit-learn", "Pandas", "Random Forest"],
    url: "https://github.com/IndrayaniBhosale/demand-prediction-inventory-optimization",
  },
  {
    title: "WanderWay",
    image: "/projects/wanderway.svg",
    subtitle: "Android travel guide app",
    description:
      "Android travel guide app built with Kotlin and Jetpack Compose on an MVVM architecture. Browse destinations with live search, view details and top attractions, save favorites, and share a destination with friends. Built as a 4-person team project for a university course.",
    tags: ["Kotlin", "Jetpack Compose", "MVVM", "Material 3"],
    url: "https://github.com/IndrayaniBhosale/Wanderway",
  },
];


export type Job = { role: string; org: string; dates: string; highlights: string[] };

export const Jobs: Job[] = [
  {
    role: "IT Student Assistant",
    org: "CSU, Fullerton",
    dates: "Aug 2025 - May 2026",
    highlights: [
      "Wrote a Python script to extract degree and graduation-year data from 3,000+ alumni records across spreadsheets and a database, replacing manual lookup by CWID, department and year; output used by the Alumni Office for mailing lists.",
      "Fixed an intermittent failure in a Python monitoring script for campus website and network availability so alerts fired reliably.",
      "Racked, cabled and troubleshot data center servers and network equipment; logged and escalated support tickets in ServiceNow, including during a campus-wide Canvas outage.",
    ],
  },
  {
    role: "Instructional Lab Assistant",
    org: "CSU, Fullerton",
    dates: "Sept 2025 - May 2026",
    highlights: [
      "Coached 100+ students per semester in C++ systems programming, real-time debugging and memory management, cutting the time they spent debugging by 30% through structured code reviews.",
      "Taught Git workflows and CLI based logic to 200+ students, developing supplementary documentation on memory management and systems programming fundamentals.",
    ],
  },
  {
    role: "Data Science Intern, YBI Foundation",
    org: "Remote, IND",
    dates: "May 2023 - Jul 2023",
    highlights: [
      "Cleaned, consolidated, and mined 50K+ transaction records to surface trends, then built classification and regression models achieving 90%+ accuracy using Scikit-learn.",
      "Built Power BI and Tableau dashboards, plus Matplotlib and Seaborn visuals, to support downstream analytics, cutting reporting and data-cleaning time by 40%",
    ],
  },
];


// `photos`: images for the detail view that opens when the card is clicked. Put the files in public/leadership/
// and list them like "/leadership/aica-1.jpg". Cards with a `photos` list are clickable; cards without one are plain.
export type Involvement = { kind: "Leadership" | "Volunteer"; role: string; org: string; dates?: string; highlights: string[]; photos?: string[] };

export const Leadership: Involvement[] = [
  {
    kind: "Leadership",
    role: "Events Chair",
    org: "Association for Intercultural Awareness (AICA)",
    highlights: [
      "Managed a $65K annual ASI budget across 3 campus cultural events, including Culture Couture, Multicultural Fest and Social Justice Week.",
      "Grew attendance from about 250 the previous year to 320+; moved an outdoor Multicultural Fest event indoors during a rain emergency while keeping turnout.",
    ],
    photos: ["/leadership/aica-5.jpg", "/leadership/aica-3.jpg", "/leadership/aica-6.jpg", "/leadership/aica-4.jpg", "/leadership/aica-2.jpg", "/leadership/aica-1.jpg"],
  },
  {
    kind: "Leadership",
    role: "ASI Student Leadership Scholarship",
    org: "Associated Students Inc., CSU Fullerton",
    dates: "2025 – 2026",
    highlights: ["Recipient, awarded for leadership within Associated Students Inc."],
  },
  {
    kind: "Volunteer",
    role: "Event Volunteer",
    org: "Associated Students Inc., CSUF",
    dates: "Aug 2025 – May 2026",
    highlights: [
      "Set up venues, checked in attendees, managed crowds and answered attendee questions at ASI's Spring and Fall concerts, Beyond the Conversation and ASI Day.",
    ],
    photos: ["/leadership/asi-1.jpg", "/leadership/asi-2.jpg", "/leadership/asi-3.jpg", "/leadership/asi-4.jpg", "/leadership/asi-5.jpg", "/leadership/asi-6.jpg", "/leadership/asi-7.jpg", "/leadership/asi-8.jpg"],
  },
  {
    kind: "Volunteer",
    role: "Global Titan Leader",
    org: "CSUF International Education and Engagement",
    dates: "Aug 2025 – May 2026",
    highlights: [
      "Welcomed new international students by helping run orientation sessions, check-ins and campus tours.",
      "Volunteered at International Education and Engagement events, Coffee and Tea Breaks, group outings and Discoverfest, to help students settle into life in the U.S.",
    ],
  },
  {
    kind: "Volunteer",
    role: "Project Judge",
    org: "CSUF College of Engineering & Computer Science",
    highlights: ["Judged undergraduate student projects in cybersecurity, AI and data, and scored them against the showcase criteria."],
  },
  {
    kind: "Volunteer",
    role: "Student Volunteer",
    org: "National Service Scheme (NSS)",
    highlights: ["Took part in environmental cleanups, health awareness campaigns and blood donation drives, and taught rural students."],
  },
];

// `logo`: path to the university logo. The files in public/logos are placeholders; replace them with the official logos.
export type School = { school: string; logo?: string; degree: string; dates?: string; gpa?: string; activities?: string; extra?: string };
export const Schools: School[] = [
  {
    school: "California State University, Fullerton",
    logo: "/logos/csuf.png",
    degree: "Master of Science, Computer Science",
    dates: "Aug 2024 – May 2026",
    gpa: "3.77 / 4.0",
    activities: "IT Student Assistant, Lab Assistant (C++, OOPS), AICA (Association for Intercultural Awareness), ASI, Hindu Yuva",
    extra: "ASI Student Leadership Scholarship recipient, 2025 – 2026, awarded for leadership within Associated Students Inc.",
  },
  {
    school: "Savitribai Phule Pune University (SPPU)",
    logo: "/logos/sppu.jpg",
    degree: "Bachelor's degree, Computer Engineering",
    dates: "Sept 2020 – May 2024",
    gpa: "3.8 / 4.0",
    activities: "National Service Scheme (NSS), Rotaract Club, Student Council, Technical Event Committee, Library Volunteer Team",
  },
];



// Not used now: the shelf frame shows a meadow painting drawn in Room.tsx (drawMeadow). Edit that to change it.
export const Portrait = "/gallery/travel.jpg";


// Pictures for the Pics section (the wall frame in the room uses its own three city pictures, see Room.tsx).
// Samples for now: swap the files in public/gallery for your photos (same names, or change `src`).
// Hobbies and pictures. Drop images into public/gallery and set `src`
// (e.g. "/gallery/hike.jpg"). Tiles without `src` show a placeholder.
export type Still = { caption: string; src?: string; tint: string; ratio?: number }; // ratio = width / height of the photo
export const Stills: Still[] = [
  { caption: "Sunset over the city", src: "/gallery/pic-1.jpg", ratio: 1.3333, tint: "#f2a490" },
  { caption: "Sailboat at dusk", src: "/gallery/pic-2.jpg", ratio: 0.75, tint: "#a8d5f2" },
  { caption: "Helicopter over the valley", src: "/gallery/pic-3.jpg", ratio: 0.75, tint: "#9ad1c9" },
  { caption: "Bookshop", src: "/gallery/pic-4.jpg", ratio: 0.75, tint: "#f4d58d" },
  { caption: "Night sky", src: "/gallery/pic-5.jpg", ratio: 0.75, tint: "#c4b5ef" },
];

// Spotify: paste a PUBLIC playlist link, e.g. "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M".
// When set, the music box shows a Spotify player. Visitors logged in to Spotify hear full songs,
// everyone else hears 30-second previews. Leave "" to hide it.
export const SpotifyPlaylistUrl: string = "https://open.spotify.com/playlist/0jp0IgsKjchAdpZJXYtuNy?si=756SmlagRMmr9jJk6Yyg9A";

// Optional: 5 to 7 song links (open the song in Spotify > Share > Copy link). When filled, the music box plays
// these in order and loops back to the first, instead of playing the playlist. Leave empty to use the playlist.
export const PlaylistTracks: string[] = [];

// Song names for a "Currently on repeat" list in the music box (links open Spotify search).
// Example: { title: "Song name", artist: "Artist" }
export type Song = { title: string; artist: string };
export const PlaylistSongs: Song[] = [];
